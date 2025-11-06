import axios from "axios";
import * as semver from "semver";
import { NpmPackageInfo, UpdateInfo } from "./types";

export class NpmRegistry {
  private baseUrl: string;

  constructor() {
    this.baseUrl = "https://registry.npmjs.org";
  }

  async getPackageInfo(packageName: string): Promise<NpmPackageInfo | null> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/${encodeURIComponent(packageName)}`
      );
      const data = response.data;

      return {
        name: data.name,
        description: data.description,
        latest: data["dist-tags"]?.latest,
        versions: Object.keys(data.versions || {}),
        homepage: data.homepage,
        repository: data.repository?.url,
        lastPublished: data.time?.[data["dist-tags"]?.latest],
        license: data.license,
        keywords: data.keywords || [],
      };
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null; // Package not found
      }
      throw new Error(
        `Failed to fetch package info for ${packageName}: ${error.message}`
      );
    }
  }

  async checkForUpdates(
    packageName: string,
    currentVersion: string
  ): Promise<UpdateInfo> {
    try {
      const packageInfo = await this.getPackageInfo(packageName);
      if (!packageInfo) {
        return {
          hasUpdate: false,
          reason: "Package not found in npm registry",
        };
      }

      const cleanCurrentVersion = semver.coerce(currentVersion);
      const latestVersion = packageInfo.latest;

      if (!cleanCurrentVersion || !latestVersion) {
        return {
          hasUpdate: true,
          currentVersion,
          latestVersion,
          reason: "Could not parse current version",
        };
      }

      const hasUpdate = semver.gt(latestVersion, cleanCurrentVersion);

      return {
        hasUpdate,
        currentVersion: cleanCurrentVersion.version,
        latestVersion,
        packageInfo,
        updateType: hasUpdate
          ? this.getUpdateType(cleanCurrentVersion.version, latestVersion)
          : undefined,
      };
    } catch (error) {
      return {
        hasUpdate: false,
        reason: `Error checking updates: ${(error as Error).message}`,
      };
    }
  }

  private getUpdateType(
    current: string,
    latest: string
  ): "major" | "minor" | "patch" | "other" | "unknown" {
    try {
      const diff = semver.diff(current, latest);
      switch (diff) {
        case "major":
          return "major";
        case "minor":
          return "minor";
        case "patch":
          return "patch";
        default:
          return "other";
      }
    } catch (error) {
      return "unknown";
    }
  }
}
