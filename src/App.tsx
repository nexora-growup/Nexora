import React, {Suspense, lazy, useEffect, useState} from 'react';
import {
  Box,
  Brain,
  Calculator,
  CheckSquare,
  Code2,
  Languages,
  MessageCircle,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  Zap,
} from 'lucide-react';
import {OfflineIndicator, PWAInstallButton} from './components/PWAInstallButton';
import {SearchPortal} from './components/SearchPortal';
import {isStudioEnvironment, logSiteVisit} from './utils/visitorTracker';

const GoogleAccessPanel = lazy(() =>
  import('./components/GoogleAccessPanel').then((m) => ({
    default: m.GoogleAccessPanel,
  })),
);
const Environment3DPanel = lazy(() =>
  import('./components/Environment3DPanel').then((m) => ({
    default: m.Environment3DPanel,
  })),
);
const LivingArtworkPanel = lazy(() =>
  import('./components/LivingArtworkPanel').then((m) => ({
    default: m.LivingArtworkPanel,
  })),
);
const NinjaCoursePanel = lazy(() =>
  import('./components/NinjaCoursePanel').then((m) => ({
    default: m.NinjaCoursePanel,
  })),
);
const ReflexionQuizPanel = lazy(() =>
  import('./components/ReflexionQuizPanel').then((m) => ({
    default: m.ReflexionQuizPanel,
  })),
);
const CyberMentorPanel = lazy(() =>
  import('./components/CyberMentorPanel').then((m) => ({
    default: m.CyberMentorPanel,
  })),
);
const CodePlaygroundPanel = lazy(() =>
  import('./components/CodePlaygroundPanel').then((m) => ({
    default: m.CodePlaygroundPanel,
  })),
);
const LiveTranslatePanel = lazy(() =>
  import('./components/LiveTranslatePanel').then((m) => ({
    default: m.LiveTranslatePanel,
  })),
);
const CalculatorPanel = lazy(() =>
  import('./components/CalculatorPanel').then((m) => ({
    default: m.CalculatorPanel,
  })),
);
const WorkspaceHubPanel = lazy(() =>
  import('./components/WorkspaceHubPanel').then((m) => ({
    default: m.WorkspaceHubPanel,
  })),
);
const VisitorsStudioPanel = lazy(() =>
  import('./components/VisitorsStudioPanel').then((m) => ({
    default: m.VisitorsStudioPanel,
  })),
);

type TabId =
  | 'search'
  | 'google'
  | 'env3d'
  | 'oeuvre'
  | 'ninja'
  | 'quiz'
  | 'cyber'
  | 'code'
  | 'translate'
  | 'calc'
  | 'workspace'
  | 'visitors';

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  mobileLabel: string;
  icon: React.FC<{className?: string}>;
}> = [
  {id: 'search', label: 'Chat', mobileLabel: 'Chat', icon: MessageCircle},
  {id: 'google', label: 'Google', mobileLabel: 'Google', icon: Search},
  {id: 'env3d', label: '3D', mobileLabel: '3D', icon: Box},
  {id: 'oeuvre', label: 'Œuvre', mobileLabel: 'Œuvre', icon: Sparkles},
  {id: 'ninja', label: 'Ninja', mobileLabel: 'Ninja', icon: Zap},
  {id: 'quiz', label: 'Quiz', mobileLabel: 'Quiz', icon: Brain},
  {id: 'cyber', label: 'Cyber', mobileLabel: 'Cyber', icon: ShieldCheck},
  {id: 'code', label: 'Code', mobileLabel: 'Code', icon: Code2},
  {id: 'translate', label: 'Trad', mobileLabel: 'Trad', icon: Languages},
  {id: 'calc', label: 'Calcul', mobileLabel: 'Calcul', icon: Calculator},
  {id: 'workspace', label: 'Hub', mobileLabel: 'Hub', icon: CheckSquare},
];

const STUDIO_NAV_ITEM: {
  id: TabId;
  label: string;
  mobileLabel: string;
  icon: React.FC<{className?: string}>;
} = {id: 'visitors', label: 'Visiteurs', mobileLabel: 'Visites', icon: Users};

export default function App() {
  const isStudio = isStudioEnvironment();
  const visibleNavItems = isStudio ? [...NAV_ITEMS, STUDIO_NAV_ITEM] : NAV_ITEMS;
  const [defaultHomeTab, setDefaultHomeTab] = useState<'search' | 'google'>(() => {
    try {
      return localStorage.getItem('nexora_home_tab') === 'google' ? 'google' : 'search';
    } catch {
      return 'search';
    }
  });
  const [activeTab, setActiveTab] = useState<TabId>(() => {
    try {
      return localStorage.getItem('nexora_home_tab') === 'google' ? 'google' : 'search';
    } catch {
      return 'search';
    }
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const handleToggleGoogleDefault = () => {
    const next: 'search' | 'google' = defaultHomeTab === 'google' ? 'search' : 'google';
    setDefaultHomeTab(next);
    try {
      localStorage.setItem('nexora_home_tab', next);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    let ogUrlMeta = document.querySelector('meta[property="og:url"]') as HTMLMetaElement | null;
    if (!ogUrlMeta) {
      ogUrlMeta = document.createElement('meta');
      ogUrlMeta.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrlMeta);
    }
    ogUrlMeta.content = canonicalUrl;
  }, []);

  useEffect(() => {
    void logSiteVisit(activeTab).catch(() => {});
  }, []);

  const handleNavigateTab = (tab: string) => {
    if (
      tab === 'search' ||
      tab === 'google' ||
      tab === 'env3d' ||
      tab === 'oeuvre' ||
      tab === 'ninja' ||
      tab === 'quiz' ||
      tab === 'cyber' ||
      tab === 'code' ||
      tab === 'translate' ||
      tab === 'calc' ||
      tab === 'workspace' ||
      (tab === 'visitors' && isStudio)
    ) {
      setActiveTab(tab);
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Top App Bar (Strict 3-zone contract) */}
      <header className="hidden md:block sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md pt-safe">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNavigateTab('search')}
            className="inline-flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer font-display"
          >
            <img
              src={`${import.meta.env.BASE_URL}icon.svg`}
              alt=""
              aria-hidden="true"
              className="w-6 h-6 rounded-md"
            />
            Nexora
          </button>

          <nav
            aria-label="Navigation principale"
            className="flex items-center gap-2.5 lg:gap-4 overflow-x-auto"
          >
            {visibleNavItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigateTab(item.id)}
                  className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                    isActive
                      ? 'border-blue-600 text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer"
            >
              {darkMode ? (
                <>
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  Clair
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  Sombre
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact App Header */}
      <header className="md:hidden sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md pt-safe">
        <div className="px-3.5 h-11 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleNavigateTab('search')}
            className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 font-display"
          >
            <img
              src={`${import.meta.env.BASE_URL}icon.svg`}
              alt=""
              aria-hidden="true"
              className="w-5 h-5 rounded-md"
            />
            Nexora
          </button>
          <div className="flex items-center gap-1.5">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Mode clair' : 'Mode sombre'}
              className="p-2 rounded-lg text-slate-700 dark:text-slate-200 min-h-[36px] min-w-[36px] flex items-center justify-center"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-2.5 sm:px-4 md:px-6 py-2.5 md:py-4 pb-16 md:pb-4">
        {activeTab === 'search' && (
          <SearchPortal onNavigateTab={handleNavigateTab} />
        )}
        {activeTab !== 'search' && (
          <Suspense
            fallback={
              <div className="w-full min-h-[320px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                Chargement du module…
              </div>
            }
          >
            {activeTab === 'google' && (
              <GoogleAccessPanel
                isDefaultHome={defaultHomeTab === 'google'}
                onToggleDefaultHome={handleToggleGoogleDefault}
              />
            )}
            {activeTab === 'env3d' && <Environment3DPanel />}
            {activeTab === 'oeuvre' && <LivingArtworkPanel />}
            {activeTab === 'ninja' && <NinjaCoursePanel />}
            {activeTab === 'quiz' && <ReflexionQuizPanel />}
            {activeTab === 'cyber' && <CyberMentorPanel />}
            {activeTab === 'code' && <CodePlaygroundPanel />}
            {activeTab === 'translate' && <LiveTranslatePanel />}
            {activeTab === 'calc' && <CalculatorPanel />}
            {activeTab === 'workspace' && <WorkspaceHubPanel />}
            {activeTab === 'visitors' && isStudio && <VisitorsStudioPanel />}
          </Suspense>
        )}
      </main>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md pb-safe"
      >
        <div className="flex items-center overflow-x-auto h-13 px-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[54px] shrink-0 flex-1 min-h-[44px] transition-colors ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span className="text-[10px] font-medium tracking-tight">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
