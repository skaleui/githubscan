import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";

// Configure to allow longer execution time for scans
export const maxDuration = 300; // 5 minutes

interface ScanProgress {
  stage: string;
  message: string;
  progress?: number;
  total?: number;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { fast = true, clearCache = false } = body;

    // Build the CLI command
    const projectRoot = path.resolve(process.cwd(), "..");
    const args = ["run", "cli", "--", "scan"];

    if (fast) {
      args.push("--fast");
    }

    if (clearCache) {
      args.push("--clear-cache");
    }

    console.log(`[SCAN] Starting scan with args:`, args);
    console.log(`[SCAN] Working directory:`, projectRoot);

    // Check if .env exists
    const envPath = path.join(projectRoot, ".env");
    if (!fs.existsSync(envPath)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Missing .env file. Please configure GitHub Enterprise credentials.",
        },
        { status: 400 }
      );
    }

    return new Promise<NextResponse>((resolve) => {
      const scanProcess = spawn("npm", args, {
        cwd: projectRoot,
        env: { ...process.env },
        shell: true,
      });

      let output = "";
      let errorOutput = "";
      const progressUpdates: ScanProgress[] = [];

      scanProcess.stdout?.on("data", (data) => {
        const text = data.toString();
        output += text;
        console.log(`[SCAN] ${text}`);

        // Parse progress from output
        if (text.includes("Scanning repositories")) {
          progressUpdates.push({
            stage: "scanning",
            message: "Scanning repositories...",
          });
        } else if (text.includes("Generating HTML report")) {
          progressUpdates.push({
            stage: "generating",
            message: "Generating report...",
          });
        } else if (text.includes("Report generated successfully")) {
          progressUpdates.push({
            stage: "complete",
            message: "Scan completed successfully",
          });
        }
      });

      scanProcess.stderr?.on("data", (data) => {
        const text = data.toString();
        errorOutput += text;
        console.error(`[SCAN ERROR] ${text}`);
      });

      scanProcess.on("close", async (code) => {
        console.log(`[SCAN] Process exited with code ${code}`);

        if (code === 0) {
          // Copy the database file to the web app's public directory
          try {
            const dbSourcePath = path.join(
              projectRoot,
              "data",
              "packages.db.json"
            );
            const dbDestPath = path.join(
              process.cwd(),
              "public",
              "data",
              "packages.db.json"
            );

            if (fs.existsSync(dbSourcePath)) {
              // Ensure directory exists
              const destDir = path.dirname(dbDestPath);
              if (!fs.existsSync(destDir)) {
                fs.mkdirSync(destDir, { recursive: true });
              }

              fs.copyFileSync(dbSourcePath, dbDestPath);
              console.log(`[SCAN] Copied database to ${dbDestPath}`);
            } else {
              console.warn(`[SCAN] Database file not found at ${dbSourcePath}`);
            }
          } catch (copyError) {
            console.error(`[SCAN] Error copying database:`, copyError);
          }

          resolve(
            NextResponse.json({
              success: true,
              message: "Scan completed successfully",
              output,
              progressUpdates,
            })
          );
        } else {
          resolve(
            NextResponse.json(
              {
                success: false,
                error: errorOutput || "Scan failed",
                output,
                exitCode: code,
              },
              { status: 500 }
            )
          );
        }
      });

      scanProcess.on("error", (error) => {
        console.error(`[SCAN] Process error:`, error);
        resolve(
          NextResponse.json(
            {
              success: false,
              error: error.message,
            },
            { status: 500 }
          )
        );
      });
    });
  } catch (error) {
    console.error("[SCAN] API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
