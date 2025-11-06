#!/usr/bin/env node

import { Command } from "commander";
import { scanRepositories } from "./scanner";
import { searchPackage } from "./search";
import {
  generateReport,
  generateSearchReport,
  generateCodeSearchReport,
} from "./reporter";
import { CodeSearcher } from "./code-searcher";
import { PackageDatabase } from "./database";
import { config } from "dotenv";
import { CliOptions } from "./types";

config();

// Validate GitHub Enterprise credentials
function validateGitHubCredentials(): void {
  const requiredEnvVars = [
    {
      name: "GITHUB_TOKEN",
      description: "GitHub Enterprise personal access token",
    },
    {
      name: "GITHUB_BASE_URL",
      description:
        "GitHub Enterprise API base URL (e.g., https://your-github-enterprise.com/api/v3)",
    },
    { name: "GITHUB_ORG", description: "GitHub organization name to scan" },
  ];

  const missingVars = requiredEnvVars.filter(
    (envVar) => !process.env[envVar.name]
  );

  if (missingVars.length > 0) {
    console.error("❌ Missing required environment variables:");
    missingVars.forEach((envVar) => {
      console.error(`   ${envVar.name}: ${envVar.description}`);
    });
    console.error(
      "\n💡 Please create a .env file based on .env.example and configure your GitHub Enterprise credentials."
    );
    process.exit(1);
  }

  // Validate GitHub token format
  const token = process.env.GITHUB_TOKEN!;
  if (
    !token.startsWith("ghp_") &&
    !token.startsWith("github_pat_") &&
    !token.startsWith("gho_") &&
    !token.startsWith("ghu_")
  ) {
    console.warn(
      "⚠️  Warning: GitHub token format may be invalid. Expected format: ghp_*, github_pat_*, gho_*, or ghu_*"
    );
  }

  // Validate base URL format
  const baseUrl = process.env.GITHUB_BASE_URL!;
  if (!baseUrl.startsWith("https://") || !baseUrl.includes("/api/v3")) {
    console.error(
      "❌ GITHUB_BASE_URL should be in format: https://your-github-enterprise.com/api/v3"
    );
    process.exit(1);
  }

  console.log("✅ GitHub Enterprise credentials validated");
}

const program = new Command();

program
  .name("enterprise-github-scan")
  .description("Scan GitHub Enterprise repositories for npm package usage")
  .version("1.0.0");

program
  .command("scan")
  .description(
    "Scan all repositories and generate a complete package usage report"
  )
  .option(
    "-o, --org <organization>",
    "GitHub organization to scan",
    process.env.GITHUB_ORG
  )
  .option(
    "-r, --reports-dir <directory>",
    "Reports output directory",
    process.env.REPORTS_DIR || "reports"
  )
  .option("--clear-cache", "Clear cache before scanning (force full rescan)")
  .option(
    "--fast",
    "Fast mode: skip security analysis and use aggressive filtering"
  )
  .action(
    async (options: CliOptions & { clearCache?: boolean; fast?: boolean }) => {
      try {
        // Validate GitHub credentials before proceeding
        validateGitHubCredentials();

        if (!options.org) {
          console.error(
            "❌ Organization is required. Set GITHUB_ORG environment variable or use --org option."
          );
          process.exit(1);
        }

        // Handle clear cache option
        if (options.clearCache) {
          const { promises: fs } = await import("fs");
          try {
            await fs.unlink(".scan-cache.json");
            console.log("🗑️  Cache cleared - performing full scan");
          } catch {
            // Cache file doesn't exist, no problem
          }
        }

        // Handle fast mode
        if (options.fast) {
          console.log("⚡ Fast mode enabled - using aggressive optimizations");
          process.env.SKIP_INITIAL_SECURITY_SCAN = "true";
          process.env.SKIP_ARCHIVED = "true";
          process.env.SKIP_FORKS = "true";
          if (!process.env.CONCURRENT_SCANS) {
            process.env.CONCURRENT_SCANS = "20";
          }
        }

        console.log(
          `🔍 Scanning repositories for npm packages in organization: ${options.org}...`
        );
        console.log(
          `🔗 Using GitHub Enterprise: ${process.env.GITHUB_BASE_URL}`
        );
        const packageData = await scanRepositories(options.org);

        console.log("📊 Generating HTML report...");
        await generateReport(packageData, options.reportsDir || "reports");

        console.log(
          `✅ Report generated successfully in ${
            options.reportsDir || "reports"
          }/package-usage-report.html`
        );
      } catch (error) {
        console.error("❌ Error during scan:", (error as Error).message);
        process.exit(1);
      }
    }
  );

program
  .command("search")
  .description("Search for a specific npm package across repositories")
  .requiredOption("-p, --package <packageName>", "Package name to search for")
  .option(
    "-o, --org <organization>",
    "GitHub organization to scan",
    process.env.GITHUB_ORG
  )
  .option(
    "-r, --reports-dir <directory>",
    "Reports output directory",
    process.env.REPORTS_DIR || "reports"
  )
  .option(
    "--no-background-search",
    "Disable background GitHub search, use database only"
  )
  .action(async (options: CliOptions & { backgroundSearch?: boolean }) => {
    try {
      // Validate GitHub credentials before proceeding
      validateGitHubCredentials();

      if (!options.org) {
        console.error(
          "❌ Organization is required. Set GITHUB_ORG environment variable or use --org option."
        );
        process.exit(1);
      }

      if (!options.package) {
        console.error("❌ Package name is required. Use --package option.");
        process.exit(1);
      }

      console.log(
        `🔍 Searching for package: ${options.package} in organization: ${options.org}`
      );
      console.log(`🔗 Using GitHub Enterprise: ${process.env.GITHUB_BASE_URL}`);

      const enableBackgroundSearch = options.backgroundSearch !== false;
      if (!enableBackgroundSearch) {
        console.log(
          "🔒 Background GitHub search disabled - using database only"
        );
      }

      const searchResults = await searchPackage(
        options.package,
        options.org,
        enableBackgroundSearch
      );

      console.log("📊 Generating search report...");
      await generateSearchReport(
        searchResults,
        options.package,
        options.reportsDir || "reports"
      );

      console.log(
        `✅ Search report generated in ${
          options.reportsDir || "reports"
        }/package-search-${options.package}.html`
      );
    } catch (error) {
      console.error("❌ Error during search:", (error as Error).message);
      process.exit(1);
    }
  });

program
  .command("code-search")
  .description(
    "Search for actual code usage of a package within repository source files"
  )
  .requiredOption(
    "-p, --package <packageName>",
    "Package name to search for in code"
  )
  .option("-r, --repo <repository>", "Specific repository to search (optional)")
  .option(
    "-o, --org <organization>",
    "GitHub organization to scan",
    process.env.GITHUB_ORG
  )
  .option(
    "--reports-dir <directory>",
    "Reports output directory",
    process.env.REPORTS_DIR || "reports"
  )
  .action(async (options: CliOptions & { repo?: string }) => {
    try {
      // Validate GitHub credentials before proceeding
      validateGitHubCredentials();

      if (!options.org) {
        console.error(
          "❌ Organization is required. Set GITHUB_ORG environment variable or use --org option."
        );
        process.exit(1);
      }

      if (!options.package) {
        console.error("❌ Package name is required. Use --package option.");
        process.exit(1);
      }

      console.log(`🔍 Searching for code usage of package: ${options.package}`);
      console.log(`🔗 Using GitHub Enterprise: ${process.env.GITHUB_BASE_URL}`);

      if (options.repo) {
        console.log(`📂 Searching in specific repository: ${options.repo}`);
      } else {
        console.log(
          `🏢 Searching across all repositories in organization: ${options.org}`
        );
      }

      const codeSearcher = new CodeSearcher();

      let results;
      if (options.repo) {
        // Search specific repository
        results = [
          await codeSearcher.searchPackageInRepositoryCode(
            options.org,
            options.repo,
            options.package
          ),
        ];
      } else {
        // Search all repositories
        results = await codeSearcher.searchMultipleRepositories(
          options.org,
          options.package
        );
      }

      // Generate report
      await generateCodeSearchReport(
        results,
        options.package,
        options.reportsDir || "reports"
      );

      const totalUsages = results.reduce(
        (sum, repo) => sum + repo.totalUsages,
        0
      );
      const reposWithUsage = results.filter(
        (repo) => repo.totalUsages > 0
      ).length;

      console.log(`✅ Code search complete!`);
      console.log(
        `📊 Found ${totalUsages} code usages across ${reposWithUsage} repositories`
      );
      console.log(
        `📄 Report generated: ${options.reportsDir || "reports"}/code-search-${
          options.package
        }.html`
      );
    } catch (error) {
      console.error("❌ Error during code search:", (error as Error).message);
      process.exit(1);
    }
  });

program
  .command("db")
  .description("Database query commands")
  .addCommand(
    new Command("stats")
      .description("Show database statistics")
      .action(async () => {
        try {
          const db = new PackageDatabase();
          await db.initialize();
          const stats = await db.getStats();

          console.log("📊 Database Statistics:");
          console.log(`   Total Packages: ${stats.totalPackages}`);
          console.log(`   Total Repositories: ${stats.totalRepositories}`);
          console.log(`   Total Scans: ${stats.totalScans}`);
          if (stats.lastScan) {
            console.log(
              `   Last Scan: ${new Date(stats.lastScan).toLocaleString()}`
            );
          }

          console.log("\n🔥 Most Used Packages:");
          stats.mostUsedPackages.slice(0, 10).forEach((pkg, index) => {
            console.log(
              `   ${index + 1}. ${pkg.name} (${pkg.usage} repositories)`
            );
          });

          console.log("\n💻 Language Distribution:");
          Object.entries(stats.languageDistribution)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 10)
            .forEach(([lang, count]) => {
              console.log(`   ${lang}: ${count} repositories`);
            });
        } catch (error) {
          console.error(
            "❌ Error getting database stats:",
            (error as Error).message
          );
          process.exit(1);
        }
      })
  )
  .addCommand(
    new Command("outdated")
      .description("Show outdated packages")
      .option("-l, --limit <number>", "Limit number of results", "20")
      .action(async (options) => {
        try {
          const db = new PackageDatabase();
          await db.initialize();
          const outdated = await db.getOutdatedPackages();

          const limit = parseInt(options.limit) || 20;
          const results = outdated.slice(0, limit);

          console.log(
            `📋 Outdated Packages (showing ${results.length} of ${outdated.length}):`
          );
          results.forEach((pkg) => {
            console.log(`\n📦 ${pkg.packageName}`);
            console.log(`   Latest: ${pkg.npmInfo?.latest || "unknown"}`);
            console.log(
              `   Versions in use: ${pkg.versions
                .map((v) => v.version)
                .join(", ")}`
            );
            console.log(`   Used in ${pkg.repositories.length} repositories`);
          });
        } catch (error) {
          console.error(
            "❌ Error getting outdated packages:",
            (error as Error).message
          );
          process.exit(1);
        }
      })
  )
  .addCommand(
    new Command("package")
      .description("Show detailed package information")
      .requiredOption("-p, --package <packageName>", "Package name to query")
      .action(async (options) => {
        try {
          const db = new PackageDatabase();
          await db.initialize();
          const pkg = await db.getPackageUsage(options.package);

          if (!pkg) {
            console.log(
              `❌ Package '${options.package}' not found in database`
            );
            return;
          }

          console.log(`📦 Package: ${pkg.packageName}`);
          console.log(
            `   First seen: ${new Date(pkg.firstSeen).toLocaleString()}`
          );
          console.log(
            `   Last seen: ${new Date(pkg.lastSeen).toLocaleString()}`
          );
          console.log(`   Total repositories: ${pkg.repositories.length}`);

          if (pkg.npmInfo) {
            console.log(`   NPM latest: ${pkg.npmInfo.latest}`);
            console.log(`   Description: ${pkg.npmInfo.description || "N/A"}`);
          }

          console.log("\n📊 Version Distribution:");
          pkg.versions.forEach((v) => {
            console.log(`   ${v.version}: ${v.repoCount} repositories`);
          });

          console.log("\n🏢 Used in repositories:");
          pkg.repositories.forEach((repo) => {
            console.log(
              `   ${repo.repoFullName} (${repo.version}) - ${repo.type}`
            );
          });
        } catch (error) {
          console.error(
            "❌ Error getting package info:",
            (error as Error).message
          );
          process.exit(1);
        }
      })
  )
  .addCommand(
    new Command("dependencies")
      .description("Show dependency map for all packages")
      .option(
        "-p, --package <packageName>",
        "Show dependencies for specific package"
      )
      .option("-l, --limit <number>", "Limit number of results", "20")
      .action(async (options) => {
        try {
          const db = new PackageDatabase();
          await db.initialize();
          const depMap = await db.getDependencyMap();

          if (options.package) {
            const pkg = depMap[options.package];
            if (!pkg) {
              console.log(`❌ Package '${options.package}' not found`);
              return;
            }

            console.log(`📦 Dependencies for: ${options.package}`);
            console.log(`   Direct dependents: ${pkg.directDependents.length}`);
            console.log("   Repositories:");
            pkg.directDependents.forEach((repo) => {
              console.log(`     - ${repo}`);
            });
          } else {
            const limit = parseInt(options.limit) || 20;
            const sorted = Object.entries(depMap)
              .sort(([, a], [, b]) => b.totalDependents - a.totalDependents)
              .slice(0, limit);

            console.log(`📊 Most Depended Upon Packages (top ${limit}):`);
            sorted.forEach(([pkgName, data], index) => {
              console.log(
                `   ${index + 1}. ${pkgName} (${
                  data.totalDependents
                } dependents)`
              );
            });
          }
        } catch (error) {
          console.error(
            "❌ Error getting dependency map:",
            (error as Error).message
          );
          process.exit(1);
        }
      })
  )
  .addCommand(
    new Command("search")
      .description("Search packages in database")
      .option("-p, --package <packageName>", "Package name pattern")
      .option("-v, --version <version>", "Specific version")
      .option("-t, --type <type>", "Dependency type (dependency|devDependency)")
      .option("-l, --language <language>", "Programming language")
      .option("--outdated", "Show only outdated packages")
      .option("--limit <number>", "Limit number of results", "50")
      .action(async (options) => {
        try {
          const db = new PackageDatabase();
          await db.initialize();

          const queryOptions = {
            packageName: options.package,
            version: options.version,
            type: options.type as "dependency" | "devDependency",
            language: options.language,
            outdatedOnly: options.outdated,
            limit: parseInt(options.limit) || 50,
          };

          const results = await db.searchPackages(queryOptions);

          console.log(`🔍 Search Results (${results.length} packages found):`);
          results.forEach((pkg, index) => {
            console.log(`\n${index + 1}. 📦 ${pkg.packageName}`);
            console.log(`   Repositories: ${pkg.repositories.length}`);
            console.log(
              `   Versions: ${pkg.versions.map((v) => v.version).join(", ")}`
            );
            if (pkg.npmInfo?.latest) {
              console.log(`   Latest: ${pkg.npmInfo.latest}`);
            }
          });
        } catch (error) {
          console.error(
            "❌ Error searching packages:",
            (error as Error).message
          );
          process.exit(1);
        }
      })
  );

// Default action when no command is provided
if (process.argv.length === 2) {
  program.help();
}

program.parse();
