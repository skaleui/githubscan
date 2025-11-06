import * as Handlebars from "handlebars";
import { promises as fs } from "fs";
import path from "path";
import { NpmRegistry } from "./npm-registry";
import { CodeSearcher, RepositoryCodeSearch } from "./code-searcher";
import { ScanData, SearchResults } from "./types";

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

// Register Handlebars helpers
Handlebars.registerHelper("formatDate", function (dateString: string) {
  return new Date(dateString).toLocaleDateString();
});

Handlebars.registerHelper("eq", function (a: any, b: any) {
  return a === b;
});

Handlebars.registerHelper("gt", function (a: number, b: number) {
  return a > b;
});

Handlebars.registerHelper("formatNumber", function (num: number) {
  return num.toLocaleString();
});

Handlebars.registerHelper("truncate", function (str: string, length: number) {
  if (str && str.length > length) {
    return str.substring(0, length) + "...";
  }
  return str;
});

export async function generateReport(
  packageData: ScanData,
  reportsDir: string = "reports"
): Promise<string> {
  const npmRegistry = new NpmRegistry();

  // Create reports directory
  await fs.mkdir(reportsDir, { recursive: true });
  await fs.mkdir(path.join(reportsDir, "data"), { recursive: true });

  // Enhance package data with npm registry information
  console.log("🔍 Checking npm registry for version updates...");
  for (let i = 0; i < packageData.packages.length; i++) {
    const pkg = packageData.packages[i];
    const progress = Math.round(((i + 1) / packageData.packages.length) * 100);
    process.stdout.write(
      `\rChecking updates: ${progress}% (${i + 1}/${
        packageData.packages.length
      }) - ${pkg.name}`
    );

    try {
      const packageInfo = await npmRegistry.getPackageInfo(pkg.name);
      pkg.npmInfo = packageInfo;

      // Check for updates for each version used
      pkg.updateInfo = [];
      for (const version of pkg.versions) {
        const updateCheck = await npmRegistry.checkForUpdates(
          pkg.name,
          version
        );
        pkg.updateInfo.push({
          version,
          ...updateCheck,
        });
      }
    } catch (error) {
      pkg.npmInfo = null;
      pkg.updateInfo = [];
    }
  }
  console.log("\n");

  const template = await fs.readFile(
    path.join(process.cwd(), "src", "templates", "report.hbs"),
    "utf8"
  );
  const compiledTemplate = Handlebars.compile(template);

  // Generate timestamp for filenames
  const timestamp = generateTimestamp();

  const html = compiledTemplate({
    ...packageData,
    generatedAt: new Date().toLocaleString(),
    hasNpmInfo: packageData.packages.some((pkg) => pkg.npmInfo),
  });

  const reportPath = path.join(
    reportsDir,
    `package-usage-report-${timestamp}.html`
  );
  await fs.writeFile(reportPath, html);

  return reportPath;
}

export async function generateSearchReport(
  searchResults: SearchResults,
  packageName: string,
  reportsDir: string = "reports"
): Promise<string> {
  const npmRegistry = new NpmRegistry();

  // Create reports directory
  await fs.mkdir(reportsDir, { recursive: true });
  await fs.mkdir(path.join(reportsDir, "data"), { recursive: true });

  // Get npm package information
  console.log(`🔍 Getting npm registry information for ${packageName}...`);
  const npmInfo = await npmRegistry.getPackageInfo(packageName);

  // Check for updates for each version found
  const updateChecks = [];
  for (const version of searchResults.summary.versions) {
    const updateCheck = await npmRegistry.checkForUpdates(packageName, version);
    updateChecks.push({
      version,
      ...updateCheck,
    });
  }

  const template = await fs.readFile(
    path.join(process.cwd(), "src", "templates", "search-report.hbs"),
    "utf8"
  );
  const compiledTemplate = Handlebars.compile(template);

  // Generate timestamp for filenames
  const timestamp = generateTimestamp();

  const html = compiledTemplate({
    ...searchResults,
    npmInfo,
    updateChecks,
    generatedAt: new Date().toLocaleString(),
  });

  const reportPath = path.join(
    reportsDir,
    `package-search-${packageName}-${timestamp}.html`
  );
  await fs.writeFile(reportPath, html);

  return reportPath;
}

export async function generateCodeSearchReport(
  results: RepositoryCodeSearch[],
  packageName: string,
  reportsDir: string = "reports"
): Promise<string> {
  // Create reports directory
  await fs.mkdir(reportsDir, { recursive: true });
  await fs.mkdir(path.join(reportsDir, "data"), { recursive: true });

  // Generate timestamp for filenames
  const timestamp = generateTimestamp();

  // Save search data to disk with timestamp
  await fs.writeFile(
    path.join(
      reportsDir,
      "data",
      `code-search-${packageName}-${timestamp}.json`
    ),
    JSON.stringify(results, null, 2)
  );

  const template = await fs.readFile(
    path.join(process.cwd(), "src", "templates", "code-search-report.hbs"),
    "utf8"
  );
  const compiledTemplate = Handlebars.compile(template);

  const totalUsages = results.reduce((sum, repo) => sum + repo.totalUsages, 0);
  const reposWithUsage = results.filter((repo) => repo.totalUsages > 0).length;
  const reposWithPackageJson = results.filter(
    (repo) => repo.isInPackageJson
  ).length;

  const html = compiledTemplate({
    packageName,
    results,
    totalUsages,
    reposWithUsage,
    reposWithPackageJson,
    totalRepos: results.length,
    generatedAt: new Date().toLocaleString(),
  });

  const reportPath = path.join(
    reportsDir,
    `code-search-${packageName}-${timestamp}.html`
  );
  await fs.writeFile(reportPath, html);

  return reportPath;
}
