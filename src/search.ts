import { GitHubClient } from "./scanner";
import { promises as fs } from "fs";
import path from "path";
import { SearchResults, SearchRepositoryResult, ScanData } from "./types";
import { PackageDatabase, DatabaseRecord } from "./database";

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

// Convert database record to search results format
function convertDatabaseToSearchResults(
  packageName: string,
  org: string,
  dbRecord: DatabaseRecord | null
): SearchResults {
  const searchResults: SearchResults = {
    searchDate: new Date().toISOString(),
    organization: org,
    packageName,
    repositories: [],
    summary: {
      totalRepos: 0,
      reposWithPackage: 0,
      dependencyUsage: 0,
      devDependencyUsage: 0,
      versions: [],
    },
  };

  if (!dbRecord) {
    return searchResults;
  }

  // Convert database repositories to search format
  dbRecord.repositories.forEach((repo) => {
    const repoResult: SearchRepositoryResult = {
      name: repo.repoName,
      fullName: repo.repoFullName,
      url: repo.repoUrl,
      description: repo.description || null,
      lastUpdated: repo.lastSeen,
      language: repo.language || null,
      usages: [
        {
          type: repo.type,
          version: repo.version,
        },
      ],
    };

    searchResults.repositories.push(repoResult);

    if (repo.type === "dependency") {
      searchResults.summary.dependencyUsage++;
    } else {
      searchResults.summary.devDependencyUsage++;
    }
  });

  searchResults.summary.reposWithPackage = dbRecord.repositories.length;
  searchResults.summary.versions = dbRecord.versions.map((v) => v.version);

  return searchResults;
}

// Fast search using local database
export async function searchPackageFromDatabase(
  packageName: string,
  org: string
): Promise<SearchResults> {
  try {
    const db = new PackageDatabase();
    await db.initialize();

    console.log(`🔍 Searching for "${packageName}" in local database...`);
    const dbRecord = await db.getPackageUsage(packageName);

    const searchResults = convertDatabaseToSearchResults(
      packageName,
      org,
      dbRecord
    );

    if (dbRecord) {
      console.log(
        `✅ Found ${dbRecord.repositories.length} repositories using "${packageName}" in database`
      );
    } else {
      console.log(
        `ℹ️  Package "${packageName}" not found in database - may need fresh scan`
      );
    }

    // Save database search results to disk
    const reportsDir = process.env.REPORTS_DIR || "reports";
    await fs.mkdir(path.join(reportsDir, "data"), { recursive: true });
    const timestamp = generateTimestamp();
    await fs.writeFile(
      path.join(
        reportsDir,
        "data",
        `search-${packageName}-${timestamp}-db.json`
      ),
      JSON.stringify(searchResults, null, 2)
    );

    return searchResults;
  } catch (error) {
    console.error(`⚠️  Database search failed: ${(error as Error).message}`);
    // Return empty results if database search fails
    return convertDatabaseToSearchResults(packageName, org, null);
  }
}

// Background GitHub search function
export async function searchPackageFromGitHubBackground(
  packageName: string,
  org: string
): Promise<void> {
  try {
    console.log(
      `\n🔄 Starting background GitHub search for "${packageName}"...`
    );

    // Run the original GitHub search
    const searchResults = await searchPackageFromGitHub(packageName, org);

    // Convert search results to a format suitable for database
    // Create a minimal scan data structure for this package
    const scanData: ScanData = {
      scanDate: new Date().toISOString(),
      organization: org,
      repositories: searchResults.repositories.map((repo) => ({
        name: repo.name,
        fullName: repo.fullName,
        url: repo.url,
        description: repo.description,
        lastUpdated: repo.lastUpdated,
        language: repo.language,
        dependencies: repo.usages
          .filter((usage) => usage.type === "dependency")
          .reduce((deps: Record<string, string>, usage) => {
            deps[packageName] = usage.version;
            return deps;
          }, {}),
        devDependencies: repo.usages
          .filter((usage) => usage.type === "devDependency")
          .reduce((deps: Record<string, string>, usage) => {
            deps[packageName] = usage.version;
            return deps;
          }, {}),
      })),
      packages: [
        {
          name: packageName,
          repositories: searchResults.repositories.flatMap((repo) =>
            repo.usages.map((usage) => ({
              repo: repo.fullName,
              url: repo.url,
              version: usage.version,
              type: usage.type,
            }))
          ),
          totalUsage: searchResults.summary.reposWithPackage,
          versions: searchResults.summary.versions,
        },
      ],
      summary: {
        totalRepos: searchResults.summary.totalRepos,
        reposWithPackageJson: searchResults.summary.totalRepos, // Assumption
        totalPackages:
          searchResults.summary.dependencyUsage +
          searchResults.summary.devDependencyUsage,
        uniquePackages: 1,
      },
    };

    // Update the database with fresh results
    const db = new PackageDatabase();
    await db.initialize();
    await db.updateFromScan(scanData);

    console.log(
      `📊 Database updated with fresh GitHub data for "${packageName}"`
    );
    console.log(
      `✅ Background search completed - ${searchResults.summary.reposWithPackage} repositories found`
    );
  } catch (error) {
    console.error(
      `❌ Background GitHub search failed: ${(error as Error).message}`
    );
  }
}

// Hybrid search: Database first, then GitHub in background
export async function searchPackage(
  packageName: string,
  org: string,
  runBackgroundSearch: boolean = true
): Promise<SearchResults> {
  // First, get results from database for immediate response
  const dbResults = await searchPackageFromDatabase(packageName, org);

  // If background search is enabled, start GitHub search asynchronously
  if (runBackgroundSearch) {
    // Don't await this - let it run in background
    searchPackageFromGitHubBackground(packageName, org).catch((error) => {
      // Error already logged in the function
    });
  }

  return dbResults;
}

// Original GitHub search function (renamed)
export async function searchPackageFromGitHub(
  packageName: string,
  org: string
): Promise<SearchResults> {
  const client = new GitHubClient();
  const versionsSet = new Set<string>();

  const searchResults: SearchResults = {
    searchDate: new Date().toISOString(),
    organization: org,
    packageName,
    repositories: [],
    summary: {
      totalRepos: 0,
      reposWithPackage: 0,
      dependencyUsage: 0,
      devDependencyUsage: 0,
      versions: [],
    },
  };

  try {
    console.log(`Fetching repositories for organization: ${org}`);
    const repos = await client.getAllRepos(org);
    searchResults.summary.totalRepos = repos.length;

    console.log(
      `Searching for package "${packageName}" in ${repos.length} repositories...`
    );

    for (let i = 0; i < repos.length; i++) {
      const repo = repos[i];
      const progress = Math.round(((i + 1) / repos.length) * 100);

      // Clear the entire line before writing new progress
      process.stdout.write("\r\x1b[K");
      process.stdout.write(
        `Progress: ${progress}% (${i + 1}/${repos.length}) - ${repo.name}`
      );

      try {
        const packageJson = await client.getPackageJson(
          repo.owner.login,
          repo.name
        );

        if (packageJson) {
          const repoResult: SearchRepositoryResult = {
            name: repo.name,
            fullName: repo.full_name,
            url: repo.html_url,
            description: repo.description,
            lastUpdated: repo.updated_at,
            language: repo.language,
            usages: [],
          };

          let hasPackage = false;

          // Check dependencies
          if (
            packageJson.dependencies &&
            packageJson.dependencies[packageName]
          ) {
            hasPackage = true;
            searchResults.summary.dependencyUsage++;
            versionsSet.add(packageJson.dependencies[packageName]);
            repoResult.usages.push({
              type: "dependency",
              version: packageJson.dependencies[packageName],
            });
          }

          // Check devDependencies
          if (
            packageJson.devDependencies &&
            packageJson.devDependencies[packageName]
          ) {
            hasPackage = true;
            searchResults.summary.devDependencyUsage++;
            versionsSet.add(packageJson.devDependencies[packageName]);
            repoResult.usages.push({
              type: "devDependency",
              version: packageJson.devDependencies[packageName],
            });
          }

          if (hasPackage) {
            searchResults.summary.reposWithPackage++;
            searchResults.repositories.push(repoResult);
          }
        }

        // Rate limiting
        if (process.env.RATE_LIMIT_DELAY) {
          await new Promise((resolve) =>
            setTimeout(resolve, parseInt(process.env.RATE_LIMIT_DELAY!))
          );
        }
      } catch (error) {
        // Continue with next repo if this one fails
        console.error(
          `\nError searching ${repo.name}: ${(error as Error).message}`
        );
      }
    }

    // Clear the final progress line and add new line
    process.stdout.write("\r\x1b[K");
    console.log("✅ Search completed");

    // Convert Set to Array
    searchResults.summary.versions = Array.from(versionsSet);

    // Sort repositories by name
    searchResults.repositories.sort((a, b) =>
      a.fullName.localeCompare(b.fullName)
    );

    // Save search data to disk
    const reportsDir = process.env.REPORTS_DIR || "reports";
    await fs.mkdir(path.join(reportsDir, "data"), { recursive: true });
    const timestamp = generateTimestamp();
    await fs.writeFile(
      path.join(reportsDir, "data", `search-${packageName}-${timestamp}.json`),
      JSON.stringify(searchResults, null, 2)
    );

    return searchResults;
  } catch (error) {
    throw new Error(
      `Failed to search for package: ${(error as Error).message}`
    );
  }
}
