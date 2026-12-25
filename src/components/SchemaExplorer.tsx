import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Search } from 'lucide-react';
import type { BlueprintSummary, ParsedModel } from '../types/blueprint';

interface SchemaExplorerProps {
  summary: BlueprintSummary;
  rawSchema: string;
}

type SchemaMode = 'models' | 'enums' | 'raw';

export const SchemaExplorer: React.FC<SchemaExplorerProps> = ({ summary, rawSchema }) => {
  const [mode, setMode] = useState<SchemaMode>('models');
  const [selectedModule, setSelectedModule] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selectedModelName, setSelectedModelName] = useState<string>(
    summary.models[0]?.name || ''
  );
  const [copied, setCopied] = useState(false);

  const filteredModels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return summary.models.filter((model) => {
      if (selectedModule !== 'ALL' && model.module !== selectedModule) return false;
      if (!q) return true;
      return (
        model.name.toLowerCase().includes(q) ||
        model.module.toLowerCase().includes(q) ||
        model.fields.some((f) => f.name.toLowerCase().includes(q) || f.type.toLowerCase().includes(q))
      );
    });
  }, [summary.models, selectedModule, search]);

  const filteredEnums = useMemo(() => {
    const q = search.trim().toLowerCase();
    return summary.enums.filter((en) => {
      if (selectedModule !== 'ALL' && en.module !== selectedModule) return false;
      if (!q) return true;
      return (
        en.name.toLowerCase().includes(q) ||
        en.values.some((v) => v.toLowerCase().includes(q))
      );
    });
  }, [summary.enums, selectedModule, search]);

  const activeModel: ParsedModel | undefined = useMemo(() => {
    return (
      filteredModels.find((m) => m.name === selectedModelName) || filteredModels[0]
    );
  }, [filteredModels, selectedModelName]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawSchema);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([rawSchema], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'schema.prisma';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Database Schema (PostgreSQL · Prisma ORM)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            <span className="font-mono text-xs">/prisma/schema.prisma</span>
            <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
            <span>{summary.stats.modelCount} models</span>
            <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
            <span>{summary.stats.enumCount} enums</span>
            <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
            <span>{summary.stats.indexCount} composite indexes</span>
            <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
            <span>{summary.stats.encryptedFieldCount} AES-256 fields</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            {(
              [
                { id: 'models', label: 'Models' },
                { id: 'enums', label: 'Enums' },
                { id: 'raw', label: 'Raw .prisma' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  mode === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .prisma</span>
          </button>
        </div>
      </div>

      {mode !== 'raw' && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedModule('ALL')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                selectedModule === 'ALL'
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              All Modules
            </button>
            {summary.modules.map((mod) => (
              <button
                key={mod.name}
                type="button"
                onClick={() => setSelectedModule(mod.name)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  selectedModule === mod.name
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {mod.name}
              </button>
            ))}
          </div>

          <div className="relative shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={mode === 'models' ? 'Search models or fields...' : 'Search enums or values...'}
              className="h-9 pl-8 pr-3 w-full md:w-64 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>
      )}

      {mode === 'models' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Model List */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[640px] overflow-y-auto">
            {filteredModels.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No models matched your search.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSelectedModule('ALL');
                  }}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              filteredModels.map((model) => {
                const isActive = activeModel?.name === model.name;
                return (
                  <button
                    key={model.name}
                    type="button"
                    onClick={() => setSelectedModelName(model.name)}
                    className={`w-full text-left px-4 py-3 transition-colors flex items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-slate-100 dark:bg-slate-800/90'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {model.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {model.module}
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {model.fields.length} cols
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Model Detail Table */}
          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {!activeModel ? (
              <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
                Select a model to inspect its columns, relations, and indexes.
              </div>
            ) : (
              <div>
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="font-mono text-base font-semibold text-slate-900 dark:text-slate-100">
                      {activeModel.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      <span>{activeModel.module}</span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span>Line {activeModel.lineStart}</span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span>{activeModel.relationCount} relations</span>
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                        <th className="py-2.5 px-5">Field</th>
                        <th className="py-2.5 px-4">Type</th>
                        <th className="py-2.5 px-4">Constraints & Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                      {activeModel.fields.map((field) => {
                        const notes: string[] = [];
                        if (field.isId) notes.push('Primary Key');
                        if (field.isUnique) notes.push('Unique');
                        if (field.isEncrypted) notes.push('AES-256-GCM');
                        if (field.isRelation) notes.push('Relation');
                        if (field.defaultValue) notes.push(`Default: ${field.defaultValue}`);

                        return (
                          <tr
                            key={field.name}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="py-2.5 px-5 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              {field.name}
                            </td>
                            <td className="py-2.5 px-4 font-mono text-blue-700 dark:text-blue-400 whitespace-nowrap">
                              {field.type}
                            </td>
                            <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                              {notes.length > 0 ? (
                                <span>{notes.join(' · ')}</span>
                              ) : (
                                <span className="text-slate-400 dark:text-slate-500">
                                  {field.isOptional ? 'Nullable' : 'Required'}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {(activeModel.indexes.length > 0 || activeModel.uniques.length > 0) && (
                  <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 space-y-2">
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Indexes & Composite Keys
                    </div>
                    <div className="space-y-1 font-mono text-xs text-slate-600 dark:text-slate-400">
                      {activeModel.uniques.map((u) => (
                        <div key={u}>{u}</div>
                      ))}
                      {activeModel.indexes.map((idx) => (
                        <div key={idx}>{idx}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {mode === 'enums' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredEnums.length === 0 ? (
            <div className="col-span-full py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No enums matched your filter.
            </div>
          ) : (
            filteredEnums.map((en) => (
              <div
                key={en.name}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <div>
                  <h3 className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {en.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {en.module} · {en.values.length} values
                  </p>
                </div>
                <div className="font-mono text-xs leading-6 text-slate-700 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-3">
                  {en.values.join(', ')}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {mode === 'raw' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-auto max-h-[680px] p-5">
            <pre className="font-mono text-xs leading-6 text-slate-800 dark:text-slate-200">
              {rawSchema}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
