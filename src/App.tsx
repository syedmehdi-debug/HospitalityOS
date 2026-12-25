import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BedDouble,
  CalendarCheck,
  DollarSign,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Receipt,
  Shield,
  Sun,
  UserCog,
  Users,
  UtensilsCrossed,
  Wrench,
  X,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { FolderTreeExplorer } from './components/FolderTreeExplorer';
import { InfraSeedView } from './components/InfraSeedView';
import { DbDashboardView, DbReservationsView, DbRoomRackView } from './components/LiveModulesA';
import { DbGuestsView, DbHousekeepingView, DbRatesView } from './components/LiveModulesB';
import {
  DbAdminRbacView,
  DbBillingView,
  DbFbPosView,
  DbHrView,
  DbInventoryView,
} from './components/LiveModulesC';
import { WelcomeTransition } from './components/WelcomeTransition';
import type { PropertyFilter } from './data/liveOperationsData';
import { auth, authFetch, logOut } from './lib/firebase';
import type { BlueprintFiles } from './types/blueprint';

type NavId =
  | 'dashboard'
  | 'rooms'
  | 'reservations'
  | 'rates'
  | 'guests'
  | 'housekeeping'
  | 'fb'
  | 'inventory'
  | 'billing'
  | 'hr'
  | 'admin'
  | 'docs';

const OPS_NAV: Array<{ id: NavId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
  { id: 'rooms', label: 'Room Rack (PMS)', icon: BedDouble },
  { id: 'reservations', label: 'Reservations', icon: CalendarCheck },
  { id: 'rates', label: 'Rates & OTA Sync', icon: DollarSign },
  { id: 'guests', label: 'Guests & Loyalty', icon: Users },
  { id: 'housekeeping', label: 'Housekeeping & Maint.', icon: Wrench },
  { id: 'fb', label: 'F&B POS & KDS', icon: UtensilsCrossed },
  { id: 'inventory', label: 'Inventory & POs', icon: Package },
  { id: 'billing', label: 'Billing & Night Audit', icon: Receipt },
  { id: 'hr', label: 'HR & Shift Roster', icon: UserCog },
];

const SYSTEM_NAV: Array<{ id: NavId; label: string; icon: typeof Shield }> = [
  { id: 'admin', label: 'Admin, RBAC & Audits', icon: Shield },
  { id: 'docs', label: 'Blueprint & DevOps', icon: FolderTree },
];

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('hos-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'light';
  });

  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [appRole, setAppRole] = useState('SUPER_ADMIN');
  const [showWelcome, setShowWelcome] = useState(false);
  const [activeNav, setActiveNav] = useState<NavId>('dashboard');
  const [selectedProperty, setSelectedProperty] = useState<PropertyFilter>('ALL');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [blueprintFiles, setBlueprintFiles] = useState<BlueprintFiles | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    window.localStorage.setItem('hos-theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setFbUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const meRes = await authFetch('/api/auth/me');
          if (meRes.ok) {
            const json = (await meRes.json()) as { user?: { role?: string } };
            if (json.user?.role) setAppRole(json.user.role);
          }
          const filesRes = await authFetch('/api/blueprint/files');
          if (filesRes.ok) setBlueprintFiles(await filesRes.json());
        } catch {
          // Non-blocking background metadata load
        }
      }
    });
    return unsub;
  }, []);

  const handleSignOut = async () => {
    await logOut();
    setShowWelcome(false);
    setBlueprintFiles(null);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white to-blue-50 dark:from-slate-950 dark:to-slate-900 text-sm text-blue-700 dark:text-blue-400">
        Loading Hospitality OS...
      </div>
    );
  }

  if (!fbUser) {
    return (
      <AuthGate
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignedIn={() => setShowWelcome(true)}
      />
    );
  }

  const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Administrator';
  const allItems = [...OPS_NAV, ...SYSTEM_NAV];
  const currentItem = allItems.find((i) => i.id === activeNav) || OPS_NAV[0];

  const renderNav = (title: string, items: typeof OPS_NAV) => (
    <div className="space-y-1">
      <div className="px-3 pb-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
        {title}
      </div>
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeNav === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setActiveNav(item.id);
              setMobileNavOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
              active
                ? 'bg-blue-700 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-blue-50 dark:hover:bg-slate-800 hover:text-blue-800 dark:hover:text-slate-100'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-blue-100 dark:border-slate-800 shrink-0">
        <span className="font-display text-base font-semibold tracking-tight text-blue-950 dark:text-white">
          Hospitality OS
        </span>
        <button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close menu" className="lg:hidden p-1.5 text-slate-500">
          <X className="w-4 h-4" />
        </button>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {renderNav('Operations (10 Modules)', OPS_NAV)}
        {renderNav('Administration', SYSTEM_NAV)}
      </nav>
      <div className="p-4 border-t border-blue-100 dark:border-slate-800 space-y-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-900 dark:text-white truncate">{displayName}</div>
          <div className="text-[11px] font-mono text-slate-500 truncate">{fbUser.email}</div>
          <div className="text-[11px] text-blue-700 dark:text-blue-400 mt-0.5">{appRole.replace(/_/g, ' ')}</div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full inline-flex items-center justify-center gap-2 h-9 rounded-lg border border-blue-100 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {showWelcome && (
        <WelcomeTransition userName={displayName} onComplete={() => setShowWelcome(false)} />
      )}

      <div className="min-h-screen flex bg-gradient-to-br from-white via-slate-50 to-blue-50/35 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 text-slate-900 dark:text-slate-100">
        <aside className="hidden lg:block w-64 shrink-0 border-r border-blue-100 dark:border-slate-800 bg-white/95 dark:bg-slate-900 sticky top-0 h-screen">
          {sidebar}
        </aside>

        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileNavOpen(false)} aria-hidden="true" />
            <aside className="relative z-10 w-64 max-w-[80vw] bg-white dark:bg-slate-900 h-full border-r border-blue-100 dark:border-slate-800">
              {sidebar}
            </aside>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 border-b border-blue-100 dark:border-slate-800 hos-glass flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button type="button" onClick={() => setMobileNavOpen(true)} aria-label="Open menu" className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-blue-50">
                <Menu className="w-5 h-5" />
              </button>
              <div className="text-sm text-slate-500 dark:text-slate-400 truncate whitespace-nowrap">
                <span>Hospitality OS</span>
                <span className="mx-2">/</span>
                <span className="font-medium text-slate-900 dark:text-white">{currentItem.label}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <select
                value={selectedProperty}
                onChange={(e) => setSelectedProperty(e.target.value as PropertyFilter)}
                aria-label="Filter property"
                className="h-9 px-3 rounded-lg border border-blue-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="ALL">All Properties (3)</option>
                <option value="NYC-BIZ">Meridian City (NYC-BIZ)</option>
                <option value="MIA-BCH">Azure Cove (MIA-BCH)</option>
                <option value="ASP-MTN">Alpencrest (ASP-MTN)</option>
              </select>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-blue-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>
          </header>

          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {activeNav === 'dashboard' && (
              <DbDashboardView
                selectedProperty={selectedProperty}
                onSelectProperty={setSelectedProperty}
                onNavigate={(tab) => setActiveNav(tab as NavId)}
              />
            )}
            {activeNav === 'rooms' && <DbRoomRackView selectedProperty={selectedProperty} />}
            {activeNav === 'reservations' && <DbReservationsView selectedProperty={selectedProperty} />}
            {activeNav === 'rates' && <DbRatesView />}
            {activeNav === 'guests' && <DbGuestsView />}
            {activeNav === 'housekeeping' && <DbHousekeepingView selectedProperty={selectedProperty} />}
            {activeNav === 'fb' && <DbFbPosView selectedProperty={selectedProperty} />}
            {activeNav === 'inventory' && <DbInventoryView selectedProperty={selectedProperty} />}
            {activeNav === 'billing' && <DbBillingView selectedProperty={selectedProperty} />}
            {activeNav === 'hr' && <DbHrView selectedProperty={selectedProperty} />}
            {activeNav === 'admin' && <DbAdminRbacView />}
            {activeNav === 'docs' && blueprintFiles && (
              <div className="space-y-8 animate-fade-up">
                <FolderTreeExplorer markdown={blueprintFiles.folderStructure} />
                <InfraSeedView envExample={blueprintFiles.envExample} />
              </div>
            )}
          </main>
        </div>
      </div>
    </>
  );
}
