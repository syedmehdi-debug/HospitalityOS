import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Plus, Search, X } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ASSET_IMAGES, REVENUE_TREND, type PropertyFilter } from '../data/liveOperationsData';
import { authFetch } from '../lib/firebase';

interface DashboardPayload {
  properties: Array<{
    code: string;
    name: string;
    city: string;
    type: string;
    imageUrl: string | null;
    totalRoomsActual: number;
    occupiedRooms: number;
    occupancyPct: number;
    adr: number;
    revpar: number;
    dailyRevenue: number;
    businessDate: string;
  }>;
  kpis: {
    totalRooms: number;
    occupiedCount: number;
    dirtyCount: number;
    oooCount: number;
    occupancyPct: number;
    adr: number;
    revpar: number;
    trevpar: number;
    activeRes: number;
    confirmedRes: number;
    totalResCount: number;
    totalResRevenue: number;
    fbRevenue: number;
    fbSharePct: number;
    cancellationRatePct: number;
    hkPending: number;
    woOpen: number;
    guestsTotal: number;
    employeesTotal: number;
  };
  dbTotals: {
    properties: number;
    rooms: number;
    guests: number;
    employees: number;
    reservations: number;
    folios: number;
    housekeepingTasks: number;
    workOrders: number;
    posOrders: number;
    inventoryItems: number;
    grandTotal: number;
  };
  latestAudits: Array<{
    id: number;
    propertyCode: string;
    businessDate: string;
    roomsCharged: number;
    roomRevenue: string;
    occupancyPct: string;
    adr: string;
    revpar: string;
  }>;
}

export const DbDashboardView: React.FC<{
  selectedProperty: PropertyFilter;
  onSelectProperty: (code: PropertyFilter) => void;
  onNavigate: (tab: string) => void;
}> = ({ selectedProperty, onSelectProperty, onNavigate }) => {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch(`/api/dashboard?propertyCode=${encodeURIComponent(selectedProperty)}`);
      if (res.ok) {
        const json = (await res.json()) as DashboardPayload;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedProperty]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSeed = async () => {
    setSeeding(true);
    setNotice('');
    try {
      const res = await authFetch('/api/admin/seed', { method: 'POST' });
      const json = (await res.json()) as { message?: string; error?: string };
      setNotice(json.message || json.error || 'Done.');
      await load();
    } catch {
      setNotice('Could not run database seed. Please retry.');
    } finally {
      setSeeding(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 rounded bg-blue-100/70 dark:bg-slate-800 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-60 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-6 text-sm text-red-700 dark:text-red-300">
        Unable to load dashboard metrics. Please refresh the page.
      </div>
    );
  }

  const isEmptyDb = data.dbTotals.properties === 0 || data.dbTotals.rooms === 0;
  const chartData = REVENUE_TREND.map((pt) => ({
    day: pt.day,
    total:
      selectedProperty === 'ALL'
        ? pt['NYC-BIZ'] + pt['MIA-BCH'] + pt['ASP-MTN']
        : pt[selectedProperty],
  }));

  const propChart = data.properties.map((p) => ({
    name: p.code,
    adr: p.adr,
    revpar: p.revpar,
  }));

  return (
    <div className="space-y-8 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
            Executive Portfolio Overview
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            {data.dbTotals.grandTotal.toLocaleString()} live PostgreSQL records across {data.dbTotals.properties} properties
          </p>
        </div>

        {(isEmptyDb || data.dbTotals.grandTotal < 9000) && (
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="h-10 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium shadow-sm transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {seeding ? 'Populating Database...' : 'Populate 10,000+ Records'}
          </button>
        )}
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-xs font-medium text-blue-800 dark:text-blue-200">
          {notice}
        </div>
      )}

      {isEmptyDb ? (
        <div className="rounded-2xl border border-blue-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            Initialize Your Hospitality OS Database
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
            Click below to populate 3 properties, 300 rooms, 2,500 guests, 200 staff, 3,500
            reservations, 1,500 folios, 1,000 housekeeping & maintenance orders, 800 POS orders,
            and 250+ inventory items into PostgreSQL.
          </p>
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="h-11 px-6 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium shadow-sm transition-colors disabled:opacity-60"
          >
            {seeding ? 'Seeding 10,000+ Records...' : 'Seed Database Now'}
          </button>
        </div>
      ) : (
        <>
          {/* 3 Property Hero Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {data.properties.map((prop) => {
              const active = selectedProperty === prop.code;
              const imgFallback =
                prop.code === 'MIA-BCH'
                  ? ASSET_IMAGES.beachResort
                  : prop.code === 'ASP-MTN'
                    ? ASSET_IMAGES.mountainLodge
                    : ASSET_IMAGES.cityHotel;
              return (
                <button
                  key={prop.code}
                  type="button"
                  onClick={() => onSelectProperty(active ? 'ALL' : (prop.code as PropertyFilter))}
                  className={`group text-left rounded-2xl overflow-hidden border transition-all duration-200 bg-white dark:bg-slate-900 ${
                    active
                      ? 'border-blue-600 ring-2 ring-blue-600/20 shadow-md'
                      : 'border-slate-200/90 dark:border-slate-800 hover:border-blue-300 hover:shadow-md'
                  }`}
                >
                  <div className="relative h-40 overflow-hidden bg-slate-200 dark:bg-slate-800">
                    <img
                      src={prop.imageUrl || imgFallback}
                      alt={prop.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 text-white">
                      <div className="font-display text-base font-semibold truncate">{prop.name}</div>
                      <div className="text-xs text-slate-200 truncate">
                        {prop.city} · Date {prop.businessDate}
                      </div>
                    </div>
                  </div>
                  <div className="p-4 grid grid-cols-3 gap-2 text-xs tabular-nums">
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">Occupancy</div>
                      <div className="font-mono font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                        {prop.occupancyPct}%
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">ADR</div>
                      <div className="font-mono font-semibold text-sm text-blue-700 dark:text-blue-400 mt-0.5">
                        ${prop.adr}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-slate-500 dark:text-slate-400">RevPAR</div>
                      <div className="font-mono font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                        ${prop.revpar}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Primary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Occupancy', value: `${data.kpis.occupancyPct}%`, sub: `${data.kpis.occupiedCount} of ${data.kpis.totalRooms} rooms occupied` },
              { label: 'ADR / RevPAR', value: `$${data.kpis.adr} / $${data.kpis.revpar}`, sub: `TRevPAR $${data.kpis.trevpar}` },
              { label: 'Total Booking Revenue', value: `$${data.kpis.totalResRevenue.toLocaleString()}`, sub: `F&B Share ${data.kpis.fbSharePct}%` },
              { label: 'Open Operational Queue', value: `${data.kpis.hkPending + data.kpis.woOpen}`, sub: `${data.kpis.hkPending} HK · ${data.kpis.woOpen} Work Orders` },
            ].map((m) => (
              <div key={m.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{m.label}</div>
                <div className="mt-2 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">{m.value}</div>
                <div className="mt-1 text-xs text-blue-700 dark:text-blue-400 tabular-nums">{m.sub}</div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  14-Day Revenue Curve
                </h2>
                <button type="button" onClick={() => onNavigate('reservations')} className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline">
                  Manage Reservations
                </button>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="hosBlueFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={48} />
                    <Tooltip formatter={(value) => [`$${Number(value ?? 0).toLocaleString()}`, 'Revenue']} contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }} />
                    <Area type="monotone" dataKey="total" stroke="#1d4ed8" strokeWidth={2.2} fill="url(#hosBlueFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  ADR vs RevPAR
                </h2>
                <button type="button" onClick={() => onNavigate('billing')} className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline">
                  Night Audit
                </button>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={propChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => `$${v}`} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={44} />
                    <Tooltip formatter={(value, name) => [`$${Number(value ?? 0)}`, String(name ?? '').toUpperCase()]} contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }} />
                    <Bar dataKey="adr" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="revpar" fill="#93c5fd" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Live PostgreSQL Record Counts */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Live Database Footprint
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs tabular-nums">
              {[
                ['Rooms', data.dbTotals.rooms],
                ['Guests', data.dbTotals.guests],
                ['Employees', data.dbTotals.employees],
                ['Reservations', data.dbTotals.reservations],
                ['Folios', data.dbTotals.folios],
                ['HK Tasks', data.dbTotals.housekeepingTasks],
                ['Work Orders', data.dbTotals.workOrders],
                ['POS Orders', data.dbTotals.posOrders],
                ['Inventory', data.dbTotals.inventoryItems],
                ['Total Rows', data.dbTotals.grandTotal],
              ].map(([label, val]) => (
                <div key={String(label)} className="border-b border-slate-100 dark:border-slate-800 pb-2">
                  <div className="text-slate-500 dark:text-slate-400">{label}</div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {Number(val).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// ============================================================================
// ROOM RACK (LIVE POSTGRESQL)
// ============================================================================

const STATUS_CYCLE = ['DIRTY', 'CLEAN', 'INSPECTED', 'RESERVED', 'OCCUPIED', 'OUT_OF_ORDER'] as const;
const STATUS_COLOR: Record<string, string> = {
  OCCUPIED: 'text-blue-700 dark:text-blue-400',
  RESERVED: 'text-sky-700 dark:text-sky-400',
  CLEAN: 'text-emerald-700 dark:text-emerald-400',
  INSPECTED: 'text-teal-700 dark:text-teal-400',
  DIRTY: 'text-amber-700 dark:text-amber-400',
  OUT_OF_ORDER: 'text-red-700 dark:text-red-400',
};

export const DbRoomRackView: React.FC<{ selectedProperty: PropertyFilter }> = ({
  selectedProperty,
}) => {
  const [rooms, setRooms] = useState<Array<{
    id: number;
    propertyCode: string;
    roomTypeName: string;
    number: string;
    floor: number;
    wing: string;
    status: string;
    nightlyRate: string;
    outOfOrderNote: string | null;
  }>>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch(
        `/api/rooms?propertyCode=${encodeURIComponent(selectedProperty)}&status=${encodeURIComponent(statusFilter)}`
      );
      if (res.ok) {
        const json = (await res.json()) as { rooms: typeof rooms };
        setRooms(json.rooms);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedProperty, statusFilter]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const cycleRoom = async (room: (typeof rooms)[number]) => {
    const idx = STATUS_CYCLE.indexOf(room.status as (typeof STATUS_CYCLE)[number]);
    const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
    const res = await authFetch(`/api/rooms/${room.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      setRooms((prev) => prev.map((r) => (r.id === room.id ? { ...r, status: next } : r)));
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="lg:col-span-5 relative min-h-[190px] bg-slate-200 dark:bg-slate-800">
          <img src={ASSET_IMAGES.executiveSuite} alt="Executive Suite" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />
        </div>
        <div className="lg:col-span-7 p-6 flex flex-col justify-center space-y-2">
          <div className="text-xs font-medium text-blue-700 dark:text-blue-400">PMS · Room Rack</div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            300 Rooms & Suites — Live Database Control
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Click any room card to update its status directly in PostgreSQL and record an audit log entry.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(['ALL', ...STATUS_CYCLE] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              statusFilter === st
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
            }`}
          >
            {st === 'ALL' ? 'All Statuses' : st.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-xs text-slate-500">Loading rooms...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {rooms.map((rm) => (
            <button
              key={rm.id}
              type="button"
              onClick={() => cycleRoom(rm)}
              className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 hover:border-blue-400 hover:shadow-sm transition-all"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-white">
                  {rm.number}
                </span>
                <span className={`text-[11px] font-medium ${STATUS_COLOR[rm.status] || 'text-slate-600'}`}>
                  {rm.status.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-1 truncate">
                {rm.roomTypeName}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {rm.propertyCode} · F{rm.floor} · ${Number(rm.nightlyRate).toFixed(0)}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// RESERVATIONS (FULL CRUD + NEW BOOKING + DIGITAL CHECK-IN E-SIGNATURE)
// ============================================================================

export const DbReservationsView: React.FC<{ selectedProperty: PropertyFilter }> = ({
  selectedProperty,
}) => {
  const [rows, setRows] = useState<Array<{
    id: number;
    confirmationNumber: string;
    propertyCode: string;
    guestName: string;
    roomNumber: string | null;
    roomTypeName: string;
    source: string;
    status: string;
    checkInDate: string;
    checkOutDate: string;
    nights: number;
    totalAmount: string;
    keycardIssued: boolean;
  }>>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [checkInRes, setCheckInRes] = useState<(typeof rows)[number] | null>(null);
  const [availableRooms, setAvailableRooms] = useState<Array<{ id: number; number: string; propertyCode: string; roomTypeName: string; nightlyRate: string }>>([]);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    propertyCode: selectedProperty === 'ALL' ? 'NYC-BIZ' : selectedProperty,
    guestName: '',
    guestEmail: '',
    roomId: '',
    source: 'DIRECT_WEB',
    checkInDate: '2026-12-26',
    checkOutDate: '2026-12-29',
    idNumber: '',
    earlyCheckIn: false,
    lateCheckOut: false,
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const loadReservations = useCallback(async () => {
    const res = await authFetch(
      `/api/reservations?propertyCode=${encodeURIComponent(selectedProperty)}&status=${encodeURIComponent(statusFilter)}&q=${encodeURIComponent(q)}&page=${page}&limit=20`
    );
    if (res.ok) {
      const json = (await res.json()) as { reservations: typeof rows; total: number };
      setRows(json.reservations);
      setTotal(json.total);
    }
  }, [selectedProperty, statusFilter, q, page]);

  useEffect(() => {
    loadReservations();
  }, [loadReservations]);

  const openNewModal = async () => {
    setFormError('');
    const pCode = selectedProperty === 'ALL' ? 'NYC-BIZ' : selectedProperty;
    const res = await authFetch(`/api/rooms?propertyCode=${encodeURIComponent(pCode)}&status=ALL`);
    if (res.ok) {
      const json = (await res.json()) as { rooms: typeof availableRooms };
      setAvailableRooms(json.rooms.slice(0, 40));
      setForm((prev) => ({
        ...prev,
        propertyCode: pCode,
        roomId: json.rooms[0] ? String(json.rooms[0].id) : '',
      }));
    }
    setModalOpen(true);
  };

  const submitNewReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = await authFetch('/api/reservations', {
      method: 'POST',
      body: JSON.stringify({
        propertyCode: form.propertyCode,
        guestName: form.guestName,
        guestEmail: form.guestEmail || undefined,
        roomId: Number(form.roomId),
        source: form.source,
        checkInDate: form.checkInDate,
        checkOutDate: form.checkOutDate,
        idNumber: form.idNumber || undefined,
        earlyCheckIn: form.earlyCheckIn,
        lateCheckOut: form.lateCheckOut,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFormError(json.error || 'Could not create reservation.');
      return;
    }
    setModalOpen(false);
    setForm((p) => ({ ...p, guestName: '', guestEmail: '', idNumber: '' }));
    await loadReservations();
  };

  const handleAction = async (id: number, action: 'check_in' | 'check_out' | 'cancel', sig?: string) => {
    const res = await authFetch(`/api/reservations/${id}/action`, {
      method: 'POST',
      body: JSON.stringify({ action, eSignatureData: sig }),
    });
    if (res.ok) {
      setCheckInRes(null);
      await loadReservations();
    }
  };

  const handleExportCsv = async () => {
    const res = await authFetch('/api/admin/export/reservations');
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hospitality-os-reservations.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            Reservations & Front Desk
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {total.toLocaleString()} reservations in PostgreSQL
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder="Search guest or ref..."
              className="h-9 pl-8 pr-3 w-48 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="CHECKED_IN">Checked In</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING">Pending</option>
            <option value="CHECKED_OUT">Checked Out</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium hover:bg-blue-50"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            New Booking
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-3 px-4">Confirmation</th>
                <th className="py-3 px-4">Guest</th>
                <th className="py-3 px-4">Room</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Dates</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-4 font-mono font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
                    {r.confirmationNumber}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">{r.guestName}</td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {r.propertyCode} · #{r.roomNumber || '—'}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">{r.source.replace(/_/g, ' ')}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {r.checkInDate} → {r.checkOutDate}
                  </td>
                  <td className="py-2.5 px-4 font-medium whitespace-nowrap">{r.status.replace(/_/g, ' ')}</td>
                  <td className="py-2.5 px-4 font-mono font-semibold tabular-nums text-right whitespace-nowrap">
                    ${Number(r.totalAmount).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2">
                    {r.status === 'CONFIRMED' && (
                      <button type="button" onClick={() => setCheckInRes(r)} className="text-blue-700 dark:text-blue-400 font-medium hover:underline">
                        Check In
                      </button>
                    )}
                    {r.status === 'CHECKED_IN' && (
                      <button type="button" onClick={() => handleAction(r.id, 'check_out')} className="text-emerald-700 dark:text-emerald-400 font-medium hover:underline">
                        Check Out
                      </button>
                    )}
                    {(r.status === 'CONFIRMED' || r.status === 'PENDING') && (
                      <button type="button" onClick={() => handleAction(r.id, 'cancel')} className="text-red-600 dark:text-red-400 hover:underline">
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span className="tabular-nums">Page {page} of {Math.max(1, Math.ceil(total / 20))}</span>
          <div className="space-x-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40">
              Prev
            </button>
            <button type="button" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)} className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40">
              Next
            </button>
          </div>
        </div>
      </div>

      {/* New Reservation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <form onSubmit={submitNewReservation} className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">New Reservation</h3>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close"><X className="w-4 h-4" /></button>
            </div>
            {formError && <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{formError}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span>Guest Full Name</span>
                <input required value={form.guestName} onChange={(e) => setForm({ ...form, guestName: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </label>
              <label className="space-y-1">
                <span>Email</span>
                <input type="email" value={form.guestEmail} onChange={(e) => setForm({ ...form, guestEmail: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </label>
              <label className="space-y-1">
                <span>Room</span>
                <select required value={form.roomId} onChange={(e) => setForm({ ...form, roomId: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                  {availableRooms.map((r) => (
                    <option key={r.id} value={r.id}>#{r.number} · {r.roomTypeName} (${Number(r.nightlyRate).toFixed(0)})</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span>Booking Source</span>
                <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <option value="DIRECT_WEB">Direct Web</option>
                  <option value="WALK_IN">Walk-In (Instant Check-In)</option>
                  <option value="CORPORATE">Corporate</option>
                  <option value="BOOKING_COM">Booking.com</option>
                  <option value="EXPEDIA">Expedia</option>
                  <option value="AIRBNB">Airbnb</option>
                </select>
              </label>
              <label className="space-y-1">
                <span>Check-In Date</span>
                <input type="date" required value={form.checkInDate} onChange={(e) => setForm({ ...form, checkInDate: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </label>
              <label className="space-y-1">
                <span>Check-Out Date</span>
                <input type="date" required value={form.checkOutDate} onChange={(e) => setForm({ ...form, checkOutDate: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span>Passport / ID Number (encrypted with AES-256-GCM)</span>
                <input value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value })} placeholder="Optional" className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </label>
            </div>
            <div className="flex items-center gap-5 text-xs">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={form.earlyCheckIn} onChange={(e) => setForm({ ...form, earlyCheckIn: e.target.checked })} />
                <span>Early check-in fee</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={form.lateCheckOut} onChange={(e) => setForm({ ...form, lateCheckOut: e.target.checked })} />
                <span>Late check-out fee</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium">Cancel</button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium">Confirm Booking</button>
            </div>
          </form>
        </div>
      )}

      {/* Digital Check-In E-Signature Modal */}
      {checkInRes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Digital Check-In · {checkInRes.confirmationNumber}</h3>
              <button type="button" onClick={() => setCheckInRes(null)} aria-label="Close"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Guest: <strong>{checkInRes.guestName}</strong> · Room #{checkInRes.roomNumber}. Collect e-signature below to issue RFID keycard.
            </p>
            <canvas
              ref={canvasRef}
              width={380}
              height={140}
              onPointerDown={(e) => {
                const ctx = canvasRef.current?.getContext('2d');
                if (!ctx || !canvasRef.current) return;
                const rect = canvasRef.current.getBoundingClientRect();
                ctx.strokeStyle = '#1d4ed8';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
                drawingRef.current = true;
              }}
              onPointerMove={(e) => {
                if (!drawingRef.current || !canvasRef.current) return;
                const ctx = canvasRef.current.getContext('2d');
                if (!ctx) return;
                const rect = canvasRef.current.getBoundingClientRect();
                ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
                ctx.stroke();
              }}
              onPointerUp={() => { drawingRef.current = false; }}
              className="w-full h-36 rounded-lg border border-dashed border-blue-300 bg-blue-50/30 touch-none cursor-crosshair"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => {
                const ctx = canvasRef.current?.getContext('2d');
                if (ctx && canvasRef.current) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
              }} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">Clear</button>
              <button
                type="button"
                onClick={() => handleAction(checkInRes.id, 'check_in', canvasRef.current?.toDataURL())}
                className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium"
              >
                Complete Check-In & Issue Keycard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
