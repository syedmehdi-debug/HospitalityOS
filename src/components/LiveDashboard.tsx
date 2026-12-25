import React, { useMemo } from 'react';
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
import {
  PROPERTIES,
  REVENUE_TREND,
  type PropertyFilter,
} from '../data/liveOperationsData';

interface LiveDashboardProps {
  selectedProperty: PropertyFilter;
  onSelectProperty: (code: PropertyFilter) => void;
  onNavigate: (tab: 'rooms' | 'reservations' | 'guests' | 'dining') => void;
}

export const LiveDashboard: React.FC<LiveDashboardProps> = ({
  selectedProperty,
  onSelectProperty,
  onNavigate,
}) => {
  const scopedProperties = useMemo(() => {
    if (selectedProperty === 'ALL') return PROPERTIES;
    return PROPERTIES.filter((p) => p.code === selectedProperty);
  }, [selectedProperty]);

  const kpis = useMemo(() => {
    const totalRooms = scopedProperties.reduce((s, p) => s + p.totalRooms, 0);
    const occupied = scopedProperties.reduce((s, p) => s + p.occupiedRooms, 0);
    const arrivals = scopedProperties.reduce((s, p) => s + p.arrivalsToday, 0);
    const departures = scopedProperties.reduce((s, p) => s + p.departuresToday, 0);
    const revenue = scopedProperties.reduce((s, p) => s + p.dailyRevenue, 0);
    const avgAdr = Math.round(
      scopedProperties.reduce((s, p) => s + p.adr * p.occupiedRooms, 0) / Math.max(occupied, 1)
    );
    const revpar = Math.round(
      scopedProperties.reduce((s, p) => s + p.revpar * p.totalRooms, 0) / Math.max(totalRooms, 1)
    );
    const occupancyPct = ((occupied / Math.max(totalRooms, 1)) * 100).toFixed(1);
    const fbShare = (
      scopedProperties.reduce((s, p) => s + p.fbRevenueSharePct * p.dailyRevenue, 0) /
      Math.max(revenue, 1)
    ).toFixed(1);
    return { totalRooms, occupied, arrivals, departures, revenue, avgAdr, revpar, occupancyPct, fbShare };
  }, [scopedProperties]);

  const chartData = useMemo(() => {
    return REVENUE_TREND.map((pt) => {
      if (selectedProperty === 'ALL') {
        return { day: pt.day, total: pt['NYC-BIZ'] + pt['MIA-BCH'] + pt['ASP-MTN'], occupancy: pt.occupancy };
      }
      return { day: pt.day, total: pt[selectedProperty], occupancy: pt.occupancy };
    });
  }, [selectedProperty]);

  const propertyComparison = useMemo(
    () =>
      PROPERTIES.map((p) => ({
        name: p.code,
        occupancy: Number(((p.occupiedRooms / p.totalRooms) * 100).toFixed(1)),
        adr: p.adr,
        revpar: p.revpar,
      })),
    []
  );

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Portfolio Header & Property Cards */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
              Executive Portfolio Overview
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {selectedProperty === 'ALL'
                ? 'Combined performance across all 3 Hospitality OS properties'
                : `Focused view for ${scopedProperties[0].name} · ${scopedProperties[0].city}`}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>Business Date</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-medium text-slate-700 dark:text-slate-300">2026-12-25</span>
          </div>
        </div>

        {/* 3 Property Hero Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PROPERTIES.map((prop) => {
            const occ = Math.round((prop.occupiedRooms / prop.totalRooms) * 100);
            const active = selectedProperty === prop.code;
            return (
              <button
                key={prop.code}
                type="button"
                onClick={() => onSelectProperty(active ? 'ALL' : prop.code)}
                className={`group text-left rounded-2xl overflow-hidden border transition-all duration-200 bg-white dark:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  active
                    ? 'border-blue-600 ring-2 ring-blue-600/20 shadow-md'
                    : 'border-slate-200/90 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-md'
                }`}
              >
                <div className="relative h-44 overflow-hidden bg-slate-200 dark:bg-slate-800">
                  <img
                    src={prop.image}
                    alt={`${prop.name} exterior`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent"
                  />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                    <div className="min-w-0">
                      <div className="font-display text-base font-semibold leading-snug truncate">
                        {prop.name}
                      </div>
                      <div className="text-xs text-slate-200 truncate">
                        {prop.city} · {prop.typeLabel}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="p-4 grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Occupancy</div>
                    <div className="font-mono font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                      {occ}%
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">ADR</div>
                    <div className="font-mono font-semibold text-sm text-blue-700 dark:text-blue-400 mt-0.5">
                      ${prop.adr}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-slate-500 dark:text-slate-400">Daily Rev</div>
                    <div className="font-mono font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                      ${(prop.dailyRevenue / 1000).toFixed(1)}k
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Primary KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Portfolio Occupancy', value: `${kpis.occupancyPct}%`, sub: `${kpis.occupied} of ${kpis.totalRooms} rooms occupied` },
          { label: 'Average Daily Rate', value: `$${kpis.avgAdr}`, sub: `RevPAR $${kpis.revpar}` },
          { label: 'Daily Total Revenue', value: `$${kpis.revenue.toLocaleString()}`, sub: `F&B share ${kpis.fbShare}%` },
          { label: 'Today’s Movement', value: `${kpis.arrivals} / ${kpis.departures}`, sub: 'Arrivals / Departures' },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {metric.label}
            </div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {metric.value}
            </div>
            <div className="mt-1 text-xs text-blue-700 dark:text-blue-400 tabular-nums">
              {metric.sub}
            </div>
          </div>
        ))}
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                14-Day Revenue Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Daily room, F&B, and ancillary revenue (USD)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reservations')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              View Reservations
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="hosBlueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  formatter={(value) => [`$${Number(value ?? 0).toLocaleString()}`, 'Revenue']}
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid #e2e8f0',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#2563eb"
                  strokeWidth={2.25}
                  fill="url(#hosBlueGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Property ADR & RevPAR
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Rate comparison (USD)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rooms')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              Room Rack
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={propertyComparison} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => `$${v}`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  formatter={(value, name) => [`$${Number(value ?? 0)}`, String(name ?? '').toUpperCase()]}
                  contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="adr" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="revpar" fill="#93c5fd" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Quick Operational Links */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: 'Front Desk Room Rack',
            detail: 'Inspect occupied, clean, dirty, reserved, and out-of-order suites and cycle status live.',
            action: 'Open Room Rack',
            tab: 'rooms' as const,
          },
          {
            title: 'Guest CRM & Loyalty',
            detail: 'Review Platinum, Gold, and Silver guest profiles, allergies, room preferences, and LTV.',
            action: 'Browse Guests',
            tab: 'guests' as const,
          },
          {
            title: 'F&B POS & Kitchen Display',
            detail: 'Advance restaurant and room-service orders from Pending through Preparing, Ready, and Served.',
            action: 'Open Kitchen Board',
            tab: 'dining' as const,
          },
        ].map((card) => (
          <div
            key={card.title}
            className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {card.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                {card.detail}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(card.tab)}
              className="self-start text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
            >
              {card.action} →
            </button>
          </div>
        ))}
      </section>
    </div>
  );
};
