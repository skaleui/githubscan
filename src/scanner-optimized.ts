import { Octokit } from "@octokit/rest";
import { promises as fs } from "fs";
import path from "path";
import {
  Repository,
  PackageJson,
  ScanData,
  RepositoryData,
  PackageInfo,
  GitHubClientConfig,
} from "./types";
import { PackageDatabase } from "./database";
import { SecurityScanner } from "./security-scanner";

// Initialize security scanner
const securityScanner = new SecurityScanner();

// Configuration for parallel processing
const CONCURRENT_SCANS = parseInt(process.env.CONCURRENT_SCANS || "10");
const ENABLE_CACHE = process.env.ENABLE_CACHE !== "false";
const CACHE_FILE = ".scan-cache.json";

// Cache interface
interface RepoCache {
  [repoFullName: string]: {
    lastPush: string;
    lastScanned: string;
    packageData: RepositoryData | null;
  };
}

// Helper function to generate timestamp for filenames
function generateTimestamp(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");

  return `${year}${month}${day}-${hours}${minutes}${seconds}`;
}

// Load cache from disk
async function loadCache(): Promise<RepoCache> {
  if (!ENABLE_CACHE) return {};

  try {
    const cacheData = await fs.readFile(CACHE_FILE, "utf-8");
    return JSON.parse(cacheData);
  } catch {
    return {};
  }
}

// Save cache to disk
async function saveCache(cache: RepoCache): Promise<void> {
  if (!ENABLE_CACHE) return;

  try {
    await fs.writeFile(CACHE_FILE, JSON.stringify(cache, null, 2));
  } catch (error) {
    console.warn("Warning: Failed to save cache:", (error as Error).message);
  }
}

// Process items in parallel batches
async function processBatch<T, R>(
  items: T[],
  batchSize: number,
  processor: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];

  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.allSettled(
      batch.map((item, idx) => processor(item, i + idx))
    );

    batchResults.forEach((result) => {
      if (result.status === "fulfilled") {
        results.push(result.value);
      }
    });
  }

  return results;
}

export class GitHubClient {
  private octokit: Octokit;

  constructor() {
    const token = process.env.GITHUB_TOKEN;
    const baseUrl = process.env.GITHUB_BASE_URL;

    if (!token) {
      throw new Error("GITHUB_TOKEN environment variable is required");
    }

    if (!baseUrl) {
      throw new Error("GITHUB_BASE_URL environment variable is required");
    }

    const config: GitHubClientConfig = {
      auth: token,
      baseUrl: baseUrl,
    };

    this.octokit = new Octokit(config);
  }

  async testConnection(): Promise<void> {
    try {
      const response = await this.octokit.users.getAuthenticated();
      console.log(
        `✅ Connected to GitHub Enterprise as: ${response.data.login}`
      );
    } catch (error: any) {
      if (error.status === 401) {
        throw new Error(
          "❌ Authentication failed. Please check your GITHUB_TOKEN."
        );
      }
      throw new Error(`❌ Connection test failed: ${error.message}`);
    }
  }

  async getAllRepos(org: string): Promise<Repository[]> {
    try {
      const repos: Repository[] = [];
      let page = 1;
      const perPage = 100;

      while (true) {
        const response = await this.octokit.repos.listForOrg({
          org,
          page,
          per_page: perPage,
          type: "all",
        });

        repos.push(...(response.data as Repository[]));

        if (response.data.length < perPage) {
          break;
        }
        page++;
      }

      return repos;
    } catch (error: any) {
      if (error.status === 401) {
        throw new Error(
          `Authentication failed. Please check your GITHUB_TOKEN in the .env file. Error: ${error.message}`
        );
      }
      if (error.status === 403) {
        throw new Error(
          `Access forbidden. Your token may not have sufficient permissions or you've hit rate limits. Error: ${error.message}`
        );
      }
      if (error.status === 404) {
        throw new Error(
          `Organization not found. Please check your GITHUB_ORG and GITHUB_BASE_URL in the .env file. Error: ${error.message}`
        );
      }
      throw new Error(`Failed to fetch repositories: ${error.message}`);
    }
  }

  async getPackageJson(
    owner: string,
    repo: string,
    branch: string = "main"
  ): Promise<PackageJson | null> {
    try {
      const response = await this.octokit.repos.getContent({
        owner,
        repo,
        path: "package.json",
        ref: branch,
      });

      if ("content" in response.data && response.data.content) {
        const content = Buffer.from(response.data.content, "base64").toString();
        return JSON.parse(content) as PackageJson;
      }
      return null;
    } catch (error) {
      // Try with 'master' branch if 'main' fails
      if (branch === "main") {
        return this.getPackageJson(owner, repo, "master");
      }
      // File doesn't exist or other error
      return null;
    }
  }
}

// Filter repositories based on configuration
function filterRepositories(repos: Repository[]): Repository[] {
  let filtered = [...repos];

  // Filter archived repos
  if (process.env.SKIP_ARCHIVED === "true") {
    filtered = filtered.filter((repo) => !(repo as any).archived);
    console.log(
      `🗃️  Filtered out ${repos.length - filtered.length} archived repositories`
    );
  }

  // Filter by language
  if (process.env.FILTER_LANGUAGES) {
    const allowedLanguages = process.env.FILTER_LANGUAGES.split(",").map((l) =>
      l.trim()
    );
    const beforeCount = filtered.length;
    filtered = filtered.filter(
      (repo) => repo.language && allowedLanguages.includes(repo.language)
    );
    console.log(
      `🔤 Filtered to ${allowedLanguages.join(", ")} languages: ${
        filtered.length
      } repos (removed ${beforeCount - filtered.length})`
    );
  }

  // Filter by age
  if (process.env.MAX_AGE_MONTHS) {
    const maxAgeMonths = parseInt(process.env.MAX_AGE_MONTHS);
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - maxAgeMonths);
    const beforeCount = filtered.length;
    filtered = filtered.filter(
      (repo) => new Date(repo.updated_at) >= cutoffDate
    );
    console.log(
      `📅 Filtered by age (last ${maxAgeMonths} months): ${
        filtered.length
      } repos (removed ${beforeCount - filtered.length})`
    );
  }

  // Filter by stars
  if (process.env.MIN_STARS) {
    const minStars = parseInt(process.env.MIN_STARS);
    const beforeCount = filtered.length;
    filtered = filtered.filter(
      (repo) => (repo as any).stargazers_count >= minStars
    );
    console.log(
      `⭐ Filtered by stars (min ${minStars}): ${
        filtered.length
      } repos (removed ${beforeCount - filtered.length})`
    );
  }

  return filtered;
}

export async function scanRepositories(org: string): Promise<ScanData> {
  const client = new GitHubClient();
  const packageMap = new Map<string, PackageInfo>();
  const cache = await loadCache();

  const packageData: ScanData = {
    scanDate: new Date().toISOString(),
    organization: org,
    repositories: [],
    packages: [],
    summary: {
      totalRepos: 0,
      reposWithPackageJson: 0,
      totalPackages: 0,
      uniquePackages: 0,
    },
  };

  try {
    // Test connection first
    await client.testConnection();

    console.log(`Fetching repositories for organization: ${org}`);
    const allRepos = await client.getAllRepos(org);
    console.log(`📦 Found ${allRepos.length} total repositories`);

    // Apply filters
    const repos = filterRepositories(allRepos);
    packageData.summary.totalRepos = repos.length;

    console.log(
      `🔍 Scanning ${repos.length} repositories (${CONCURRENT_SCANS} concurrent)...`
    );
    if (ENABLE_CACHE) {
      console.log(`⚡ Cache enabled - will skip unchanged repositories`);
    }

    let processed = 0;
    let cached = 0;
    let errors = 0;

    // Process repositories in parallel batches
    await processBatch(
      repos,
      CONCURRENT_SCANS,
      async (repo: Repository, index: number) => {
        processed++;
        const progress = Math.round((processed / repos.length) * 100);

        try {
          // Check cache
          const cachedEntry = cache[repo.full_name];
          if (
            cachedEntry &&
            cachedEntry.lastPush === (repo as any).pushed_at &&
            ENABLE_CACHE
          ) {
            cached++;
            process.stdout.write("\r\x1b[K");
            process.stdout.write(
              `Progress: ${progress}% (${processed}/${repos.length}) - ⚡ ${repo.name} (cached)`
            );

            // Use cached data
            if (cachedEntry.packageData) {
              packageData.repositories.push(cachedEntry.packageData);
              packageData.summary.reposWithPackageJson++;

              // Rebuild package map from cached data
              const repoData = cachedEntry.packageData;
              Object.entries(repoData.dependencies || {}).forEach(
                ([pkg, version]) => {
                  if (!packageMap.has(pkg)) {
                    packageMap.set(pkg, {
                      name: pkg,
                      repositories: [],
                      totalUsage: 0,
                      versions: [],
                    });
                  }
                  const packageInfo = packageMap.get(pkg)!;
                  packageInfo.repositories.push({
                    repo: repo.full_name,
                    url: repo.html_url,
                    version: version as string,
                    type: "dependency",
                  });
                  packageInfo.totalUsage++;
                  if (!packageInfo.versions.includes(version as string)) {
                    packageInfo.versions.push(version as string);
                  }
                  packageData.summary.totalPackages++;
                }
              );

              Object.entries(repoData.devDependencies || {}).forEach(
                ([pkg, version]) => {
                  if (!packageMap.has(pkg)) {
                    packageMap.set(pkg, {
                      name: pkg,
                      repositories: [],
                      totalUsage: 0,
                      versions: [],
                    });
                  }
                  const packageInfo = packageMap.get(pkg)!;
                  packageInfo.repositories.push({
                    repo: repo.full_name,
                    url: repo.html_url,
                    version: version as string,
                    type: "devDependency",
                  });
                  packageInfo.totalUsage++;
                  if (!packageInfo.versions.includes(version as string)) {
                    packageInfo.versions.push(version as string);
                  }
                  packageData.summary.totalPackages++;
                }
              );
            }
            return;
          }

          // Fetch fresh data
          process.stdout.write("\r\x1b[K");
          process.stdout.write(
            `Progress: ${progress}% (${processed}/${repos.length}) - ${repo.name}`
          );

          const packageJson = await client.getPackageJson(
            repo.owner.login,
            repo.name
          );

          let repoData: RepositoryData | null = null;

          if (packageJson) {
            packageData.summary.reposWithPackageJson++;

            repoData = {
              name: repo.name,
              fullName: repo.full_name,
              url: repo.html_url,
              description: repo.description,
              lastUpdated: repo.updated_at,
              language: repo.language,
              dependencies: {},
              devDependencies: {},
            };

            // Process dependencies
            if (packageJson.dependencies) {
              repoData.dependencies = packageJson.dependencies;
              Object.keys(packageJson.dependencies).forEach((pkg) => {
                if (!packageMap.has(pkg)) {
                  packageMap.set(pkg, {
                    name: pkg,
                    repositories: [],
                    totalUsage: 0,
                    versions: [],
                  });
                }

                const packageInfo = packageMap.get(pkg)!;
                packageInfo.repositories.push({
                  repo: repo.full_name,
                  url: repo.html_url,
                  version: packageJson.dependencies![pkg],
                  type: "dependency",
                });
                packageInfo.totalUsage++;
                if (
                  !packageInfo.versions.includes(packageJson.dependencies![pkg])
                ) {
                  packageInfo.versions.push(packageJson.dependencies![pkg]);
                }
                packageData.summary.totalPackages++;
              });
            }

            // Process devDependencies
            if (packageJson.devDependencies) {
              repoData.devDependencies = packageJson.devDependencies;
              Object.keys(packageJson.devDependencies).forEach((pkg) => {
                if (!packageMap.has(pkg)) {
                  packageMap.set(pkg, {
                    name: pkg,
                    repositories: [],
                    totalUsage: 0,
                    versions: [],
                  });
                }

                const packageInfo = packageMap.get(pkg)!;
                packageInfo.repositories.push({
                  repo: repo.full_name,
                  url: repo.html_url,
                  version: packageJson.devDependencies![pkg],
                  type: "devDependency",
                });
                packageInfo.totalUsage++;
                if (
                  !packageInfo.versions.includes(
                    packageJson.devDependencies![pkg]
                  )
                ) {
                  packageInfo.versions.push(packageJson.devDependencies![pkg]);
                }
                packageData.summary.totalPackages++;
              });
            }

            packageData.repositories.push(repoData);
          }

          // Update cache
          cache[repo.full_name] = {
            lastPush: (repo as any).pushed_at,
            lastScanned: new Date().toISOString(),
            packageData: repoData,
          };

          // Save cache periodically (every 50 repos)
          if (processed % 50 === 0) {
            await saveCache(cache);
          }
        } catch (error) {
          errors++;
          console.error(
            `\n❌ Error scanning ${repo.name}: ${(error as Error).message}`
          );
        }
      }
    );

    // Save final cache
    await saveCache(cache);

    // Clear the final progress line and add new line
    process.stdout.write("\r\x1b[K");
    console.log(
      `✅ Scanning completed: ${processed} repos processed, ${cached} from cache, ${errors} errors`
    );

    // Convert Map to Array and sort by usage
    packageData.packages = Array.from(packageMap.values()).sort(
      (a, b) => b.totalUsage - a.totalUsage
    );

    packageData.summary.uniquePackages = packageData.packages.length;

    // Save data to disk
    const reportsDir = process.env.REPORTS_DIR || "reports";
    const timestamp = generateTimestamp();
    await fs.mkdir(path.join(reportsDir, "data"), { recursive: true });
    await fs.writeFile(
      path.join(reportsDir, "data", `scan-data-${timestamp}.json`),
      JSON.stringify(packageData, null, 2)
    );

    // Update database
    try {
      const db = new PackageDatabase();
      await db.initialize();
      await db.updateFromScan(packageData);
      console.log("📊 Database updated successfully");
    } catch (error) {
      console.error(`Failed to update database: ${(error as Error).message}`);
    }

    // Perform security analysis if not skipped
    if (process.env.SKIP_INITIAL_SECURITY_SCAN !== "true") {
      await performSecurityAnalysis(packageData.packages);
    } else {
      console.log(
        "⏭️  Skipping security analysis (SKIP_INITIAL_SECURITY_SCAN=true)"
      );
    }

    return packageData;
  } catch (error) {
    throw new Error(`Failed to scan repositories: ${(error as Error).message}`);
  }
}

/**
 * Perform security analysis on packages
 */
async function performSecurityAnalysis(packages: PackageInfo[]): Promise<void> {
  const maxConcurrent = 5; // Limit concurrent requests
  const topPackages = packages.slice(0, 50); // Analyze top 50 most used packages

  console.log(`🔍 Analyzing security for ${topPackages.length} packages...`);

  for (let i = 0; i < topPackages.length; i += maxConcurrent) {
    const batch = topPackages.slice(i, i + maxConcurrent);

    await Promise.allSettled(
      batch.map(async (pkg) => {
        try {
          const securityAnalysis = await securityScanner.getPackageSecurity(
            pkg.name
          );
          pkg.securityAnalysis = securityAnalysis;

          if (securityAnalysis.hasVulnerabilities) {
            console.log(
              `⚠️  ${pkg.name}: ${securityAnalysis.vulnerabilityCount} vulnerabilities (${securityAnalysis.highestSeverity})`
            );
          }
        } catch (error) {
          console.warn(`Security analysis failed for ${pkg.name}:`, error);
        }
      })
    );

    // Progress update
    const progress = Math.min(
      100,
      Math.round(((i + maxConcurrent) / topPackages.length) * 100)
    );
    process.stdout.write(`\r🔒 Security analysis progress: ${progress}%`);
  }

  process.stdout.write("\r\x1b[K");
  console.log("✅ Security analysis completed");
}
