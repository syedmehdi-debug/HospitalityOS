import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  ASSET_IMAGES,
  GUEST_PROFILES,
  INITIAL_HK_TASKS,
  INITIAL_KDS_ORDERS,
  INITIAL_ROOMS,
  RESERVATIONS,
  type HousekeepingItem,
  type KdsOrder,
  type LiveRoom,
  type PropertyFilter,
  type RoomRackStatus,
} from '../data/liveOperationsData';

const STATUS_CYCLE: RoomRackStatus[] = ['DIRTY', 'CLEAN', 'INSPECTED', 'RESERVED', 'OCCUPIED', 'OUT_OF_ORDER'];

const ROOM_STATUS_STYLE: Record<RoomRackStatus, string> = {
  OCCUPIED: 'text-blue-700 dark:text-blue-400',
  RESERVED: 'text-sky-700 dark:text-sky-400',
  CLEAN: 'text-emerald-700 dark:text-emerald-400',
  INSPECTED: 'text-teal-700 dark:text-teal-400',
  DIRTY: 'text-amber-700 dark:text-amber-400',
  OUT_OF_ORDER: 'text-red-700 dark:text-red-400',
};

const ROOM_STATUS_LABEL: Record<RoomRackStatus, string> = {
  OCCUPIED: 'Occupied',
  RESERVED: 'Reserved',
  CLEAN: 'Clean',
  INSPECTED: 'Inspected',
  DIRTY: 'Dirty',
  OUT_OF_ORDER: 'Out of Order',
};

export const RoomsRackView: React.FC<{ selectedProperty: PropertyFilter }> = ({
  selectedProperty,
}) => {
  const [rooms, setRooms] = useState<LiveRoom[]>(INITIAL_ROOMS);
  const [filter, setFilter] = useState<'ALL' | RoomRackStatus>('ALL');

  const visible = useMemo(() => {
    return rooms.filter((r) => {
      if (selectedProperty !== 'ALL' && r.propertyCode !== selectedProperty) return false;
      if (filter !== 'ALL' && r.status !== filter) return false;
      return true;
    });
  }, [rooms, selectedProperty, filter]);

  const cycleStatus = (id: string) => {
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const idx = STATUS_CYCLE.indexOf(r.status);
        return { ...r, status: STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length] };
      })
    );
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Executive Suite Visual Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="lg:col-span-5 relative min-h-[210px] bg-slate-200 dark:bg-slate-800">
          <img
            src={ASSET_IMAGES.executiveSuite}
            alt="Luxury hotel executive king suite interior"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 p-6 flex flex-col justify-center space-y-3">
          <div className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Front Desk · Visual Room Rack
          </div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Live Suite Status & Turnaround Control
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
            Filter rooms by operational status or click any room card below to cycle its live
            housekeeping state (Dirty → Clean → Inspected → Reserved → Occupied → Out of Order).
          </p>
        </div>
      </div>

      {/* Filter Segmented Control */}
      <div className="flex flex-wrap items-center gap-2">
        {(['ALL', ...STATUS_CYCLE] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              filter === st
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-blue-300'
            }`}
          >
            {st === 'ALL' ? 'All Statuses' : ROOM_STATUS_LABEL[st]}
          </button>
        ))}
      </div>

      {/* Room Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {visible.map((room) => (
          <button
            key={room.id}
            type="button"
            onClick={() => cycleStatus(room.id)}
            className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                {room.number}
              </span>
              <span className={`text-xs font-medium ${ROOM_STATUS_STYLE[room.status]}`}>
                {ROOM_STATUS_LABEL[room.status]}
              </span>
            </div>
            <div className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200">
              {room.roomType}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {room.propertyCode} · Floor {room.floor} · ${room.rate}/night
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 truncate">
              {room.guestName ? `${room.guestName} · Out ${room.checkOut}` : room.note || 'Ready for assignment'}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export const ReservationsView: React.FC<{ selectedProperty: PropertyFilter }> = ({
  selectedProperty,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RESERVATIONS.filter((r) => {
      if (selectedProperty !== 'ALL' && r.propertyCode !== selectedProperty) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.guestName.toLowerCase().includes(q) ||
        r.confirmation.toLowerCase().includes(q) ||
        r.source.toLowerCase().includes(q) ||
        r.roomType.toLowerCase().includes(q)
      );
    });
  }, [selectedProperty, statusFilter, query]);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Reservations & Stays
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            {rows.length} active bookings across direct, corporate, group, and OTA channels
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search guest, ref, OTA..."
              className="h-9 pl-8 pr-3 w-56 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter reservation status"
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="ALL">All Statuses</option>
            <option value="CHECKED_IN">Checked In</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING">Pending</option>
            <option value="CHECKED_OUT">Checked Out</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-3 px-4">Confirmation</th>
                <th className="py-3 px-4">Guest</th>
                <th className="py-3 px-4">Property / Room</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Stay Dates</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {rows.map((r) => (
                <tr key={r.confirmation} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4 font-mono font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
                    {r.confirmation}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                    {r.guestName}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {r.propertyCode} · #{r.roomNumber} · {r.roomType}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {r.source}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {r.checkIn} – {r.checkOut} ({r.nights}n)
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {r.status.replace('_', ' ')}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold tabular-nums text-right text-slate-900 dark:text-white whitespace-nowrap">
                    ${r.amount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const GuestsCrmView: React.FC = () => {
  const [tier, setTier] = useState<'ALL' | 'PLATINUM' | 'GOLD' | 'SILVER'>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GUEST_PROFILES.filter((g) => {
      if (tier !== 'ALL' && g.tier !== tier) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.nationality.toLowerCase().includes(q) ||
        g.preferences.toLowerCase().includes(q)
      );
    });
  }, [tier, query]);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            360° Guest CRM & Loyalty
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Unified guest profiles with stay preferences, allergies, loyalty tiers, and lifetime value.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            {(['ALL', 'PLATINUM', 'GOLD', 'SILVER'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTier(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  tier === t
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t === 'ALL' ? 'All Tiers' : t.charAt(0) + t.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guest..."
            className="h-9 px-3 w-48 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-3 px-4">Guest</th>
                <th className="py-3 px-4">Loyalty</th>
                <th className="py-3 px-4">Preferences</th>
                <th className="py-3 px-4">Allergy</th>
                <th className="py-3 px-4 text-right">Stays</th>
                <th className="py-3 px-4 text-right">Lifetime Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {filtered.map((g) => (
                <tr key={g.id} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-medium text-slate-900 dark:text-white">{g.name}</div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {g.email} · {g.nationality}
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="font-medium text-blue-700 dark:text-blue-400">{g.tier}</span>
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {g.points.toLocaleString()} pts
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{g.preferences}</td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {g.allergy}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">
                    {g.stays}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold tabular-nums text-right text-slate-900 dark:text-white">
                    ${g.ltv.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const DiningKdsView: React.FC<{ selectedProperty: PropertyFilter }> = ({
  selectedProperty,
}) => {
  const [orders, setOrders] = useState<KdsOrder[]>(INITIAL_KDS_ORDERS);
  const [hkTasks, setHkTasks] = useState<HousekeepingItem[]>(INITIAL_HK_TASKS);

  const visibleOrders = useMemo(
    () =>
      selectedProperty === 'ALL'
        ? orders
        : orders.filter((o) => o.propertyCode === selectedProperty),
    [orders, selectedProperty]
  );

  const visibleHk = useMemo(
    () =>
      selectedProperty === 'ALL'
        ? hkTasks
        : hkTasks.filter((t) => t.propertyCode === selectedProperty),
    [hkTasks, selectedProperty]
  );

  const advanceOrder = (id: string) => {
    const flow: KdsOrder['status'][] = ['PENDING', 'PREPARING', 'READY', 'SERVED'];
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const nextIdx = (flow.indexOf(o.status) + 1) % flow.length;
        return { ...o, status: flow[nextIdx] };
      })
    );
  };

  const advanceTask = (id: string) => {
    const flow: HousekeepingItem['status'][] = ['PENDING', 'IN_PROGRESS', 'INSPECTED'];
    setHkTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextIdx = (flow.indexOf(t.status) + 1) % flow.length;
        return { ...t, status: flow[nextIdx] };
      })
    );
  };

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Dining Visual Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="lg:col-span-5 relative min-h-[210px] bg-slate-200 dark:bg-slate-800">
          <img
            src={ASSET_IMAGES.signatureDining}
            alt="Signature hotel restaurant dining room"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 p-6 flex flex-col justify-center space-y-3">
          <div className="text-xs font-medium text-blue-700 dark:text-blue-400">
            F&B POS · Kitchen Display & Housekeeping
          </div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Live Order Queue & Room Turnover Board
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
            Click any kitchen ticket to advance it across Pending, Preparing, Ready, and Served.
            Room-service tickets marked for folio posting link directly to guest checkouts.
          </p>
        </div>
      </div>

      {/* KDS Tickets */}
      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Kitchen Display System (KDS)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleOrders.map((order) => (
            <div
              key={order.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                    {order.orderNumber}
                  </span>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {order.status}
                  </span>
                </div>
                <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {order.destination} · {order.type}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {order.propertyCode} · {order.elapsedMins} min elapsed · ${order.total}
                  {order.chargeToRoom ? ' · Charge to Room' : ''}
                </div>
                <ul className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {order.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => advanceOrder(order.id)}
                className="w-full h-9 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-medium text-blue-800 dark:text-blue-300 transition-colors"
              >
                Advance Order Status
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Housekeeping Queue */}
      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Priority Housekeeping Queue
        </h3>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-3 px-4">Room</th>
                  <th className="py-3 px-4">Task</th>
                  <th className="py-3 px-4">Assigned To</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                {visibleHk.map((t) => (
                  <tr key={t.id}>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {t.propertyCode} · #{t.room}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{t.task}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{t.assignee}</td>
                    <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300">
                      {t.priority}
                    </td>
                    <td className="py-3 px-4 font-medium text-blue-700 dark:text-blue-400">
                      {t.status.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => advanceTask(t.id)}
                        className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                      >
                        Next Status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
