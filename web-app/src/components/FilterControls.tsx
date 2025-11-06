import React from "react";
import { Search, Download } from "lucide-react";

interface FilterControlsProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  filterType: string;
  setFilterType: (type: string) => void;
  selectedLanguages: string[];
  setSelectedLanguages: (languages: string[]) => void;
  availableLanguages: string[];
  onExport: () => void;
}

export function FilterControls({
  searchTerm,
  setSearchTerm,
  filterType,
  setFilterType,
  selectedLanguages,
  setSelectedLanguages,
  availableLanguages,
  onExport,
}: FilterControlsProps) {
  const toggleLanguage = (language: string) => {
    setSelectedLanguages(
      selectedLanguages.includes(language)
        ? selectedLanguages.filter((l) => l !== language)
        : [...selectedLanguages, language]
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-3 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search packages..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 w-full border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Type Filter */}
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">All Types</option>
          <option value="dependency">Dependencies</option>
          <option value="devDependency">Dev Dependencies</option>
        </select>

        {/* Language Filter */}
        <div className="relative">
          <select
            multiple
            value={selectedLanguages}
            onChange={(e) => {
              const values = Array.from(
                e.target.selectedOptions,
                (option) => option.value
              );
              setSelectedLanguages(values);
            }}
            className="px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent h-10"
          >
            {availableLanguages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">
            {selectedLanguages.length > 0
              ? `${selectedLanguages.length} languages selected`
              : "All languages"}
          </p>
        </div>

        {/* Export Button */}
        <button
          onClick={onExport}
          className="flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
        >
          <Download className="mr-2" size={16} />
          Export CSV
        </button>
      </div>

      {/* Selected Languages */}
      {selectedLanguages.length > 0 && (
        <div className="mt-4">
          <p className="text-sm text-gray-600 mb-2">Selected Languages:</p>
          <div className="flex flex-wrap gap-2">
            {selectedLanguages.map((lang) => (
              <span
                key={lang}
                onClick={() => toggleLanguage(lang)}
                className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm cursor-pointer hover:bg-blue-200"
              >
                {lang} ×
              </span>
            ))}
            <button
              onClick={() => setSelectedLanguages([])}
              className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm hover:bg-gray-200"
            >
              Clear All
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
