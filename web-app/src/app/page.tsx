"use client";

import { useState, useCallback, useEffect } from "react";
import { ScanData, PackageInfo } from "../types";
import { EnhancedStatsCard } from "../components/EnhancedStatsCard";
import { EnhancedFilterControls } from "../components/EnhancedFilterControls";
import { PackageUsageChart } from "../components/visualizations/PackageUsageChart";
import { SecurityDashboard } from "../components/visualizations/SecurityDashboard";
import { DependencyGraph } from "../components/visualizations/DependencyGraph";

export default function Dashboard() {
  const [data, setData] = useState<ScanData | null>(null);
  const [filteredPackages, setFilteredPackages] = useState<PackageInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "overview" | "security" | "dependencies" | "table"
  >("overview");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState<string>("");
  const [scanError, setScanError] = useState<string | null>(null);
  const [selectedPackage, setSelectedPackage] = useState<PackageInfo | null>(
    null
  );
  const [repositorySearchTerm, setRepositorySearchTerm] = useState("");
  const [repositoryTypeFilter, setRepositoryTypeFilter] = useState<
    "all" | "dependency" | "devDependency"
  >("all");
  const [repositorySortField, setRepositorySortField] = useState<
    "repo" | "version" | "type"
  >("repo");
  const [repositorySortDirection, setRepositorySortDirection] = useState<
    "asc" | "desc"
  >("asc");

  const transformDatabaseFormat = useCallback(
    (dbData: any): ScanData | null => {
      // Check if it's the database format (packages.db.json)
      if (
        dbData.version &&
        dbData.packages &&
        typeof dbData.packages === "object" &&
        !Array.isArray(dbData.packages)
      ) {
        const packagesArray: PackageInfo[] = [];
        const repoMap = new Map<string, any>();

        // Convert packages object to array
        Object.entries(dbData.packages).forEach(
          ([packageName, packageData]: [string, any]) => {
            const repositories = packageData.repositories || [];

            // Collect unique repositories
            repositories.forEach((repo: any) => {
              if (!repoMap.has(repo.repoId)) {
                repoMap.set(repo.repoId, {
                  name: repo.repoName,
                  fullName: repo.repoFullName,
                  url: repo.repoUrl,
                  description: repo.description || "",
                  lastUpdated: repo.lastSeen,
                  language: repo.language || "",
                  dependencies: {},
                  devDependencies: {},
                });
              }
            });

            // Create PackageInfo format
            const uniqueVersions = new Set<string>(
              repositories.map((r: any) => String(r.version))
            );
            const packageInfo: PackageInfo = {
              name: packageName,
              repositories: repositories.map((repo: any) => ({
                repo: repo.repoFullName,
                url: repo.repoUrl,
                version: repo.version,
                type:
                  repo.type === "devDependency"
                    ? "devDependency"
                    : "dependency",
              })),
              totalUsage: repositories.length,
              versions: Array.from(uniqueVersions),
            };

            packagesArray.push(packageInfo);
          }
        );

        return {
          scanDate: dbData.lastUpdated || new Date().toISOString(),
          organization: "Albertsons",
          repositories: Array.from(repoMap.values()),
          packages: packagesArray,
          summary: {
            totalRepos: repoMap.size,
            reposWithPackageJson: repoMap.size,
            totalPackages: packagesArray.reduce(
              (sum, p) => sum + p.totalUsage,
              0
            ),
            uniquePackages: packagesArray.length,
          },
        };
      }

      // Return as-is if not database format
      return dbData as ScanData;
    },
    []
  );

  const loadDataFromJson = useCallback(
    (rawData: any) => {
      try {
        // Transform database format if needed
        const scanData = transformDatabaseFormat(rawData);

        if (!scanData) {
          throw new Error("Invalid data format");
        }

        // Ensure required fields have defaults
        const normalizedData: ScanData = {
          scanDate: scanData.scanDate || new Date().toISOString(),
          organization: scanData.organization || "Unknown",
          repositories: scanData.repositories || [],
          packages: scanData.packages || [],
          summary: scanData.summary || {
            totalRepos: scanData.repositories?.length || 0,
            reposWithPackageJson:
              scanData.repositories?.filter(
                (r) => r.dependencies || r.devDependencies
              ).length || 0,
            totalPackages:
              scanData.packages?.reduce((sum, p) => sum + p.totalUsage, 0) || 0,
            uniquePackages: scanData.packages?.length || 0,
          },
        };

        setData(normalizedData);
        setFilteredPackages(normalizedData.packages);
        setLoadError(null);
        return true;
      } catch (error) {
        console.error("Error loading data:", error);
        setLoadError(
          error instanceof Error ? error.message : "Failed to load data"
        );
        return false;
      }
    },
    [transformDatabaseFormat]
  );

  // Auto-load packages.db.json on startup
  useEffect(() => {
    const loadDefaultData = async () => {
      setLoading(true);
      try {
        const response = await fetch("/data/packages.db.json");
        if (response.ok) {
          const rawData = await response.json();
          loadDataFromJson(rawData);
        } else {
          setLoadError(
            "Default data file not found. Please upload a scan file."
          );
        }
      } catch (error) {
        console.error("Error loading default data:", error);
        setLoadError("Could not load default data. Please upload a scan file.");
      } finally {
        setLoading(false);
      }
    };

    loadDefaultData();
  }, [loadDataFromJson]);

  const handleFileUpload = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      setLoading(true);
      try {
        const text = await file.text();
        const rawData = JSON.parse(text);
        loadDataFromJson(rawData);
      } catch (error) {
        console.error("Error parsing file:", error);
        alert("Error parsing file. Please ensure it's a valid JSON file.");
      } finally {
        setLoading(false);
      }
    },
    [loadDataFromJson]
  );

  const handleFilter = useCallback((filtered: PackageInfo[]) => {
    setFilteredPackages(filtered);
  }, []);

  const handlePackageClick = useCallback((packageInfo: PackageInfo) => {
    setSelectedPackage(packageInfo);
    setRepositorySearchTerm("");
    setRepositoryTypeFilter("all");
  }, []);

  const handleScanRepositories = useCallback(async () => {
    setScanning(true);
    setScanStatus("Initializing scan...");
    setScanError(null);

    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fast: true, // Use fast mode by default
          clearCache: false,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setScanStatus("Scan completed! Reloading data...");

        // Reload the data after successful scan
        setTimeout(async () => {
          try {
            const dataResponse = await fetch("/data/packages.db.json");
            if (dataResponse.ok) {
              const rawData = await dataResponse.json();
              loadDataFromJson(rawData);
              setScanStatus("Data updated successfully!");

              // Clear status after 3 seconds
              setTimeout(() => {
                setScanStatus("");
                setScanning(false);
              }, 3000);
            } else {
              throw new Error("Failed to load updated data");
            }
          } catch (error) {
            console.error("Error reloading data:", error);
            setScanError(
              "Scan completed but failed to reload data. Please refresh the page."
            );
            setScanning(false);
          }
        }, 1000);
      } else {
        setScanError(result.error || "Scan failed");
        setScanning(false);
      }
    } catch (error) {
      console.error("Error triggering scan:", error);
      setScanError(
        error instanceof Error ? error.message : "Failed to start scan"
      );
      setScanning(false);
    }
  }, [loadDataFromJson]);

  const exportToCSV = useCallback(() => {
    if (!filteredPackages.length) return;

    const headers = [
      "Package Name",
      "Total Usage",
      "Repositories Count",
      "Versions Count",
      "Has Vulnerabilities",
      "Vulnerability Count",
      "Highest Severity",
      "Security Score",
    ];

    const csvContent = [
      headers.join(","),
      ...filteredPackages.map((pkg) =>
        [
          `"${pkg.name}"`,
          pkg.totalUsage,
          pkg.repositories.length,
          pkg.versions.length,
          pkg.securityAnalysis?.hasVulnerabilities || false,
          pkg.securityAnalysis?.vulnerabilityCount || 0,
          pkg.securityAnalysis?.highestSeverity || "none",
          pkg.securityAnalysis?.securityScore || 100,
        ].join(",")
      ),
    ].join("\\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `package-analysis-${
      new Date().toISOString().split("T")[0]
    }.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filteredPackages]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
          <h1 className="text-2xl font-bold text-center mb-6">
            GitHub Enterprise Package Scanner
          </h1>

          {loadError && (
            <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">{loadError}</p>
            </div>
          )}

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <input
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className="cursor-pointer flex flex-col items-center"
            >
              <svg
                className="w-12 h-12 text-gray-400 mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
              <span className="text-lg font-medium text-gray-700">
                Upload Scan Data
              </span>
              <span className="text-sm text-gray-500 mt-1">
                JSON files only
              </span>
            </label>
          </div>
          <p className="text-sm text-gray-600 mt-4 text-center">
            Upload a JSON file generated by the GitHub Enterprise scanner to
            view analysis and visualizations.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              GitHub Enterprise Package Analysis
            </h1>
            <p className="text-gray-600">
              Organization: {data.organization} • Scanned:{" "}
              {new Date(data.scanDate).toLocaleDateString()}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            {/* Scan Repositories Button */}
            <button
              onClick={handleScanRepositories}
              disabled={scanning}
              className={`inline-flex items-center px-4 py-2 rounded-lg transition-colors shadow ${
                scanning
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-green-600 hover:bg-green-700 text-white"
              }`}
            >
              {scanning ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 mr-2"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Scanning...
                </>
              ) : (
                <>
                  <svg
                    className="w-5 h-5 mr-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                  Scan Repositories
                </>
              )}
            </button>

            {/* Load Different File Button */}
            <div>
              <input
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload-header"
                disabled={scanning}
              />
              <label
                htmlFor="file-upload-header"
                className={`inline-flex items-center px-4 py-2 rounded-lg transition-colors shadow ${
                  scanning
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700 cursor-pointer text-white"
                }`}
              >
                <svg
                  className="w-5 h-5 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                  />
                </svg>
                Load Different File
              </label>
            </div>
          </div>
        </div>

        {/* Scan Status Messages */}
        {scanStatus && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center">
              <svg
                className="w-5 h-5 text-blue-600 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p className="text-sm text-blue-800">{scanStatus}</p>
            </div>
          </div>
        )}

        {scanError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <svg
                className="w-5 h-5 text-red-600 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div className="flex-1">
                <p className="text-sm text-red-800">{scanError}</p>
              </div>
              <button
                onClick={() => setScanError(null)}
                className="text-red-600 hover:text-red-800"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <EnhancedStatsCard
            title="Total Repositories"
            value={data.summary.totalRepos}
            subtitle={`${data.summary.reposWithPackageJson} with package.json`}
          />
          <EnhancedStatsCard
            title="Unique Packages"
            value={data.summary.uniquePackages}
            subtitle={`${data.summary.totalPackages} total usages`}
          />
          <EnhancedStatsCard
            title="Security Issues"
            value={
              filteredPackages.filter(
                (p) => p.securityAnalysis?.hasVulnerabilities
              ).length
            }
            subtitle="packages with vulnerabilities"
            highlight="danger"
          />
          <EnhancedStatsCard
            title="Security Score"
            value={`${Math.round(
              (filteredPackages.filter(
                (p) => !p.securityAnalysis?.hasVulnerabilities
              ).length /
                filteredPackages.length) *
                100
            )}%`}
            subtitle="packages are secure"
            highlight="success"
          />
        </div>

        {/* Navigation Tabs */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              {[
                { id: "overview", label: "Overview", icon: "📊" },
                { id: "security", label: "Security Analysis", icon: "🔒" },
                { id: "dependencies", label: "Dependency Graph", icon: "🕸️" },
                { id: "table", label: "Package Table", icon: "📋" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                    activeTab === tab.id
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  {tab.icon} {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="mb-6">
          <EnhancedFilterControls
            packages={data.packages}
            onFilter={handleFilter}
          />
        </div>

        {/* Tab Content */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-xl font-semibold mb-4">
                  Top Packages by Usage (Bar Chart)
                </h3>
                <PackageUsageChart
                  packages={filteredPackages}
                  chartType="bar"
                  maxItems={15}
                  onPackageClick={handlePackageClick}
                />
              </div>
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-xl font-semibold mb-4">
                  Package Usage Distribution (Pie Chart)
                </h3>
                <PackageUsageChart
                  packages={filteredPackages}
                  chartType="pie"
                  maxItems={10}
                  onPackageClick={handlePackageClick}
                />
              </div>
            </div>

            {/* Repository Details Table for Selected Package */}
            {selectedPackage && (
              <div className="bg-white rounded-lg shadow">
                <div className="p-6 border-b border-gray-200">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h3 className="text-xl font-semibold">
                        Repositories Using: {selectedPackage.name}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        {selectedPackage.repositories.length} repositories •{" "}
                        {selectedPackage.versions.length} versions
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedPackage(null)}
                      className="text-gray-500 hover:text-gray-700"
                      title="Close"
                    >
                      <svg
                        className="w-6 h-6"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>

                  {/* Filter and Sort Controls */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Search */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Search Repository
                      </label>
                      <input
                        type="text"
                        value={repositorySearchTerm}
                        onChange={(e) =>
                          setRepositorySearchTerm(e.target.value)
                        }
                        placeholder="Filter by repository name..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    {/* Type Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Type
                      </label>
                      <select
                        value={repositoryTypeFilter}
                        onChange={(e) =>
                          setRepositoryTypeFilter(e.target.value as any)
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="all">All Types</option>
                        <option value="dependency">Dependency</option>
                        <option value="devDependency">Dev Dependency</option>
                      </select>
                    </div>

                    {/* Sort */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Sort By
                      </label>
                      <div className="flex gap-2">
                        <select
                          value={repositorySortField}
                          onChange={(e) =>
                            setRepositorySortField(e.target.value as any)
                          }
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="repo">Repository</option>
                          <option value="version">Version</option>
                          <option value="type">Type</option>
                        </select>
                        <button
                          onClick={() =>
                            setRepositorySortDirection(
                              repositorySortDirection === "asc" ? "desc" : "asc"
                            )
                          }
                          className="px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                          title={`Sort ${
                            repositorySortDirection === "asc"
                              ? "descending"
                              : "ascending"
                          }`}
                        >
                          {repositorySortDirection === "asc" ? "↑" : "↓"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Repository Table */}
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Repository
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Version
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Type
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {selectedPackage.repositories
                        .filter((repo) => {
                          const matchesSearch = repo.repo
                            .toLowerCase()
                            .includes(repositorySearchTerm.toLowerCase());
                          const matchesType =
                            repositoryTypeFilter === "all" ||
                            repo.type === repositoryTypeFilter;
                          return matchesSearch && matchesType;
                        })
                        .sort((a, b) => {
                          let aVal: string, bVal: string;
                          switch (repositorySortField) {
                            case "repo":
                              aVal = a.repo;
                              bVal = b.repo;
                              break;
                            case "version":
                              aVal = a.version;
                              bVal = b.version;
                              break;
                            case "type":
                              aVal = a.type;
                              bVal = b.type;
                              break;
                            default:
                              aVal = a.repo;
                              bVal = b.repo;
                          }
                          if (repositorySortDirection === "asc") {
                            return aVal.localeCompare(bVal);
                          } else {
                            return bVal.localeCompare(aVal);
                          }
                        })
                        .map((repo, index) => (
                          <tr
                            key={`${repo.repo}-${index}`}
                            className={
                              index % 2 === 0 ? "bg-white" : "bg-gray-50"
                            }
                          >
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">
                                {repo.repo}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900">
                                {repo.version}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                  repo.type === "dependency"
                                    ? "bg-blue-100 text-blue-800"
                                    : "bg-purple-100 text-purple-800"
                                }`}
                              >
                                {repo.type === "dependency"
                                  ? "Dependency"
                                  : "Dev Dependency"}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <a
                                href={repo.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 text-sm"
                              >
                                View Repository →
                              </a>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                {/* No Results Message */}
                {selectedPackage.repositories.filter((repo) => {
                  const matchesSearch = repo.repo
                    .toLowerCase()
                    .includes(repositorySearchTerm.toLowerCase());
                  const matchesType =
                    repositoryTypeFilter === "all" ||
                    repo.type === repositoryTypeFilter;
                  return matchesSearch && matchesType;
                }).length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No repositories match your filters
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "security" && (
          <SecurityDashboard packages={filteredPackages} />
        )}

        {activeTab === "dependencies" && (
          <DependencyGraph
            packages={filteredPackages}
            repositories={data.repositories}
            maxNodes={50}
          />
        )}

        {activeTab === "table" && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-semibold">Package Details</h3>
                <button
                  onClick={exportToCSV}
                  className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                >
                  Export CSV
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Package
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Usage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Repositories
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Versions
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Security
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPackages.slice(0, 100).map((pkg, index) => (
                    <tr
                      key={pkg.name}
                      className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {pkg.name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {pkg.totalUsage}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {pkg.repositories.length}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {pkg.versions.length}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {pkg.securityAnalysis?.hasVulnerabilities ? (
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                            ⚠️ {pkg.securityAnalysis.vulnerabilityCount} issues
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                            ✅ Secure
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
