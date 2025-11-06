#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
import { spawn } from "child_process";
import { promisify } from "util";
import { exec } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "../..");
// Create MCP server instance
const server = new Server({
    name: "github-enterprise-scanner-mcp-server",
    version: "2.0.0",
}, {
    capabilities: {
        tools: {},
    },
});
// Helper function to run scanner commands
async function runScannerCommand(args) {
    return new Promise((resolve, reject) => {
        const child = spawn("npm", ["run", "cli", "--", ...args], {
            cwd: PROJECT_ROOT,
            stdio: ["pipe", "pipe", "pipe"],
        });
        let stdout = "";
        let stderr = "";
        child.stdout?.on("data", (data) => {
            stdout += data.toString();
        });
        child.stderr?.on("data", (data) => {
            stderr += data.toString();
        });
        child.on("close", (code) => {
            if (code === 0) {
                resolve({ stdout, stderr });
            }
            else {
                reject(new Error(`Command failed with code ${code}: ${stderr}`));
            }
        });
        child.on("error", reject);
    });
}
// Define available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "scan_repositories",
                description: "Scan all repositories in GitHub Enterprise for npm package usage and generate a comprehensive report. Use fast mode for 100-200x faster scanning with parallel processing and caching.",
                inputSchema: {
                    type: "object",
                    properties: {
                        org: {
                            type: "string",
                            description: "GitHub organization name (optional, will use default from config if not provided)",
                        },
                        fast: {
                            type: "boolean",
                            description: "Enable fast mode with parallel processing, caching, and smart filtering (default: true, 100-200x faster)",
                        },
                        clearCache: {
                            type: "boolean",
                            description: "Clear cache before scanning to force full rescan (default: false)",
                        },
                        reportsDir: {
                            type: "string",
                            description: "Directory to save reports (default: 'reports')",
                        },
                    },
                },
            },
            {
                name: "search_package",
                description: "Search for a specific npm package across all repositories to find which repos are using it",
                inputSchema: {
                    type: "object",
                    properties: {
                        packageName: {
                            type: "string",
                            description: "Name of the npm package to search for (required)",
                        },
                        version: {
                            type: "string",
                            description: "Specific version to search for (optional)",
                        },
                    },
                    required: ["packageName"],
                },
            },
            {
                name: "code_search",
                description: "Search for actual code usage of a package within repository source files (imports, requires, etc.)",
                inputSchema: {
                    type: "object",
                    properties: {
                        packageName: {
                            type: "string",
                            description: "Name of the npm package to search for code usage (required)",
                        },
                        maxResults: {
                            type: "number",
                            description: "Maximum number of results to return (default: 50)",
                        },
                    },
                    required: ["packageName"],
                },
            },
            {
                name: "query_database",
                description: "Query the scan database for package statistics, outdated packages, dependencies, and detailed package information",
                inputSchema: {
                    type: "object",
                    properties: {
                        action: {
                            type: "string",
                            enum: [
                                "stats",
                                "outdated",
                                "package",
                                "dependencies",
                                "search",
                            ],
                            description: "Type of database query: stats (statistics), outdated (outdated packages), package (specific package info), dependencies (dependency map), search (search packages)",
                        },
                        packageName: {
                            type: "string",
                            description: "Package name (required for 'package', 'dependencies', and 'search' actions)",
                        },
                        limit: {
                            type: "number",
                            description: "Limit number of results (default: 20)",
                        },
                        version: {
                            type: "string",
                            description: "Filter by specific version (for 'search' action)",
                        },
                        type: {
                            type: "string",
                            enum: ["dependency", "devDependency"],
                            description: "Filter by dependency type (for 'search' action)",
                        },
                        language: {
                            type: "string",
                            description: "Filter by programming language (for 'search' action)",
                        },
                        outdatedOnly: {
                            type: "boolean",
                            description: "Show only outdated packages (for 'search' action)",
                        },
                    },
                    required: ["action"],
                },
            },
        ],
    };
});
// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        switch (name) {
            case "scan_repositories": {
                const scanArgs = [];
                if (args &&
                    typeof args === "object" &&
                    "org" in args &&
                    typeof args.org === "string") {
                    scanArgs.push("--org", args.org);
                }
                // Enable fast mode by default (can be disabled by setting fast: false)
                const fastMode = !args ||
                    typeof args !== "object" ||
                    !("fast" in args) ||
                    args.fast !== false;
                if (fastMode) {
                    scanArgs.push("--fast");
                }
                if (args &&
                    typeof args === "object" &&
                    "clearCache" in args &&
                    args.clearCache === true) {
                    scanArgs.push("--clear-cache");
                }
                if (args &&
                    typeof args === "object" &&
                    "reportsDir" in args &&
                    typeof args.reportsDir === "string") {
                    scanArgs.push("--reports-dir", args.reportsDir);
                }
                const result = await runScannerCommand(["scan", ...scanArgs]);
                return {
                    content: [
                        {
                            type: "text",
                            text: `Scan completed successfully${fastMode ? " (fast mode enabled - 100-200x faster)" : ""}!\n\n${result.stdout}\n\nReport generated in the reports directory.\n\nDatabase file: data/packages.db.json`,
                        },
                    ],
                };
            }
            case "search_package": {
                if (!args ||
                    typeof args !== "object" ||
                    !("packageName" in args) ||
                    typeof args.packageName !== "string") {
                    throw new Error("packageName is required");
                }
                const searchArgs = ["search", "--package", args.packageName];
                if ("version" in args && typeof args.version === "string") {
                    searchArgs.push("--version", args.version);
                }
                const result = await runScannerCommand(searchArgs);
                return {
                    content: [
                        {
                            type: "text",
                            text: `Package search results:\n\n${result.stdout}`,
                        },
                    ],
                };
            }
            case "code_search": {
                if (!args ||
                    typeof args !== "object" ||
                    !("packageName" in args) ||
                    typeof args.packageName !== "string") {
                    throw new Error("packageName is required");
                }
                const codeArgs = [
                    "code-search",
                    "--package",
                    args.packageName,
                ];
                if ("maxResults" in args && typeof args.maxResults === "number") {
                    codeArgs.push("--max", String(args.maxResults));
                }
                const result = await runScannerCommand(codeArgs);
                return {
                    content: [
                        {
                            type: "text",
                            text: `Code usage search results:\n\n${result.stdout}`,
                        },
                    ],
                };
            }
            case "query_database": {
                if (!args ||
                    typeof args !== "object" ||
                    !("action" in args) ||
                    typeof args.action !== "string") {
                    throw new Error("action is required");
                }
                const dbArgs = ["db"];
                switch (args.action) {
                    case "stats":
                        dbArgs.push("stats");
                        break;
                    case "outdated":
                        dbArgs.push("outdated");
                        if ("limit" in args && typeof args.limit === "number") {
                            dbArgs.push("--limit", String(args.limit));
                        }
                        break;
                    case "package":
                        if (!("packageName" in args) || typeof args.packageName !== "string") {
                            throw new Error("packageName is required for 'package' action");
                        }
                        dbArgs.push("package", "--package", args.packageName);
                        break;
                    case "dependencies":
                        dbArgs.push("dependencies");
                        if ("packageName" in args && typeof args.packageName === "string") {
                            dbArgs.push("--package", args.packageName);
                        }
                        if ("limit" in args && typeof args.limit === "number") {
                            dbArgs.push("--limit", String(args.limit));
                        }
                        break;
                    case "search":
                        dbArgs.push("search");
                        if ("packageName" in args && typeof args.packageName === "string") {
                            dbArgs.push("--package", args.packageName);
                        }
                        if ("version" in args && typeof args.version === "string") {
                            dbArgs.push("--version", args.version);
                        }
                        if ("type" in args && typeof args.type === "string") {
                            dbArgs.push("--type", args.type);
                        }
                        if ("language" in args && typeof args.language === "string") {
                            dbArgs.push("--language", args.language);
                        }
                        if ("outdatedOnly" in args && args.outdatedOnly === true) {
                            dbArgs.push("--outdated");
                        }
                        if ("limit" in args && typeof args.limit === "number") {
                            dbArgs.push("--limit", String(args.limit));
                        }
                        break;
                    default:
                        throw new Error(`Unknown database action: ${args.action}`);
                }
                const result = await runScannerCommand(dbArgs);
                return {
                    content: [
                        {
                            type: "text",
                            text: `Database query results (${args.action}):\n\n${result.stdout}`,
                        },
                    ],
                };
            }
            default:
                throw new Error(`Unknown tool: ${name}`);
        }
    }
    catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return {
            content: [
                {
                    type: "text",
                    text: `Error executing ${name}: ${errorMessage}`,
                },
            ],
            isError: true,
        };
    }
});
// Start the server
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("GitHub Enterprise Scanner MCP Server running on stdio");
}
main().catch((error) => {
    console.error("Fatal error in main():", error);
    process.exit(1);
});
