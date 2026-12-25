import React, { useMemo, useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';

interface FolderTreeExplorerProps {
  markdown: string;
}

export const FolderTreeExplorer: React.FC<FolderTreeExplorerProps> = ({ markdown }) => {
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const treeText = useMemo(() => {
    const match = markdown.match(/```text\s*([\s\S]*?)```/);
    return match ? match[1].trim() : markdown.trim();
  }, [markdown]);

  const lines = useMemo(() => treeText.split(/\r?\n/), [treeText]);

  const filteredLines = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return lines;
    return lines.filter((line) => line.toLowerCase().includes(q));
  }, [lines, query]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(treeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Monorepo Folder Structure
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Source file: <span className="font-mono text-xs">/docs/FOLDER_STRUCTURE.md</span>
            <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
            <span className="tabular-nums">{lines.length} entries</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter path or comment..."
              className="h-9 pl-8 pr-3 w-56 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Tree'}</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto p-5">
          {filteredLines.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No paths matched &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Clear filter
              </button>
            </div>
          ) : (
            <pre className="font-mono text-xs leading-6 text-slate-800 dark:text-slate-200">
              {filteredLines.map((line, idx) => {
                const commentIdx = line.indexOf('#');
                if (commentIdx === -1) {
                  return (
                    <div key={`${idx}-${line}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded">
                      {line}
                    </div>
                  );
                }
                const pathPart = line.slice(0, commentIdx);
                const commentPart = line.slice(commentIdx);
                return (
                  <div
                    key={`${idx}-${line}`}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded whitespace-pre"
                  >
                    <span>{pathPart}</span>
                    <span className="text-slate-500 dark:text-slate-400">{commentPart}</span>
                  </div>
                );
              })}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
};
