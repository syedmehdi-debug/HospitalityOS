import React, { useCallback, useEffect, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import type { PropertyFilter } from '../data/liveOperationsData';
import { authFetch } from '../lib/firebase';

export const DbGuestsView: React.FC = () => {
  const [guests, setGuests] = useState<Array<{
    id: number;
    guestCode: string;
    firstName: string;
    lastName: string;
    email: string;
    nationality: string;
    loyaltyTier: string;
    loyaltyPoints: number;
    totalStays: number;
    lifetimeValue: string;
    preferences: string;
    allergies: string;
  }>>([]);
  const [templates, setTemplates] = useState<Array<{ id: number; name: string; channel: string; triggerEvent: string; subject: string }>>([]);
  const [tier, setTier] = useState('ALL');
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    const res = await authFetch(`/api/guests?tier=${encodeURIComponent(tier)}&q=${encodeURIComponent(q)}`);
    if (res.ok) {
      const json = (await res.json()) as { guests: typeof guests; templates: typeof templates };
      setGuests(json.guests);
      setTemplates(json.templates);
    }
  }, [tier, q]);

  useEffect(() => {
    load();
  }, [load]);

  const awardBonus = async (id: number, delta: number) => {
    const res = await authFetch(`/api/guests/${id}/loyalty`, {
      method: 'POST',
      body: JSON.stringify({ pointsDelta: delta, description: delta > 0 ? 'VIP bonus points' : 'Points redemption' }),
    });
    if (res.ok) await load();
  };

  const handleExport = async () => {
    const res = await authFetch('/api/admin/export/guests');
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hospitality-os-guests.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">360° Guest CRM & Loyalty</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">Live profiles with loyalty ledger, preferences, and allergies.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            {['ALL', 'PLATINUM', 'GOLD', 'SILVER', 'MEMBER'].map((t) => (
              <button key={t} type="button" onClick={() => setTier(t)} className={`px-2.5 py-1 text-xs font-medium rounded-md ${tier === t ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}>
                {t === 'ALL' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search guest..." className="h-9 px-3 w-44 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs" />
          <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
              <th className="py-3 px-4">Guest</th>
              <th className="py-3 px-4">Tier & Points</th>
              <th className="py-3 px-4">Preferences / Allergy</th>
              <th className="py-3 px-4 text-right">LTV</th>
              <th className="py-3 px-4 text-right">Loyalty Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
            {guests.map((g) => (
              <tr key={g.id}>
                <td className="py-2.5 px-4">
                  <div className="font-medium text-slate-900 dark:text-white">{g.firstName} {g.lastName}</div>
                  <div className="text-slate-500">{g.email} · {g.nationality}</div>
                </td>
                <td className="py-2.5 px-4 whitespace-nowrap">
                  <span className="font-medium text-blue-700 dark:text-blue-400">{g.loyaltyTier}</span>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span className="font-mono tabular-nums">{g.loyaltyPoints.toLocaleString()} pts</span>
                </td>
                <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                  {g.preferences} · Allergy: {g.allergies}
                </td>
                <td className="py-2.5 px-4 font-mono font-semibold tabular-nums text-right">
                  ${Number(g.lifetimeValue).toLocaleString()}
                </td>
                <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2">
                  <button type="button" onClick={() => awardBonus(g.id, 1000)} className="text-blue-700 dark:text-blue-400 font-medium hover:underline">+1,000 pts</button>
                  <button type="button" onClick={() => awardBonus(g.id, -500)} className="text-slate-500 hover:underline">-500</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {templates.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-base font-semibold">Automated Communication Templates</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {templates.map((t) => (
              <div key={t.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
                <div className="text-xs font-medium text-blue-700 dark:text-blue-400">{t.channel} · {t.triggerEvent}</div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">{t.name}</div>
                <div className="text-xs text-slate-500">{t.subject}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const DbRatesView: React.FC = () => {
  const [data, setData] = useState<{
    ratePlans: Array<{ id: number; propertyCode: string; code: string; name: string; mealPlan: string; adjustmentPct: string; isRefundable: boolean }>;
    pricingRules: Array<{ id: number; propertyCode: string; name: string; ruleType: string; adjustmentPct: string; conditionSummary: string; isActive: boolean }>;
    promoCodes: Array<{ id: number; code: string; description: string; discountType: string; discountValue: string; usedCount: number; maxUses: number; validTo: string }>;
    syncLogs: Array<{ id: number; propertyCode: string; channel: string; direction: string; status: string; summary: string; createdAt: string }>;
  } | null>(null);

  const load = useCallback(async () => {
    const res = await authFetch('/api/rates');
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRule = async (id: number) => {
    const res = await authFetch(`/api/rates/rules/${id}/toggle`, { method: 'PATCH' });
    if (res.ok) await load();
  };

  if (!data) return <div className="text-xs text-slate-500">Loading revenue rules...</div>;

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h2 className="font-display text-2xl font-semibold">Rates, Yield Rules & Channel Manager</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Dynamic pricing rules, promo codes, and two-way OTA sync logs.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold">Dynamic Pricing Rules</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.pricingRules.map((rule) => (
              <div key={rule.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-medium text-slate-900 dark:text-white">{rule.name} ({Number(rule.adjustmentPct) > 0 ? '+' : ''}{rule.adjustmentPct}%)</div>
                  <div className="text-slate-500">{rule.propertyCode} · {rule.conditionSummary}</div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleRule(rule.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium border ${rule.isActive ? 'bg-blue-700 text-white border-blue-700' : 'border-slate-200 dark:border-slate-700 text-slate-500'}`}
                >
                  {rule.isActive ? 'Active' : 'Paused'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold">Promo Codes</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.promoCodes.map((p) => (
              <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-mono font-semibold text-blue-700 dark:text-blue-400">{p.code}</div>
                  <div className="text-slate-500">{p.description}</div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="font-medium">{p.discountType === 'PERCENT' ? `${p.discountValue}%` : `$${p.discountValue}`}</div>
                  <div className="text-slate-500">{p.usedCount}/{p.maxUses} used</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-semibold">
          Two-Way OTA Channel Sync Logs (POST /api/webhooks/ota/:channel)
        </div>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <th className="py-2.5 px-4">Channel</th>
              <th className="py-2.5 px-4">Property</th>
              <th className="py-2.5 px-4">Direction</th>
              <th className="py-2.5 px-4">Summary</th>
              <th className="py-2.5 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {data.syncLogs.map((l) => (
              <tr key={l.id}>
                <td className="py-2.5 px-4 font-mono font-medium text-blue-700 dark:text-blue-400">{l.channel}</td>
                <td className="py-2.5 px-4">{l.propertyCode}</td>
                <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">{l.direction}</td>
                <td className="py-2.5 px-4">{l.summary}</td>
                <td className="py-2.5 px-4 font-medium text-emerald-700 dark:text-emerald-400">{l.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const DbHousekeepingView: React.FC<{ selectedProperty: PropertyFilter }> = ({
  selectedProperty,
}) => {
  const [data, setData] = useState<{
    tasks: Array<{ id: number; taskCode: string; propertyCode: string; roomNumber: string; taskType: string; priority: string; status: string; assignedTo: string }>;
    workOrders: Array<{ id: number; ticketNumber: string; propertyCode: string; roomNumber: string | null; title: string; priority: string; status: string; assignedTo: string; estimatedCost: string }>;
    lostFound: Array<{ id: number; propertyCode: string; itemTitle: string; locationFound: string; storageBin: string; status: string }>;
    assets: Array<{ id: number; assetTag: string; propertyCode: string; name: string; category: string; status: string; nextServiceDue: string }>;
  } | null>(null);
  const [title, setTitle] = useState('');
  const [roomNumber, setRoomNumber] = useState('');

  const load = useCallback(async () => {
    const res = await authFetch(`/api/housekeeping?propertyCode=${encodeURIComponent(selectedProperty)}`);
    if (res.ok) setData(await res.json());
  }, [selectedProperty]);

  useEffect(() => {
    load();
  }, [load]);

  const advanceTask = async (id: number, current: string) => {
    const flow = ['PENDING', 'IN_PROGRESS', 'INSPECTED', 'COMPLETED'];
    const next = flow[(flow.indexOf(current) + 1) % flow.length];
    const res = await authFetch(`/api/housekeeping/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) await load();
  };

  const addWorkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await authFetch('/api/maintenance/work-orders', {
      method: 'POST',
      body: JSON.stringify({
        propertyCode: selectedProperty === 'ALL' ? 'NYC-BIZ' : selectedProperty,
        roomNumber: roomNumber.trim() || undefined,
        title: title.trim(),
        priority: 'HIGH',
      }),
    });
    if (res.ok) {
      setTitle('');
      setRoomNumber('');
      await load();
    }
  };

  if (!data) return <div className="text-xs text-slate-500">Loading housekeeping & maintenance...</div>;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold">Housekeeping, Lost & Found & Maintenance</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">Priority cleaning board, work order tickets, and asset schedules.</p>
        </div>
        <form onSubmit={addWorkOrder} className="flex flex-wrap items-center gap-2">
          <input value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} placeholder="Room #" className="h-9 px-3 w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New work order title..." className="h-9 px-3 w-52 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
          <button type="submit" className="inline-flex items-center gap-1 h-9 px-3.5 rounded-lg bg-blue-700 text-white text-xs font-medium">
            <Plus className="w-3.5 h-3.5" /> Log Ticket
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-semibold">
            Housekeeping Queue
          </div>
          <table className="w-full text-left text-xs">
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {data.tasks.slice(0, 12).map((t) => (
                <tr key={t.id}>
                  <td className="py-2.5 px-4 font-mono font-semibold">{t.propertyCode} #{t.roomNumber}</td>
                  <td className="py-2.5 px-3">{t.taskType.replace(/_/g, ' ')}</td>
                  <td className="py-2.5 px-3 text-slate-500">{t.priority}</td>
                  <td className="py-2.5 px-4 text-right">
                    <button type="button" onClick={() => advanceTask(t.id, t.status)} className="text-blue-700 dark:text-blue-400 font-medium hover:underline">
                      {t.status} →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-semibold">
            Maintenance Work Orders
          </div>
          <table className="w-full text-left text-xs">
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {data.workOrders.slice(0, 12).map((w) => (
                <tr key={w.id}>
                  <td className="py-2.5 px-4 font-mono text-blue-700 dark:text-blue-400">{w.ticketNumber}</td>
                  <td className="py-2.5 px-3">{w.title}</td>
                  <td className="py-2.5 px-3 font-medium">{w.status}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right">${Number(w.estimatedCost).toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <h3 className="font-display text-sm font-semibold">Lost & Found Registry</h3>
          {data.lostFound.map((lf) => (
            <div key={lf.id} className="text-xs flex justify-between py-2 border-b border-slate-100 dark:border-slate-800/70 last:border-0">
              <span>{lf.itemTitle} · {lf.locationFound} ({lf.storageBin})</span>
              <span className="font-medium text-blue-700 dark:text-blue-400">{lf.status}</span>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <h3 className="font-display text-sm font-semibold">Preventive Maintenance Assets</h3>
          {data.assets.slice(0, 6).map((a) => (
            <div key={a.id} className="text-xs flex justify-between py-2 border-b border-slate-100 dark:border-slate-800/70 last:border-0">
              <span>{a.assetTag} · {a.name}</span>
              <span className="font-mono text-slate-500">Due {a.nextServiceDue}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
