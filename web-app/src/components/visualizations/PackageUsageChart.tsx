"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { PackageInfo } from "../../types";

interface PackageUsageChartProps {
  packages: PackageInfo[];
  chartType?: "bar" | "pie";
  maxItems?: number;
  onPackageClick?: (packageInfo: PackageInfo) => void;
}

const COLORS = [
  "#8884d8",
  "#82ca9d",
  "#ffc658",
  "#ff7300",
  "#00ff00",
  "#ff00ff",
  "#00ffff",
  "#ff0000",
  "#0000ff",
  "#ffff00",
];

export function PackageUsageChart({
  packages,
  chartType = "bar",
  maxItems = 20,
  onPackageClick,
}: PackageUsageChartProps) {
  const topPackages = packages.slice(0, maxItems);

  const data = topPackages.map((pkg, index) => ({
    name: pkg.name.length > 20 ? pkg.name.substring(0, 20) + "..." : pkg.name,
    fullName: pkg.name,
    usage: pkg.totalUsage,
    repositories: pkg.repositories.length,
    versions: pkg.versions.length,
    hasVulnerabilities: pkg.securityAnalysis?.hasVulnerabilities || false,
    vulnerabilityCount: pkg.securityAnalysis?.vulnerabilityCount || 0,
    packageInfo: pkg,
    index: index,
  }));

  const handleBarClick = (data: any) => {
    if (onPackageClick && data.packageInfo) {
      onPackageClick(data.packageInfo);
    }
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border rounded shadow-lg">
          <p className="font-semibold">{data.fullName}</p>
          <p className="text-blue-600">Usage: {data.usage}</p>
          <p className="text-green-600">Repositories: {data.repositories}</p>
          <p className="text-purple-600">Versions: {data.versions}</p>
          {data.hasVulnerabilities && (
            <p className="text-red-600">
              ⚠️ {data.vulnerabilityCount} vulnerabilities
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  const handlePieClick = (data: any) => {
    if (onPackageClick && data.packageInfo) {
      onPackageClick(data.packageInfo);
    }
  };

  if (chartType === "pie") {
    return (
      <div className="h-96">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }: any) =>
                `${name} ${(percent * 100).toFixed(0)}%`
              }
              outerRadius={120}
              fill="#8884d8"
              dataKey="usage"
              onClick={handlePieClick}
              cursor="pointer"
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={
                    entry.hasVulnerabilities
                      ? "#ff4444"
                      : COLORS[index % COLORS.length]
                  }
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="h-96">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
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
          <Bar
            dataKey="usage"
            fill="#8884d8"
            cursor="pointer"
            onClick={(data: any) => handleBarClick(data)}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
