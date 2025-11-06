import axios from "axios";
import { SecurityVulnerability, SecurityAnalysis } from "./types";

interface NpmAuditVulnerability {
  id: number;
  title: string;
  severity: "low" | "moderate" | "high" | "critical";
  vulnerable_versions: string;
  patched_versions: string;
  overview: string;
  recommendation: string;
  references: string;
  created: string;
  updated: string;
  cves: string[];
}

interface NpmAuditResponse {
  vulnerabilities: Record<
    string,
    {
      name: string;
      severity: string;
      via: Array<NpmAuditVulnerability | string>;
      effects: string[];
      range: string;
      nodes: string[];
      fixAvailable: boolean | object;
    }
  >;
  metadata: {
    vulnerabilities: {
      info: number;
      low: number;
      moderate: number;
      high: number;
      critical: number;
      total: number;
    };
  };
}

export class SecurityScanner {
  private cache: Map<string, SecurityAnalysis> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 1000 * 60 * 60 * 24; // 24 hours

  /**
   * Get security analysis for a package
   */
  async getPackageSecurity(
    packageName: string,
    version?: string
  ): Promise<SecurityAnalysis> {
    const cacheKey = `${packageName}@${version || "latest"}`;

    // Check cache first
    if (this.cache.has(cacheKey) && this.isCacheValid(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    try {
      console.log(
        `🔍 Checking security for ${packageName}${
          version ? `@${version}` : ""
        }...`
      );

      // Try multiple sources for comprehensive security data
      const vulnerabilities = await Promise.allSettled([
        this.checkNpmAudit(packageName, version),
        this.checkGitHubAdvisories(packageName),
        this.checkOSSIndex(packageName, version),
      ]);

      // Combine results from all sources
      const allVulns: SecurityVulnerability[] = [];

      vulnerabilities.forEach((result, index) => {
        if (result.status === "fulfilled" && result.value) {
          allVulns.push(...result.value);
        } else if (result.status === "rejected") {
          console.warn(
            `Security check ${index} failed for ${packageName}:`,
            result.reason
          );
        }
      });

      // Remove duplicates based on CVE IDs
      const uniqueVulns = this.deduplicateVulnerabilities(allVulns);

      const analysis: SecurityAnalysis = {
        hasVulnerabilities: uniqueVulns.length > 0,
        vulnerabilityCount: uniqueVulns.length,
        highestSeverity: this.getHighestSeverity(uniqueVulns),
        vulnerabilities: uniqueVulns,
        lastChecked: new Date().toISOString(),
        securityScore: this.calculateSecurityScore(uniqueVulns),
      };

      // Cache the result
      this.cache.set(cacheKey, analysis);
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);

      return analysis;
    } catch (error) {
      console.error(`❌ Security check failed for ${packageName}:`, error);

      // Return minimal analysis on error
      return {
        hasVulnerabilities: false,
        vulnerabilityCount: 0,
        highestSeverity: "none",
        vulnerabilities: [],
        lastChecked: new Date().toISOString(),
        securityScore: 50, // Neutral score when we can't determine
      };
    }
  }

  /**
   * Check npm audit API
   */
  private async checkNpmAudit(
    packageName: string,
    version?: string
  ): Promise<SecurityVulnerability[]> {
    try {
      // Use npm audit API (requires creating a package-lock.json-like structure)
      const mockPackageJson = {
        name: "temp-audit",
        version: "1.0.0",
        dependencies: {
          [packageName]: version || "*",
        },
      };

      // Note: In a real implementation, you might want to use npm audit command directly
      // or the official npm registry API for vulnerability data

      return []; // Placeholder - would implement actual npm audit API call
    } catch (error) {
      console.warn(`npm audit check failed for ${packageName}:`, error);
      return [];
    }
  }

  /**
   * Check GitHub Security Advisories
   */
  private async checkGitHubAdvisories(
    packageName: string
  ): Promise<SecurityVulnerability[]> {
    try {
      // GitHub GraphQL API for security advisories
      const query = `
        query {
          securityAdvisories(first: 10, ecosystem: NPM, package: "${packageName}") {
            nodes {
              id
              summary
              description
              severity
              publishedAt
              vulnerabilities(first: 10) {
                nodes {
                  package {
                    name
                  }
                  vulnerableVersionRange
                  firstPatchedVersion {
                    identifier
                  }
                }
              }
              references {
                url
              }
              identifiers {
                type
                value
              }
            }
          }
        }
      `;

      // This would require GitHub token and proper GraphQL implementation
      // For now, return empty array
      return [];
    } catch (error) {
      console.warn(`GitHub advisories check failed for ${packageName}:`, error);
      return [];
    }
  }

  /**
   * Check OSS Index (Sonatype)
   */
  private async checkOSSIndex(
    packageName: string,
    version?: string
  ): Promise<SecurityVulnerability[]> {
    try {
      const component = `pkg:npm/${packageName}${version ? `@${version}` : ""}`;

      const response = await axios.post(
        "https://ossindex.sonatype.org/api/v3/component-report",
        {
          coordinates: [component],
        },
        {
          timeout: 10000,
          headers: {
            "Content-Type": "application/json",
            "User-Agent": "enterprise-github-scan/1.0.0",
          },
        }
      );

      const vulnerabilities: SecurityVulnerability[] = [];

      if (
        response.data &&
        response.data[0] &&
        response.data[0].vulnerabilities
      ) {
        response.data[0].vulnerabilities.forEach((vuln: any) => {
          vulnerabilities.push({
            id: vuln.id || vuln.cve || "unknown",
            severity: this.mapSeverity(vuln.cvssScore),
            title: vuln.title || "Security Vulnerability",
            overview: vuln.description || "No description available",
            vulnerable_versions: "*", // OSS Index doesn't always provide version ranges
            patched_versions: "See recommendation",
            recommendation: vuln.description || "Update to latest version",
            cves: vuln.cve ? [vuln.cve] : [],
            source: "snyk", // OSS Index is powered by Sonatype/Snyk data
            published_date: new Date().toISOString(),
            references: vuln.reference ? [vuln.reference] : [],
          });
        });
      }

      return vulnerabilities;
    } catch (error) {
      console.warn(`OSS Index check failed for ${packageName}:`, error);
      return [];
    }
  }

  /**
   * Remove duplicate vulnerabilities based on CVE IDs
   */
  private deduplicateVulnerabilities(
    vulnerabilities: SecurityVulnerability[]
  ): SecurityVulnerability[] {
    const seen = new Set<string>();
    const unique: SecurityVulnerability[] = [];

    for (const vuln of vulnerabilities) {
      const key = vuln.cves.length > 0 ? vuln.cves[0] : vuln.id;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(vuln);
      }
    }

    return unique.sort(
      (a, b) =>
        this.severityWeight(b.severity) - this.severityWeight(a.severity)
    );
  }

  /**
   * Get the highest severity from a list of vulnerabilities
   */
  private getHighestSeverity(
    vulnerabilities: SecurityVulnerability[]
  ): SecurityAnalysis["highestSeverity"] {
    if (vulnerabilities.length === 0) return "none";

    const severities = vulnerabilities.map((v) => v.severity);

    if (severities.includes("critical")) return "critical";
    if (severities.includes("high")) return "high";
    if (severities.includes("moderate")) return "moderate";
    if (severities.includes("low")) return "low";

    return "none";
  }

  /**
   * Calculate security score (0-100, higher is better)
   */
  private calculateSecurityScore(
    vulnerabilities: SecurityVulnerability[]
  ): number {
    if (vulnerabilities.length === 0) return 100;

    let penalty = 0;
    vulnerabilities.forEach((vuln) => {
      switch (vuln.severity) {
        case "critical":
          penalty += 40;
          break;
        case "high":
          penalty += 25;
          break;
        case "moderate":
          penalty += 10;
          break;
        case "low":
          penalty += 5;
          break;
      }
    });

    return Math.max(0, 100 - penalty);
  }

  /**
   * Map CVSS score to severity
   */
  private mapSeverity(cvssScore: number): SecurityVulnerability["severity"] {
    if (cvssScore >= 9.0) return "critical";
    if (cvssScore >= 7.0) return "high";
    if (cvssScore >= 4.0) return "moderate";
    return "low";
  }

  /**
   * Get severity weight for sorting
   */
  private severityWeight(severity: SecurityVulnerability["severity"]): number {
    switch (severity) {
      case "critical":
        return 4;
      case "high":
        return 3;
      case "moderate":
        return 2;
      case "low":
        return 1;
      default:
        return 0;
    }
  }

  /**
   * Check if cache entry is still valid
   */
  private isCacheValid(cacheKey: string): boolean {
    const expiry = this.cacheExpiry.get(cacheKey);
    return expiry ? Date.now() < expiry : false;
  }

  /**
   * Clear expired cache entries
   */
  public clearExpiredCache(): void {
    const now = Date.now();
    for (const [key, expiry] of this.cacheExpiry.entries()) {
      if (now >= expiry) {
        this.cache.delete(key);
        this.cacheExpiry.delete(key);
      }
    }
  }

  /**
   * Get cache statistics
   */
  public getCacheStats(): { size: number; hitRate: number } {
    return {
      size: this.cache.size,
      hitRate: 0, // Would track hits/misses in a real implementation
    };
  }
}

export const securityScanner = new SecurityScanner();
