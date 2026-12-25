import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { ASSET_IMAGES, type PropertyFilter } from '../data/liveOperationsData';
import { authFetch } from '../lib/firebase';

export const DbFbPosView: React.FC<{ selectedProperty: PropertyFilter }> = ({
  selectedProperty,
}) => {
  const [data, setData] = useState<{
    menu: Array<{ id: number; sku: string; name: string; category: string; price: string; allergens: string; isVeg: boolean }>;
    orders: Array<{ id: number; orderNumber: string; propertyCode: string; destination: string; orderType: string; status: string; totalAmount: string; chargeToRoom: boolean; itemsJson: string[] }>;
    banquets: Array<{ id: number; bookingNumber: string; propertyCode: string; hallName: string; eventName: string; clientName: string; eventDate: string; guestsCount: number; layout: string; totalAmount: string; status: string }>;
  } | null>(null);
  const [dest, setDest] = useState('Room 204');
  const [sku, setSku] = useState('FB-01');
  const [chargeToRoom, setChargeToRoom] = useState(true);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    const res = await authFetch(`/api/fb?propertyCode=${encodeURIComponent(selectedProperty)}`);
    if (res.ok) setData(await res.json());
  }, [selectedProperty]);

  useEffect(() => {
    load();
  }, [load]);

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    const res = await authFetch('/api/fb/orders', {
      method: 'POST',
      body: JSON.stringify({
        propertyCode: selectedProperty === 'ALL' ? 'NYC-BIZ' : selectedProperty,
        destination: dest,
        orderType: dest.toLowerCase().includes('room') ? 'ROOM_SERVICE' : 'DINE_IN',
        itemSkus: [sku],
        chargeToRoom,
      }),
    });
    if (res.ok) {
      setNotice(chargeToRoom ? 'Order sent to KDS and posted to guest folio.' : 'Order sent to KDS.');
      await load();
    }
  };

  const advanceOrder = async (id: number, current: string) => {
    const flow = ['PENDING', 'PREPARING', 'READY', 'SERVED'];
    const next = flow[(flow.indexOf(current) + 1) % flow.length];
    const res = await authFetch(`/api/fb/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) await load();
  };

  if (!data) return <div className="text-xs text-slate-500">Loading F&B POS & KDS...</div>;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="lg:col-span-5 relative min-h-[190px] bg-slate-200 dark:bg-slate-800">
          <img src={ASSET_IMAGES.signatureDining} alt="Signature dining room" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />
        </div>
        <form onSubmit={placeOrder} className="lg:col-span-7 p-6 space-y-3 flex flex-col justify-center">
          <div className="text-xs font-medium text-blue-700 dark:text-blue-400">F&B POS · Charge to Room</div>
          <h2 className="font-display text-xl font-semibold">Create Kitchen / Room Service Order</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <input value={dest} onChange={(e) => setDest(e.target.value)} placeholder="Room / Table" className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
            <select value={sku} onChange={(e) => setSku(e.target.value)} className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              {data.menu.map((m) => (
                <option key={m.sku} value={m.sku}>{m.name} (${Number(m.price).toFixed(0)})</option>
              ))}
            </select>
            <button type="submit" className="inline-flex items-center justify-center gap-1 h-9 px-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-medium">
              <Plus className="w-3.5 h-3.5" /> Send to KDS
            </button>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <input type="checkbox" checked={chargeToRoom} onChange={(e) => setChargeToRoom(e.target.checked)} />
            <span>Automatically post charge to open guest folio</span>
          </label>
          {notice && <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{notice}</div>}
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.orders.slice(0, 9).map((o) => (
          <div key={o.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex justify-between text-xs">
                <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">{o.orderNumber}</span>
                <span className="font-medium">{o.status}</span>
              </div>
              <div className="text-sm font-semibold mt-1">{o.destination} · {o.propertyCode}</div>
              <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                ${Number(o.totalAmount).toFixed(2)}{o.chargeToRoom ? ' · Charged to Room' : ''}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-2">
                {Array.isArray(o.itemsJson) ? o.itemsJson.join(', ') : ''}
              </div>
            </div>
            <button type="button" onClick={() => advanceOrder(o.id, o.status)} className="h-8 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-xs font-medium text-blue-800 dark:text-blue-300">
              Advance KDS Status
            </button>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-semibold">
          Event & Banquet Hall Bookings
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <th className="py-2.5 px-4">Ref</th>
              <th className="py-2.5 px-4">Event / Client</th>
              <th className="py-2.5 px-4">Hall & Layout</th>
              <th className="py-2.5 px-4">Date</th>
              <th className="py-2.5 px-4 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {data.banquets.map((b) => (
              <tr key={b.id}>
                <td className="py-2.5 px-4 font-mono text-blue-700 dark:text-blue-400">{b.bookingNumber}</td>
                <td className="py-2.5 px-4">{b.eventName} · {b.clientName}</td>
                <td className="py-2.5 px-4 text-slate-500">{b.hallName} · {b.layout} ({b.guestsCount} guests)</td>
                <td className="py-2.5 px-4 font-mono">{b.eventDate}</td>
                <td className="py-2.5 px-4 font-mono font-semibold text-right">${Number(b.totalAmount).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const DbInventoryView: React.FC<{ selectedProperty: PropertyFilter }> = ({
  selectedProperty,
}) => {
  const [data, setData] = useState<{
    items: Array<{ id: number; sku: string; propertyCode: string; name: string; category: string; warehouse: string; unit: string; quantity: string; reorderLevel: string; unitCost: string }>;
    vendors: Array<{ id: number; code: string; name: string; category: string; contactName: string; paymentTermsDays: number; rating: string }>;
    purchaseOrders: Array<{ id: number; poNumber: string; propertyCode: string; vendorName: string; status: string; totalAmount: string; expectedDate: string; grnMatched: boolean }>;
  } | null>(null);

  useEffect(() => {
    authFetch(`/api/inventory?propertyCode=${encodeURIComponent(selectedProperty)}`).then(async (r) => {
      if (r.ok) setData(await r.json());
    });
  }, [selectedProperty]);

  if (!data) return <div className="text-xs text-slate-500">Loading inventory & procurement...</div>;

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h2 className="font-display text-2xl font-semibold">Inventory, Warehouses & Procurement</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Multi-warehouse stock tracking, low-stock reorder alerts, vendors, and PO/GRN matching.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-semibold">
            Stock Levels (Low Stock First)
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2.5 px-4">Item</th>
                <th className="py-2.5 px-3">Warehouse</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {data.items.slice(0, 15).map((it) => {
                const low = Number(it.quantity) <= Number(it.reorderLevel);
                return (
                  <tr key={it.id}>
                    <td className="py-2.5 px-4 font-medium">{it.name}</td>
                    <td className="py-2.5 px-3 text-slate-500">{it.warehouse.replace(/_/g, ' ')}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right">{Number(it.quantity).toFixed(0)} {it.unit}</td>
                    <td className={`py-2.5 px-4 text-right font-medium ${low ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                      {low ? 'Reorder' : 'Nominal'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-semibold">
            Purchase Orders & GRNs
          </div>
          <table className="w-full text-left text-xs">
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {data.purchaseOrders.slice(0, 12).map((po) => (
                <tr key={po.id}>
                  <td className="py-2.5 px-4">
                    <div className="font-mono text-blue-700 dark:text-blue-400">{po.poNumber}</div>
                    <div className="text-slate-500">{po.vendorName}</div>
                  </td>
                  <td className="py-2.5 px-3 text-xs">{po.status}{po.grnMatched ? ' · GRN ✓' : ''}</td>
                  <td className="py-2.5 px-4 font-mono font-semibold text-right">${Number(po.totalAmount).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const DbBillingView: React.FC<{ selectedProperty: PropertyFilter }> = ({
  selectedProperty,
}) => {
  const [data, setData] = useState<{
    folios: Array<{ id: number; folioNumber: string; propertyCode: string; reservationNumber: string | null; guestName: string; status: string; totalCharges: string; totalTaxes: string; totalPayments: string; balanceDue: string }>;
    nightAudits: Array<{ id: number; propertyCode: string; businessDate: string; status: string; roomsCharged: number; roomRevenue: string; taxRevenue: string; fbRevenue: string; occupancyPct: string; adr: string; revpar: string; executedBy: string }>;
  } | null>(null);
  const [auditProp, setAuditProp] = useState<'NYC-BIZ' | 'MIA-BCH' | 'ASP-MTN'>('NYC-BIZ');
  const [auditNotice, setAuditNotice] = useState('');
  const [running, setRunning] = useState(false);

  const load = useCallback(async () => {
    const res = await authFetch(`/api/billing?propertyCode=${encodeURIComponent(selectedProperty)}`);
    if (res.ok) setData(await res.json());
  }, [selectedProperty]);

  useEffect(() => {
    load();
  }, [load]);

  const postPayment = async (folioId: number, amount: number) => {
    const res = await authFetch(`/api/billing/folios/${folioId}/payment`, {
      method: 'POST',
      body: JSON.stringify({ amount, method: 'CARD' }),
    });
    if (res.ok) await load();
  };

  const runNightAudit = async () => {
    setRunning(true);
    setAuditNotice('');
    try {
      const res = await authFetch('/api/billing/night-audit', {
        method: 'POST',
        body: JSON.stringify({ propertyCode: auditProp }),
      });
      const json = (await res.json()) as { nextBusinessDate?: string; error?: string };
      setAuditNotice(
        res.ok
          ? `Night Audit completed for ${auditProp}. Business date advanced to ${json.nextBusinessDate}.`
          : json.error || 'Night Audit failed.'
      );
      await load();
    } finally {
      setRunning(false);
    }
  };

  if (!data) return <div className="text-xs text-slate-500">Loading billing & Night Audit...</div>;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold">Billing, Folios & Night Audit Engine</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">Multi-tax guest ledgers, split payments, and automated Trial Balance reconciliation.</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={auditProp} onChange={(e) => setAuditProp(e.target.value as 'NYC-BIZ' | 'MIA-BCH' | 'ASP-MTN')} className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
            <option value="NYC-BIZ">NYC-BIZ</option>
            <option value="MIA-BCH">MIA-BCH</option>
            <option value="ASP-MTN">ASP-MTN</option>
          </select>
          <button type="button" onClick={runNightAudit} disabled={running} className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium disabled:opacity-60">
            {running ? 'Running Audit...' : 'Run Night Audit'}
          </button>
        </div>
      </div>

      {auditNotice && (
        <div className="px-4 py-3 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-xs font-medium text-blue-800 dark:text-blue-200">
          {auditNotice}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-semibold">
          Guest Folios
        </div>
        <table className="w-full text-left text-xs min-w-[780px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <th className="py-2.5 px-4">Folio</th>
              <th className="py-2.5 px-4">Guest</th>
              <th className="py-2.5 px-4 text-right">Charges + Tax</th>
              <th className="py-2.5 px-4 text-right">Paid</th>
              <th className="py-2.5 px-4 text-right">Balance Due</th>
              <th className="py-2.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {data.folios.slice(0, 15).map((f) => {
              const bal = Number(f.balanceDue);
              const gross = Number(f.totalCharges) + Number(f.totalTaxes);
              return (
                <tr key={f.id}>
                  <td className="py-2.5 px-4 font-mono text-blue-700 dark:text-blue-400">{f.folioNumber}</td>
                  <td className="py-2.5 px-4">{f.guestName} · {f.propertyCode}</td>
                  <td className="py-2.5 px-4 font-mono text-right">${gross.toFixed(2)}</td>
                  <td className="py-2.5 px-4 font-mono text-right">${Number(f.totalPayments).toFixed(2)}</td>
                  <td className="py-2.5 px-4 font-mono font-semibold text-right">${bal.toFixed(2)}</td>
                  <td className="py-2.5 px-4 text-right">
                    {bal > 0.01 ? (
                      <button type="button" onClick={() => postPayment(f.id, bal)} className="text-blue-700 dark:text-blue-400 font-medium hover:underline">
                        Settle Card
                      </button>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400">Settled</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-semibold">
          Night Audit History (Trial Balance & Manager Flash)
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <th className="py-2.5 px-4">Property</th>
              <th className="py-2.5 px-4">Date</th>
              <th className="py-2.5 px-4 text-right">Rooms</th>
              <th className="py-2.5 px-4 text-right">Room Rev</th>
              <th className="py-2.5 px-4 text-right">Tax</th>
              <th className="py-2.5 px-4 text-right">ADR / RevPAR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {data.nightAudits.map((na) => (
              <tr key={na.id}>
                <td className="py-2.5 px-4 font-mono">{na.propertyCode}</td>
                <td className="py-2.5 px-4 font-mono">{na.businessDate}</td>
                <td className="py-2.5 px-4 font-mono text-right">{na.roomsCharged} ({na.occupancyPct}%)</td>
                <td className="py-2.5 px-4 font-mono text-right">${Number(na.roomRevenue).toLocaleString()}</td>
                <td className="py-2.5 px-4 font-mono text-right">${Number(na.taxRevenue).toLocaleString()}</td>
                <td className="py-2.5 px-4 font-mono text-right">${Number(na.adr).toFixed(0)} / ${Number(na.revpar).toFixed(0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const DbHrView: React.FC<{ selectedProperty: PropertyFilter }> = ({ selectedProperty }) => {
  const [rows, setRows] = useState<Array<{ id: number; employeeCode: string; propertyCode: string; department: string; fullName: string; jobTitle: string; roleCode: string; shiftType: string; monthlySalary: string; overtimeHours: string; leaveStatus: string }>>([]);

  const load = useCallback(async () => {
    const res = await authFetch(`/api/hr?propertyCode=${encodeURIComponent(selectedProperty)}`);
    if (res.ok) {
      const json = (await res.json()) as { employees: typeof rows };
      setRows(json.employees);
    }
  }, [selectedProperty]);

  useEffect(() => {
    load();
  }, [load]);

  const changeShift = async (id: number, shiftType: string) => {
    const res = await authFetch(`/api/hr/employees/${id}/shift`, {
      method: 'PATCH',
      body: JSON.stringify({ shiftType }),
    });
    if (res.ok) await load();
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div>
        <h2 className="font-display text-2xl font-semibold">HR, Payroll & Shift Roster</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">200 staff across all departments and 11 RBAC roles with live shift scheduling.</p>
      </div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[820px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <th className="py-3 px-4">Employee</th>
              <th className="py-3 px-4">Department & Role</th>
              <th className="py-3 px-4">Shift</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Salary / OT</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {rows.slice(0, 35).map((e) => (
              <tr key={e.id}>
                <td className="py-2.5 px-4">
                  <div className="font-medium text-slate-900 dark:text-white">{e.fullName}</div>
                  <div className="font-mono text-[11px] text-slate-500">{e.employeeCode} · {e.propertyCode}</div>
                </td>
                <td className="py-2.5 px-4">{e.department} · {e.jobTitle}</td>
                <td className="py-2.5 px-4">
                  <select value={e.shiftType} onChange={(ev) => changeShift(e.id, ev.target.value)} className="h-7 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                    <option value="MORNING">MORNING</option>
                    <option value="AFTERNOON">AFTERNOON</option>
                    <option value="NIGHT">NIGHT</option>
                    <option value="SPLIT">SPLIT</option>
                  </select>
                </td>
                <td className="py-2.5 px-4">{e.leaveStatus}</td>
                <td className="py-2.5 px-4 font-mono tabular-nums text-right">
                  ${Number(e.monthlySalary).toLocaleString()} · {e.overtimeHours}h OT
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const DbAdminRbacView: React.FC = () => {
  const [users, setUsers] = useState<Array<{ id: number; email: string; fullName: string; role: string; isSuperAdmin: boolean }>>([]);
  const [logs, setLogs] = useState<Array<{ id: number; action: string; actorEmail: string; actorRole: string; detail: string; createdAt: string }>>([]);

  const load = useCallback(async () => {
    const [uRes, lRes] = await Promise.all([
      authFetch('/api/admin/users'),
      authFetch('/api/audit-logs'),
    ]);
    if (uRes.ok) {
      const json = (await uRes.json()) as { users: typeof users };
      setUsers(json.users);
    }
    if (lRes.ok) {
      const json = (await lRes.json()) as { logs: typeof logs };
      setLogs(json.logs);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateRole = async (id: number, role: string) => {
    const res = await authFetch(`/api/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    if (res.ok) await load();
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h2 className="font-display text-2xl font-semibold">Admin, RBAC Users & Audit Logs</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Persistent user role assignments and immutable security audit entries.</p>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-semibold">
          Registered User Accounts
        </div>
        <table className="w-full text-left text-xs">
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4 font-medium">{u.fullName}</td>
                <td className="py-3 px-4 font-mono text-slate-500">{u.email}</td>
                <td className="py-3 px-4 text-right">
                  <select value={u.role} onChange={(e) => updateRole(u.id, e.target.value)} className="h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                    {['SUPER_ADMIN', 'GENERAL_MANAGER', 'FRONT_DESK_AGENT', 'HOUSEKEEPING_SUPERVISOR', 'HOUSEKEEPER', 'FB_MANAGER', 'KITCHEN_STAFF', 'CONCIERGE', 'MAINTENANCE_ENGINEER', 'ACCOUNTANT', 'HR_MANAGER'].map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-semibold">
          Persistent PostgreSQL Audit Log
        </div>
        <table className="w-full text-left text-xs">
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {logs.slice(0, 25).map((l) => (
              <tr key={l.id}>
                <td className="py-2.5 px-4 font-mono text-blue-700 dark:text-blue-400 whitespace-nowrap">{l.action}</td>
                <td className="py-2.5 px-4">{l.detail}</td>
                <td className="py-2.5 px-4 font-mono text-slate-500 whitespace-nowrap">{l.actorEmail}</td>
                <td className="py-2.5 px-4 font-mono text-right text-slate-400 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
