import React, { useState, useMemo } from "react";
import { PackageInfo } from "../types";

interface EnhancedFilterControlsProps {
  packages: PackageInfo[];
  onFilter: (filtered: PackageInfo[]) => void;
}

export function EnhancedFilterControls({
  packages,
  onFilter,
}: EnhancedFilterControlsProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<
    "name" | "totalUsage" | "versions"
  >("totalUsage");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [securityFilter, setSecurityFilter] = useState<
    "all" | "secure" | "vulnerable"
  >("all");

  const filteredAndSortedPackages = useMemo(() => {
    let filtered = packages.filter((pkg) => {
      // Search filter
      if (
        searchTerm &&
        !pkg.name.toLowerCase().includes(searchTerm.toLowerCase())
      ) {
        return false;
      }

      // Security filter
      if (
        securityFilter === "secure" &&
        pkg.securityAnalysis?.hasVulnerabilities
      ) {
        return false;
      }
      if (
        securityFilter === "vulnerable" &&
        !pkg.securityAnalysis?.hasVulnerabilities
      ) {
        return false;
      }

      return true;
    });

    // Sort
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortField) {
        case "name":
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case "totalUsage":
          aValue = a.totalUsage;
          bValue = b.totalUsage;
          break;
        case "versions":
          aValue = a.versions.length;
          bValue = b.versions.length;
          break;
        default:
          return 0;
      }

      if (sortDirection === "asc") {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  }, [packages, searchTerm, sortField, sortDirection, securityFilter]);

  React.useEffect(() => {
    onFilter(filteredAndSortedPackages);
  }, [filteredAndSortedPackages, onFilter]);

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Search */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search packages..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Sort Field */}
        <select
          value={sortField}
          onChange={(e) => setSortField(e.target.value as typeof sortField)}
          className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="totalUsage">Sort by Usage</option>
          <option value="name">Sort by Name</option>
          <option value="versions">Sort by Versions</option>
        </select>

        {/* Sort Direction */}
        <select
          value={sortDirection}
          onChange={(e) =>
            setSortDirection(e.target.value as typeof sortDirection)
          }
          className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>

        {/* Security Filter */}
        <select
          value={securityFilter}
          onChange={(e) =>
            setSecurityFilter(e.target.value as typeof securityFilter)
          }
          className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">All Packages</option>
          <option value="secure">Secure Only</option>
          <option value="vulnerable">Vulnerable Only</option>
        </select>
      </div>

      {/* Results Count */}
      <div className="mt-4 text-sm text-gray-600">
        Showing {filteredAndSortedPackages.length} of {packages.length} packages
      </div>
    </div>
  );
}
