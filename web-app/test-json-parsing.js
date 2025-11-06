// Test JSON parsing functionality
console.log("Testing JSON parsing...");

// Test 1: Basic JSON parsing
try {
  const testData = '{"test": "value"}';
  const parsed = JSON.parse(testData);
  console.log("✅ Basic JSON parsing works:", parsed);
} catch (error) {
  console.error("❌ Basic JSON parsing failed:", error);
}

// Test 2: Test with scan data structure
try {
  const scanData = {
    scanDate: new Date().toISOString(),
    organization: "test-org",
    repositories: [],
    packages: [
      {
        name: "test-package",
        repositories: [],
        totalUsage: 1,
        versions: ["1.0.0"],
        securityAnalysis: {
          hasVulnerabilities: false,
          vulnerabilityCount: 0,
          highestSeverity: "none",
          vulnerabilities: [],
          lastChecked: new Date().toISOString(),
          securityScore: 100,
        },
      },
    ],
    summary: {
      totalRepos: 0,
      reposWithPackageJson: 0,
      totalPackages: 1,
      uniquePackages: 1,
    },
  };

  const jsonString = JSON.stringify(scanData);
  const reparsed = JSON.parse(jsonString);
  console.log("✅ Scan data JSON parsing works");
  console.log("Package count:", reparsed.packages.length);
} catch (error) {
  console.error("❌ Scan data JSON parsing failed:", error);
}

export {};
