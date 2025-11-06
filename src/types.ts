export interface Repository {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  updated_at: string;
  language: string | null;
  owner: {
    login: string;
  };
}

export interface PackageJson {
  name?: string;
  version?: string;
  description?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  [key: string]: any;
}

export interface PackageUsage {
  repo: string;
  url: string;
  version: string;
  type: "dependency" | "devDependency";
}

export interface PackageInfo {
  name: string;
  repositories: PackageUsage[];
  totalUsage: number;
  versions: string[];
  npmInfo?: NpmPackageInfo | null;
  updateInfo?: UpdateInfo[];
  securityAnalysis?: SecurityAnalysis;
}

export interface RepositoryData {
  name: string;
  fullName: string;
  url: string;
  description: string | null;
  lastUpdated: string;
  language: string | null;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
}

export interface ScanSummary {
  totalRepos: number;
  reposWithPackageJson: number;
  totalPackages: number;
  uniquePackages: number;
}

export interface ScanData {
  scanDate: string;
  organization: string;
  repositories: RepositoryData[];
  packages: PackageInfo[];
  summary: ScanSummary;
}

export interface SearchUsage {
  type: "dependency" | "devDependency";
  version: string;
}

export interface SearchRepositoryResult {
  name: string;
  fullName: string;
  url: string;
  description: string | null;
  lastUpdated: string;
  language: string | null;
  usages: SearchUsage[];
}

export interface SearchSummary {
  totalRepos: number;
  reposWithPackage: number;
  dependencyUsage: number;
  devDependencyUsage: number;
  versions: string[];
}

export interface SearchResults {
  searchDate: string;
  organization: string;
  packageName: string;
  repositories: SearchRepositoryResult[];
  summary: SearchSummary;
}

export interface NpmPackageInfo {
  name: string;
  description?: string;
  latest?: string;
  versions: string[];
  homepage?: string;
  repository?: string;
  lastPublished?: string;
  license?: string;
  keywords: string[];
}

export interface SecurityVulnerability {
  id: string;
  severity: "low" | "moderate" | "high" | "critical";
  title: string;
  overview: string;
  vulnerable_versions: string;
  patched_versions: string;
  recommendation: string;
  cves: string[];
  source: "npm" | "github" | "snyk";
  published_date: string;
  references: string[];
}

export interface SecurityAnalysis {
  hasVulnerabilities: boolean;
  vulnerabilityCount: number;
  highestSeverity: "none" | "low" | "moderate" | "high" | "critical";
  vulnerabilities: SecurityVulnerability[];
  lastChecked: string;
  securityScore: number; // 0-100, higher is better
}

export interface UpdateInfo {
  hasUpdate: boolean;
  currentVersion?: string;
  latestVersion?: string;
  packageInfo?: NpmPackageInfo;
  updateType?: "major" | "minor" | "patch" | "other" | "unknown";
  reason?: string;
  version?: string;
}

export interface GitHubClientConfig {
  auth: string;
  baseUrl: string;
}

export interface CliOptions {
  org?: string;
  reportsDir?: string;
  package?: string;
}
