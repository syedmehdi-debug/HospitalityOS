import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  NIGHT_AUDIT_STAGES,
  REDIS_NAMESPACES,
  SEED_PLAN_ROWS,
  WEBSOCKET_EVENTS,
} from '../data/architectureData';

interface InfraSeedViewProps {
  envExample: string;
}

export const InfraSeedView: React.FC<InfraSeedViewProps> = ({ envExample }) => {
  const [copiedEnv, setCopiedEnv] = useState(false);

  const totalSeedCount = SEED_PLAN_ROWS.reduce((sum, r) => sum + r.count, 0);

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(envExample);
      setCopiedEnv(true);
      setTimeout(() => setCopiedEnv(false), 1800);
    } catch {
      setCopiedEnv(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Night Audit State Machine */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Night Audit Engine
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Automated daily room charge posting, tax calculation, and Trial Balance reconciliation per property.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {NIGHT_AUDIT_STAGES.map((stage) => (
            <div
              key={stage.step}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2"
            >
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Stage {stage.step}
              </div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {stage.title}
              </h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {stage.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* WebSocket Contracts */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Real-Time WebSocket Events
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Socket.IO namespaces backed by the Redis Pub/Sub adapter for horizontal scaling.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-2.5 px-4">Namespace</th>
                  <th className="py-2.5 px-4">Event</th>
                  <th className="py-2.5 px-4">Producer → Consumers</th>
                  <th className="py-2.5 px-4">Payload Contract</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                {WEBSOCKET_EVENTS.map((ev) => (
                  <tr key={`${ev.namespace}-${ev.event}`}>
                    <td className="py-2.5 px-4 font-mono text-blue-700 dark:text-blue-400 whitespace-nowrap">
                      {ev.namespace}
                    </td>
                    <td className="py-2.5 px-4 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {ev.event}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {ev.producer} → {ev.consumers}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-500 dark:text-slate-400">
                      {ev.payload}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Redis & Seed Plan */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-3">
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Redis Keys & BullMQ Queues
          </h2>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-2.5 px-4">Namespace</th>
                  <th className="py-2.5 px-4">Purpose</th>
                  <th className="py-2.5 px-4 text-right">TTL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                {REDIS_NAMESPACES.map((r) => (
                  <tr key={r.prefix}>
                    <td className="py-2.5 px-4 font-mono text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {r.prefix}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">{r.purpose}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {r.ttl}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              10,000+ Record Seed Plan
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {totalSeedCount.toLocaleString()}+ rows
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-2.5 px-4">Entity</th>
                  <th className="py-2.5 px-4">Scope</th>
                  <th className="py-2.5 px-4 text-right">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                {SEED_PLAN_ROWS.map((row) => (
                  <tr key={row.entity}>
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {row.entity}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">{row.detail}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {row.count.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Environment Template */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Environment Template (.env.example)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Set real values in your Secrets manager or production .env — never commit secrets.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyEnv}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            {copiedEnv ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedEnv ? 'Copied' : 'Copy .env.example'}</span>
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto p-5">
          <pre className="font-mono text-xs leading-6 text-slate-800 dark:text-slate-200">
            {envExample}
          </pre>
        </div>
      </section>
    </div>
  );
};
