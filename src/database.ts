import { promises as fs } from "fs";
import path from "path";
import {
  PackageInfo,
  RepositoryData,
  ScanData,
  SearchResults,
  NpmPackageInfo,
} from "./types";

export interface DatabaseRecord {
  id: string;
  packageName: string;
  repositories: PackageUsageRecord[];
  versions: VersionRecord[];
  npmInfo?: NpmPackageInfo | null;
  firstSeen: string;
  lastSeen: string;
  lastUpdated: string;
}

export interface PackageUsageRecord {
  repoId: string;
  repoName: string;
  repoFullName: string;
  repoUrl: string;
  version: string;
  type: "dependency" | "devDependency";
  firstSeen: string;
  lastSeen: string;
  language?: string | null;
  description?: string | null;
}

export interface VersionRecord {
  version: string;
  repoCount: number;
  firstSeen: string;
  lastSeen: string;
}

export interface RepositoryRecord {
  id: string;
  name: string;
  fullName: string;
  url: string;
  description?: string | null;
  language?: string | null;
  packages: PackageReference[];
  firstSeen: string;
  lastSeen: string;
  lastUpdated: string;
}

export interface PackageReference {
  packageName: string;
  version: string;
  type: "dependency" | "devDependency";
  firstSeen: string;
  lastSeen: string;
}

export interface DatabaseSchema {
  version: string;
  lastUpdated: string;
  packages: Record<string, DatabaseRecord>;
  repositories: Record<string, RepositoryRecord>;
  scans: ScanMetadata[];
}

export interface ScanMetadata {
  id: string;
  date: string;
  organization: string;
  totalRepos: number;
  reposWithPackageJson: number;
  totalPackages: number;
  uniquePackages: number;
}

export interface QueryOptions {
  packageName?: string;
  repoName?: string;
  version?: string;
  type?: "dependency" | "devDependency";
  language?: string;
  outdatedOnly?: boolean;
  limit?: number;
  offset?: number;
}

export interface DependencyMap {
  [packageName: string]: {
    directDependents: string[];
    indirectDependents: string[];
    totalDependents: number;
  };
}

export class PackageDatabase {
  private dbPath: string;
  private data: DatabaseSchema;

  constructor(dbPath?: string) {
    this.dbPath =
      dbPath || path.join(process.cwd(), "data", "packages.db.json");
    this.data = {
      version: "1.0.0",
      lastUpdated: new Date().toISOString(),
      packages: {},
      repositories: {},
      scans: [],
    };
  }

  async initialize(): Promise<void> {
    try {
      await fs.mkdir(path.dirname(this.dbPath), { recursive: true });

      if (await this.fileExists(this.dbPath)) {
        await this.load();
      } else {
        await this.save();
      }
    } catch (error) {
      throw new Error(
        `Failed to initialize database: ${(error as Error).message}`
      );
    }
  }

  private async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  private async load(): Promise<void> {
    try {
      const content = await fs.readFile(this.dbPath, "utf-8");
      this.data = JSON.parse(content);
    } catch (error) {
      throw new Error(`Failed to load database: ${(error as Error).message}`);
    }
  }

  private async save(): Promise<void> {
    try {
      this.data.lastUpdated = new Date().toISOString();
      await fs.writeFile(this.dbPath, JSON.stringify(this.data, null, 2));
    } catch (error) {
      throw new Error(`Failed to save database: ${(error as Error).message}`);
    }
  }

  async updateFromScan(scanData: ScanData): Promise<void> {
    const scanId = `scan_${Date.now()}`;
    const currentTime = new Date().toISOString();

    // Add scan metadata
    this.data.scans.push({
      id: scanId,
      date: scanData.scanDate,
      organization: scanData.organization,
      totalRepos: scanData.summary.totalRepos,
      reposWithPackageJson: scanData.summary.reposWithPackageJson,
      totalPackages: scanData.summary.totalPackages,
      uniquePackages: scanData.summary.uniquePackages,
    });

    // Update repositories
    for (const repo of scanData.repositories) {
      const repoId = `${repo.fullName}`.toLowerCase();

      const packages: PackageReference[] = [];

      // Process dependencies
      Object.entries(repo.dependencies).forEach(([name, version]) => {
        packages.push({
          packageName: name,
          version,
          type: "dependency",
          firstSeen:
            this.data.repositories[repoId]?.packages.find(
              (p) => p.packageName === name
            )?.firstSeen || currentTime,
          lastSeen: currentTime,
        });
      });

      // Process devDependencies
      Object.entries(repo.devDependencies).forEach(([name, version]) => {
        packages.push({
          packageName: name,
          version,
          type: "devDependency",
          firstSeen:
            this.data.repositories[repoId]?.packages.find(
              (p) => p.packageName === name
            )?.firstSeen || currentTime,
          lastSeen: currentTime,
        });
      });

      this.data.repositories[repoId] = {
        id: repoId,
        name: repo.name,
        fullName: repo.fullName,
        url: repo.url,
        description: repo.description,
        language: repo.language,
        packages,
        firstSeen: this.data.repositories[repoId]?.firstSeen || currentTime,
        lastSeen: currentTime,
        lastUpdated: repo.lastUpdated,
      };
    }

    // Update packages
    for (const pkg of scanData.packages) {
      const packageId = pkg.name.toLowerCase();

      const repositories: PackageUsageRecord[] = pkg.repositories.map(
        (usage) => ({
          repoId: usage.repo.toLowerCase(),
          repoName: usage.repo.split("/").pop() || usage.repo,
          repoFullName: usage.repo,
          repoUrl: usage.url,
          version: usage.version,
          type: usage.type,
          firstSeen:
            this.data.packages[packageId]?.repositories.find(
              (r) => r.repoFullName === usage.repo
            )?.firstSeen || currentTime,
          lastSeen: currentTime,
          language: scanData.repositories.find((r) => r.fullName === usage.repo)
            ?.language,
          description: scanData.repositories.find(
            (r) => r.fullName === usage.repo
          )?.description,
        })
      );

      const versions: VersionRecord[] = pkg.versions.map((version) => {
        const repoCount = repositories.filter(
          (r) => r.version === version
        ).length;
        const existing = this.data.packages[packageId]?.versions.find(
          (v) => v.version === version
        );

        return {
          version,
          repoCount,
          firstSeen: existing?.firstSeen || currentTime,
          lastSeen: currentTime,
        };
      });

      this.data.packages[packageId] = {
        id: packageId,
        packageName: pkg.name,
        repositories,
        versions,
        npmInfo: pkg.npmInfo,
        firstSeen: this.data.packages[packageId]?.firstSeen || currentTime,
        lastSeen: currentTime,
        lastUpdated: currentTime,
      };
    }

    await this.save();
  }

  // Query methods
  async getOutdatedPackages(): Promise<DatabaseRecord[]> {
    const outdated: DatabaseRecord[] = [];

    for (const pkg of Object.values(this.data.packages)) {
      if (pkg.npmInfo?.latest) {
        const hasOutdated = pkg.versions.some(
          (v) => v.version !== pkg.npmInfo!.latest
        );
        if (hasOutdated) {
          outdated.push(pkg);
        }
      }
    }

    return outdated;
  }

  async getPackageUsage(packageName: string): Promise<DatabaseRecord | null> {
    const packageId = packageName.toLowerCase();
    return this.data.packages[packageId] || null;
  }

  async getRepositoriesUsingPackage(
    packageName: string
  ): Promise<RepositoryRecord[]> {
    const packageId = packageName.toLowerCase();
    const pkg = this.data.packages[packageId];

    if (!pkg) return [];

    const repoIds = pkg.repositories.map((r) => r.repoId);
    return repoIds.map((id) => this.data.repositories[id]).filter(Boolean);
  }

  async getDependencyMap(): Promise<DependencyMap> {
    const dependencyMap: DependencyMap = {};

    // Build dependency relationships
    for (const [repoId, repo] of Object.entries(this.data.repositories)) {
      const dependencies = repo.packages.filter((p) => p.type === "dependency");

      for (const dep of dependencies) {
        if (!dependencyMap[dep.packageName]) {
          dependencyMap[dep.packageName] = {
            directDependents: [],
            indirectDependents: [],
            totalDependents: 0,
          };
        }

        if (
          !dependencyMap[dep.packageName].directDependents.includes(
            repo.fullName
          )
        ) {
          dependencyMap[dep.packageName].directDependents.push(repo.fullName);
        }
      }
    }

    // Calculate totals
    for (const pkg of Object.keys(dependencyMap)) {
      dependencyMap[pkg].totalDependents =
        dependencyMap[pkg].directDependents.length;
    }

    return dependencyMap;
  }

  async searchPackages(query: QueryOptions): Promise<DatabaseRecord[]> {
    let results = Object.values(this.data.packages);

    if (query.packageName) {
      const searchTerm = query.packageName.toLowerCase();
      results = results.filter((pkg) =>
        pkg.packageName.toLowerCase().includes(searchTerm)
      );
    }

    if (query.version) {
      results = results.filter((pkg) =>
        pkg.versions.some((v) => v.version === query.version)
      );
    }

    if (query.type) {
      results = results.filter((pkg) =>
        pkg.repositories.some((r) => r.type === query.type)
      );
    }

    if (query.language) {
      results = results.filter((pkg) =>
        pkg.repositories.some((r) => r.language === query.language)
      );
    }

    if (query.outdatedOnly) {
      results = results.filter(
        (pkg) =>
          pkg.npmInfo?.latest &&
          pkg.versions.some((v) => v.version !== pkg.npmInfo!.latest)
      );
    }

    // Apply pagination
    if (query.offset) {
      results = results.slice(query.offset);
    }

    if (query.limit) {
      results = results.slice(0, query.limit);
    }

    return results;
  }

  async getStats(): Promise<{
    totalPackages: number;
    totalRepositories: number;
    totalScans: number;
    lastScan?: string;
    mostUsedPackages: { name: string; usage: number }[];
    languageDistribution: Record<string, number>;
  }> {
    const totalPackages = Object.keys(this.data.packages).length;
    const totalRepositories = Object.keys(this.data.repositories).length;
    const totalScans = this.data.scans.length;

    const lastScan =
      this.data.scans.length > 0
        ? this.data.scans[this.data.scans.length - 1].date
        : undefined;

    // Most used packages
    const mostUsedPackages = Object.values(this.data.packages)
      .map((pkg) => ({ name: pkg.packageName, usage: pkg.repositories.length }))
      .sort((a, b) => b.usage - a.usage)
      .slice(0, 10);

    // Language distribution
    const languageDistribution: Record<string, number> = {};
    for (const repo of Object.values(this.data.repositories)) {
      const lang = repo.language || "unknown";
      languageDistribution[lang] = (languageDistribution[lang] || 0) + 1;
    }

    return {
      totalPackages,
      totalRepositories,
      totalScans,
      lastScan,
      mostUsedPackages,
      languageDistribution,
    };
  }

  async exportData(): Promise<DatabaseSchema> {
    return { ...this.data };
  }

  async importData(data: DatabaseSchema): Promise<void> {
    this.data = data;
    await this.save();
  }

  async clearDatabase(): Promise<void> {
    this.data = {
      version: "1.0.0",
      lastUpdated: new Date().toISOString(),
      packages: {},
      repositories: {},
      scans: [],
    };
    await this.save();
  }
}
