"use client";

import React, { useMemo, useState } from "react";
import { PackageInfo, RepositoryData } from "../../types";

interface DependencyGraphProps {
  packages: PackageInfo[];
  repositories: RepositoryData[];
  maxNodes?: number;
}

interface Node {
  id: string;
  name: string;
  type: "package" | "repository";
  usage: number;
  hasVulnerabilities?: boolean;
  x: number;
  y: number;
}

interface Edge {
  source: string;
  target: string;
  type: "dependency" | "devDependency";
}

export function DependencyGraph({
  packages,
  repositories,
  maxNodes = 50,
}: DependencyGraphProps) {
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [viewMode, setViewMode] = useState<"package-centric" | "repo-centric">(
    "package-centric"
  );

  const { nodes, edges } = useMemo(() => {
    const topPackages = packages.slice(0, Math.floor(maxNodes * 0.7));
    const topRepos = repositories
      .sort(
        (a, b) =>
          Object.keys(b.dependencies).length +
          Object.keys(b.devDependencies).length -
          (Object.keys(a.dependencies).length +
            Object.keys(a.devDependencies).length)
      )
      .slice(0, Math.floor(maxNodes * 0.3));

    const nodes: Node[] = [];
    const edges: Edge[] = [];

    // Create package nodes
    topPackages.forEach((pkg, index) => {
      const angle = (index / topPackages.length) * 2 * Math.PI;
      const radius = 200;
      nodes.push({
        id: `pkg-${pkg.name}`,
        name: pkg.name,
        type: "package",
        usage: pkg.totalUsage,
        hasVulnerabilities: pkg.securityAnalysis?.hasVulnerabilities,
        x: 400 + Math.cos(angle) * radius,
        y: 300 + Math.sin(angle) * radius,
      });
    });

    // Create repository nodes
    topRepos.forEach((repo, index) => {
      const angle = (index / topRepos.length) * 2 * Math.PI;
      const radius = 100;
      nodes.push({
        id: `repo-${repo.name}`,
        name: repo.name,
        type: "repository",
        usage:
          Object.keys(repo.dependencies).length +
          Object.keys(repo.devDependencies).length,
        x: 400 + Math.cos(angle) * radius,
        y: 300 + Math.sin(angle) * radius,
      });

      // Create edges for dependencies
      Object.keys(repo.dependencies).forEach((depName) => {
        const packageNode = nodes.find((n) => n.id === `pkg-${depName}`);
        if (packageNode) {
          edges.push({
            source: `repo-${repo.name}`,
            target: `pkg-${depName}`,
            type: "dependency",
          });
        }
      });

      // Create edges for devDependencies
      Object.keys(repo.devDependencies).forEach((depName) => {
        const packageNode = nodes.find((n) => n.id === `pkg-${depName}`);
        if (packageNode) {
          edges.push({
            source: `repo-${repo.name}`,
            target: `pkg-${depName}`,
            type: "devDependency",
          });
        }
      });
    });

    return { nodes, edges };
  }, [packages, repositories, maxNodes]);

  const getNodeColor = (node: Node) => {
    if (node.type === "repository") return "#3b82f6";
    if (node.hasVulnerabilities) return "#dc2626";
    return "#10b981";
  };

  const getNodeSize = (node: Node) => {
    const baseSize = 8;
    const maxSize = 20;
    const normalizedUsage = Math.min(node.usage / 10, 1);
    return baseSize + (maxSize - baseSize) * normalizedUsage;
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-semibold">Dependency Graph</h3>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode("package-centric")}
            className={`px-3 py-1 rounded text-sm ${
              viewMode === "package-centric"
                ? "bg-blue-500 text-white"
                : "bg-gray-200 text-gray-700"
            }`}
          >
            Package View
          </button>
          <button
            onClick={() => setViewMode("repo-centric")}
            className={`px-3 py-1 rounded text-sm ${
              viewMode === "repo-centric"
                ? "bg-blue-500 text-white"
                : "bg-gray-200 text-gray-700"
            }`}
          >
            Repository View
          </button>
        </div>
      </div>

      <div className="relative">
        <svg width="800" height="600" className="border rounded">
          {/* Render edges */}
          {edges.map((edge, index) => {
            const sourceNode = nodes.find((n) => n.id === edge.source);
            const targetNode = nodes.find((n) => n.id === edge.target);

            if (!sourceNode || !targetNode) return null;

            return (
              <line
                key={index}
                x1={sourceNode.x}
                y1={sourceNode.y}
                x2={targetNode.x}
                y2={targetNode.y}
                stroke={edge.type === "dependency" ? "#6366f1" : "#8b5cf6"}
                strokeWidth="1"
                strokeOpacity="0.6"
                strokeDasharray={edge.type === "devDependency" ? "5,5" : "0"}
              />
            );
          })}

          {/* Render nodes */}
          {nodes.map((node) => (
            <g key={node.id}>
              <circle
                cx={node.x}
                cy={node.y}
                r={getNodeSize(node)}
                fill={getNodeColor(node)}
                stroke="#fff"
                strokeWidth="2"
                className="cursor-pointer hover:opacity-80"
                onClick={() => setSelectedNode(node)}
              />
              {getNodeSize(node) > 12 && (
                <text
                  x={node.x}
                  y={node.y + getNodeSize(node) + 15}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#374151"
                  className="pointer-events-none"
                >
                  {node.name.length > 12
                    ? node.name.substring(0, 12) + "..."
                    : node.name}
                </text>
              )}
            </g>
          ))}
        </svg>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
            <span>Repository</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded-full"></div>
            <span>Safe Package</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-600 rounded-full"></div>
            <span>Vulnerable Package</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-0.5 bg-indigo-500"></div>
            <span>Dependency</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-0.5 bg-purple-500 border-dashed border-t-2 border-purple-500"></div>
            <span>Dev Dependency</span>
          </div>
        </div>
      </div>

      {/* Node details panel */}
      {selectedNode && (
        <div className="mt-4 p-4 bg-gray-50 rounded border">
          <h4 className="font-semibold text-lg">{selectedNode.name}</h4>
          <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium">Type:</span> {selectedNode.type}
            </div>
            <div>
              <span className="font-medium">Usage:</span> {selectedNode.usage}
            </div>
            {selectedNode.hasVulnerabilities !== undefined && (
              <div>
                <span className="font-medium">Security:</span>{" "}
                <span
                  className={
                    selectedNode.hasVulnerabilities
                      ? "text-red-600"
                      : "text-green-600"
                  }
                >
                  {selectedNode.hasVulnerabilities
                    ? "Has vulnerabilities"
                    : "Secure"}
                </span>
              </div>
            )}
          </div>
          <button
            onClick={() => setSelectedNode(null)}
            className="mt-2 px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
