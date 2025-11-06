import React from "react";

interface EnhancedStatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  highlight?: "success" | "danger" | "warning" | "info";
}

export function EnhancedStatsCard({
  title,
  value,
  subtitle,
  highlight,
}: EnhancedStatsCardProps) {
  const getHighlightClass = () => {
    switch (highlight) {
      case "success":
        return "border-green-200 bg-green-50";
      case "danger":
        return "border-red-200 bg-red-50";
      case "warning":
        return "border-yellow-200 bg-yellow-50";
      case "info":
        return "border-blue-200 bg-blue-50";
      default:
        return "border-gray-200 bg-white";
    }
  };

  const getValueClass = () => {
    switch (highlight) {
      case "success":
        return "text-green-600";
      case "danger":
        return "text-red-600";
      case "warning":
        return "text-yellow-600";
      case "info":
        return "text-blue-600";
      default:
        return "text-gray-900";
    }
  };

  return (
    <div className={`rounded-lg shadow border p-6 ${getHighlightClass()}`}>
      <div>
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <p className={`text-2xl font-bold ${getValueClass()}`}>{value}</p>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
    </div>
  );
}
