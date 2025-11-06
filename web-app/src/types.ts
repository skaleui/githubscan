export interface SecurityVulnerability {
  id: string;
  title: string;
  description: string;
  severity: "critical" | "high" | "medium" | "low";
  cvssScore?: number;
  cve?: string;
  reference?: string;
  patchedVersions?: string[];
}

export interface SecurityAnalysis {
  hasVulnerabilities: boolean;
  vulnerabilityCount: number;
  highestSeverity: "critical" | "high" | "medium" | "low" | "none";
  vulnerabilities: SecurityVulnerability[];
  lastChecked: string;
  securityScore: number; // 0-100, lower means more vulnerable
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
  securityAnalysis?: SecurityAnalysis;
}

export interface RepositoryData {
  name: string;
  fullName: string;
  url: string;
  description?: string;
  lastUpdated: string;
  language?: string;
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
