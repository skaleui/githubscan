import { Octokit } from "@octokit/rest";
import { promises as fs } from "fs";
import path from "path";
import { Repository } from "./types";

export interface CodeUsage {
  file: string;
  line: number;
  content: string;
  usageType: "import" | "require" | "dynamic-import" | "other";
}

export interface RepositoryCodeSearch {
  repository: string;
  packageName: string;
  isInPackageJson: boolean;
  codeUsages: CodeUsage[];
  totalUsages: number;
  fileTypes: string[];
}

export class CodeSearcher {
  private octokit: Octokit;

  constructor() {
    const token = process.env.GITHUB_TOKEN;
    const baseUrl = process.env.GITHUB_BASE_URL;

    if (!token || !baseUrl) {
      throw new Error("GitHub credentials not configured");
    }

    this.octokit = new Octokit({
      auth: token,
      baseUrl: baseUrl,
    });
  }

  async searchPackageInRepositoryCode(
    owner: string,
    repo: string,
    packageName: string,
    branch?: string
  ): Promise<RepositoryCodeSearch> {
    console.log(
      `🔍 Searching for "${packageName}" usage in ${owner}/${repo}...`
    );

    const result: RepositoryCodeSearch = {
      repository: `${owner}/${repo}`,
      packageName,
      isInPackageJson: false,
      codeUsages: [],
      totalUsages: 0,
      fileTypes: [],
    };

    try {
      // Get repository info to determine default branch if not specified
      const defaultBranch =
        branch || (await this.getDefaultBranch(owner, repo));

      // First check if package is in package.json
      result.isInPackageJson = await this.checkPackageJson(
        owner,
        repo,
        packageName,
        defaultBranch
      );

      // Search for code usage using GitHub's code search API
      const codeUsages = await this.searchCodeUsage(
        owner,
        repo,
        packageName,
        defaultBranch
      );
      result.codeUsages = codeUsages;
      result.totalUsages = codeUsages.length;

      // Extract file types
      const fileTypes = new Set<string>();
      codeUsages.forEach((usage) => {
        const ext = path.extname(usage.file).toLowerCase();
        if (ext) fileTypes.add(ext);
      });
      result.fileTypes = Array.from(fileTypes);

      console.log(
        `✅ Found ${result.totalUsages} code usages of "${packageName}" in ${result.repository}`
      );
      return result;
    } catch (error) {
      console.error(
        `❌ Error searching ${owner}/${repo}:`,
        (error as Error).message
      );
      throw error;
    }
  }

  private async getDefaultBranch(owner: string, repo: string): Promise<string> {
    try {
      const repoInfo = await this.octokit.repos.get({
        owner,
        repo,
      });
      return repoInfo.data.default_branch || "main";
    } catch (error) {
      console.warn(
        `⚠️  Could not get repository info for ${owner}/${repo}, defaulting to 'main'`
      );
      return "main";
    }
  }

  private async getFileContentSafely(
    owner: string,
    repo: string,
    path: string,
    branch: string
  ): Promise<any> {
    const branchesToTry = [branch, "main", "master", "develop"];

    for (const branchToTry of branchesToTry) {
      try {
        const response = await this.octokit.repos.getContent({
          owner,
          repo,
          path,
          ref: branchToTry,
        });
        return response;
      } catch (error: any) {
        if (
          error.status === 404 &&
          branchToTry !== branchesToTry[branchesToTry.length - 1]
        ) {
          // Continue to next branch if this is a 404 and not the last attempt
          continue;
        }
        // Re-throw for non-404 errors or if this was the last attempt
        throw error;
      }
    }

    // This should never be reached, but just in case
    throw new Error(`Could not access file ${path} in any branch`);
  }

  private async checkPackageJson(
    owner: string,
    repo: string,
    packageName: string,
    branch: string
  ): Promise<boolean> {
    try {
      const response = await this.getFileContentSafely(
        owner,
        repo,
        "package.json",
        branch
      );

      if ("content" in response.data && response.data.content) {
        const content = Buffer.from(response.data.content, "base64").toString();
        const packageJson = JSON.parse(content);

        return !!(
          packageJson.dependencies?.[packageName] ||
          packageJson.devDependencies?.[packageName] ||
          packageJson.peerDependencies?.[packageName] ||
          packageJson.optionalDependencies?.[packageName]
        );
      }
    } catch (error) {
      // package.json doesn't exist or other error - that's okay
      console.warn(
        `⚠️  Could not check package.json in ${owner}/${repo}:`,
        (error as Error).message
      );
    }
    return false;
  }

  private async searchCodeUsage(
    owner: string,
    repo: string,
    packageName: string,
    defaultBranch: string
  ): Promise<CodeUsage[]> {
    const usages: CodeUsage[] = [];

    // Create search patterns for different import styles
    const searchPatterns = [
      `import.*from.*["']${packageName}["']`, // ES6 import
      `import.*["']${packageName}["']`, // ES6 import (alternative)
      `require\\(["']${packageName}["']\\)`, // CommonJS require
      `import\\(["']${packageName}["']\\)`, // Dynamic import
      `from ["']${packageName}["']`, // import from
    ];

    try {
      for (const pattern of searchPatterns) {
        const searchQuery = `repo:${owner}/${repo} ${pattern}`;

        try {
          const searchResponse = await this.octokit.search.code({
            q: searchQuery,
            per_page: 100,
          });

          for (const item of searchResponse.data.items) {
            try {
              // Get the file content to extract the specific lines
              const fileResponse = await this.getFileContentSafely(
                owner,
                repo,
                item.path,
                defaultBranch
              );

              if ("content" in fileResponse.data) {
                const content = Buffer.from(
                  fileResponse.data.content,
                  "base64"
                ).toString();
                const lines = content.split("\n");

                // Search for the package usage in each line
                lines.forEach((line, index) => {
                  if (this.containsPackageUsage(line, packageName)) {
                    const usageType = this.determineUsageType(
                      line,
                      packageName
                    );

                    // Avoid duplicates
                    const isDuplicate = usages.some(
                      (usage) =>
                        usage.file === item.path &&
                        usage.line === index + 1 &&
                        usage.content.trim() === line.trim()
                    );

                    if (!isDuplicate) {
                      usages.push({
                        file: item.path,
                        line: index + 1,
                        content: line.trim(),
                        usageType,
                      });
                    }
                  }
                });
              }
            } catch (fileError) {
              console.warn(
                `⚠️  Could not analyze ${item.path}:`,
                (fileError as Error).message
              );
            }
          }

          // Rate limiting
          await this.delay(1000);
        } catch (searchError) {
          console.warn(
            `⚠️  Search pattern failed: ${pattern}`,
            (searchError as Error).message
          );
        }
      }
    } catch (error) {
      console.warn(
        `⚠️  Code search failed for ${packageName}:`,
        (error as Error).message
      );
    }

    return usages;
  }

  private containsPackageUsage(line: string, packageName: string): boolean {
    const patterns = [
      new RegExp(
        `import.*from.*["'\`]${this.escapeRegExp(packageName)}["'\`]`,
        "i"
      ),
      new RegExp(`import.*["'\`]${this.escapeRegExp(packageName)}["'\`]`, "i"),
      new RegExp(
        `require\\(["'\`]${this.escapeRegExp(packageName)}["'\`]\\)`,
        "i"
      ),
      new RegExp(
        `import\\(["'\`]${this.escapeRegExp(packageName)}["'\`]\\)`,
        "i"
      ),
    ];

    return patterns.some((pattern) => pattern.test(line));
  }

  private determineUsageType(
    line: string,
    packageName: string
  ): "import" | "require" | "dynamic-import" | "other" {
    if (line.includes("import(")) return "dynamic-import";
    if (line.includes("require(")) return "require";
    if (
      line.includes("import ") ||
      line.includes("import{") ||
      line.includes("import*")
    )
      return "import";
    return "other";
  }

  private escapeRegExp(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async searchMultipleRepositories(
    org: string,
    packageName: string,
    repositories?: string[]
  ): Promise<RepositoryCodeSearch[]> {
    const results: RepositoryCodeSearch[] = [];

    try {
      let reposToSearch: { owner: string; repo: string }[] = [];

      if (repositories && repositories.length > 0) {
        // Search specific repositories
        reposToSearch = repositories.map((repo) => ({
          owner: org,
          repo: repo,
        }));
      } else {
        // Get all repositories in the organization
        const allRepos = await this.getAllRepositories(org);
        reposToSearch = allRepos.map((repo) => ({
          owner: org,
          repo: repo.name,
        }));
      }

      console.log(
        `🔍 Searching ${reposToSearch.length} repositories for "${packageName}" usage...`
      );

      for (const { owner, repo } of reposToSearch) {
        try {
          const result = await this.searchPackageInRepositoryCode(
            owner,
            repo,
            packageName
          );

          // Always add result, even if no usages found, for comprehensive reporting
          results.push(result);

          // Rate limiting between repositories
          await this.delay(2000);
        } catch (error) {
          console.warn(
            `⚠️  Skipping ${owner}/${repo}:`,
            (error as Error).message
          );

          // Add empty result for failed repositories
          results.push({
            repository: `${owner}/${repo}`,
            packageName,
            isInPackageJson: false,
            codeUsages: [],
            totalUsages: 0,
            fileTypes: [],
          });
        }
      }

      return results;
    } catch (error) {
      console.error(
        `❌ Error searching repositories:`,
        (error as Error).message
      );
      throw error;
    }
  }

  private async getAllRepositories(org: string): Promise<Repository[]> {
    const repositories: Repository[] = [];
    let page = 1;
    const perPage = 100;

    while (true) {
      try {
        const response = await this.octokit.repos.listForOrg({
          org,
          type: "all",
          per_page: perPage,
          page: page,
        });

        if (response.data.length === 0) break;

        repositories.push(
          ...response.data.map((repo) => ({
            id: repo.id,
            name: repo.name,
            full_name: repo.full_name,
            html_url: repo.html_url,
            description: repo.description,
            updated_at: repo.updated_at || new Date().toISOString(),
            language: repo.language || null,
            owner: repo.owner,
          }))
        );

        if (response.data.length < perPage) break;
        page++;
      } catch (error) {
        console.error(
          `❌ Error fetching repositories (page ${page}):`,
          (error as Error).message
        );
        throw error;
      }
    }

    return repositories;
  }
}
