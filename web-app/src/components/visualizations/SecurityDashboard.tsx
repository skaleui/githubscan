"use client";

import React from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { PackageInfo } from "../../types";

interface SecurityDashboardProps {
  packages: PackageInfo[];
}

const SEVERITY_COLORS = {
  critical: "#dc2626",
  high: "#ea580c",
  medium: "#d97706",
  low: "#65a30d",
  none: "#16a34a",
};

export function SecurityDashboard({ packages }: SecurityDashboardProps) {
  // Calculate security statistics
  const securityStats = packages.reduce(
    (stats, pkg) => {
      if (pkg.securityAnalysis?.hasVulnerabilities) {
        stats.vulnerable++;
        stats.totalVulnerabilities += pkg.securityAnalysis.vulnerabilityCount;

        const severity = pkg.securityAnalysis.highestSeverity;
        stats.bySeverity[severity] = (stats.bySeverity[severity] || 0) + 1;
      } else {
        stats.secure++;
      }
      return stats;
    },
    {
      vulnerable: 0,
      secure: 0,
      totalVulnerabilities: 0,
      bySeverity: {} as Record<string, number>,
    }
  );

  const securityOverviewData = [
    {
      name: "Secure",
      value: securityStats.secure,
      color: SEVERITY_COLORS.none,
    },
    {
      name: "Vulnerable",
      value: securityStats.vulnerable,
      color: SEVERITY_COLORS.critical,
    },
  ];

  const severityData = Object.entries(securityStats.bySeverity).map(
    ([severity, count]) => ({
      severity: severity.charAt(0).toUpperCase() + severity.slice(1),
      count,
      color:
        SEVERITY_COLORS[severity as keyof typeof SEVERITY_COLORS] || "#gray",
    })
  );

  const topVulnerablePackages = packages
    .filter((pkg) => pkg.securityAnalysis?.hasVulnerabilities)
    .sort(
      (a, b) =>
        (b.securityAnalysis?.vulnerabilityCount || 0) -
        (a.securityAnalysis?.vulnerabilityCount || 0)
    )
    .slice(0, 10)
    .map((pkg) => ({
      name: pkg.name.length > 20 ? pkg.name.substring(0, 20) + "..." : pkg.name,
      fullName: pkg.name,
      vulnerabilities: pkg.securityAnalysis?.vulnerabilityCount || 0,
      severity: pkg.securityAnalysis?.highestSeverity || "none",
      usage: pkg.totalUsage,
    }));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border rounded shadow-lg">
          <p className="font-semibold">{data.fullName || label}</p>
          {data.vulnerabilities !== undefined && (
            <>
              <p className="text-red-600">
                Vulnerabilities: {data.vulnerabilities}
              </p>
              <p className="text-orange-600">Severity: {data.severity}</p>
              <p className="text-blue-600">Usage: {data.usage}</p>
            </>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Security Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-700">
            Total Packages
          </h3>
          <p className="text-3xl font-bold text-blue-600">{packages.length}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-700">
            Vulnerable Packages
          </h3>
          <p className="text-3xl font-bold text-red-600">
            {securityStats.vulnerable}
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-700">
            Total Vulnerabilities
          </h3>
          <p className="text-3xl font-bold text-orange-600">
            {securityStats.totalVulnerabilities}
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-700">
            Security Score
          </h3>
          <p className="text-3xl font-bold text-green-600">
            {packages.length > 0
              ? Math.round((securityStats.secure / packages.length) * 100)
              : 0}
            %
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Security Overview Pie Chart */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-semibold mb-4">Security Overview</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={securityOverviewData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }: any) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {securityOverviewData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Vulnerability Severity Distribution */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-semibold mb-4">Vulnerability Severity</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="severity" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Vulnerable Packages */}
      {topVulnerablePackages.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-semibold mb-4">
            Most Vulnerable Packages
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topVulnerablePackages}
                margin={{
                  top: 5,
                  right: 30,
                  left: 20,
                  bottom: 60,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="name"
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  interval={0}
                />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="vulnerabilities" fill="#dc2626" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
