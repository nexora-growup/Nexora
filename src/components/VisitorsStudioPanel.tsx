import React, {useEffect, useMemo, useState} from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  type Timestamp,
} from 'firebase/firestore';
import {onAuthStateChanged, type User} from 'firebase/auth';
import {
  Globe,
  Laptop,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  Users,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  OWNER_EMAIL,
  signInOwnerWithGoogle,
  signOutOwner,
} from '../lib/firebase';

interface SiteVisitRecord {
  id: string;
  visitorKey: string;
  host: string;
  referrerHost: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  os: string;
  browser: string;
  language: string;
  screen: string;
  initialTab: string;
  createdAt: Timestamp | null;
}

type HostFilter = 'all' | 'public' | 'studio';

function isStudioHost(host: string): boolean {
  const lower = host.toLowerCase();
  return (
    lower.endsWith('.run.app') ||
    lower === 'localhost' ||
    lower === '127.0.0.1'
  );
}

function formatVisitDate(ts: Timestamp | null): string {
  if (!ts) return 'À l’instant';
  try {
    const date = ts.toDate();
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return 'Récemment';
  }
}

function isSameLocalDay(ts: Timestamp | null, now: Date): boolean {
  if (!ts) return true;
  try {
    const d = ts.toDate();
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  } catch {
    return false;
  }
}

export function VisitorsStudioPanel() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [visits, setVisits] = useState<SiteVisitRecord[]>([]);
  const [loadingVisits, setLoadingVisits] = useState(false);
  const [hostFilter, setHostFilter] = useState<HostFilter>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isOwner = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase(),
  );

  useEffect(() => {
    if (!authReady || !isOwner) {
      setVisits([]);
      setLoadingVisits(false);
      return;
    }

    setLoadingVisits(true);
    const collectionPath = 'site_visits';
    const visitsQuery = query(
      collection(db, collectionPath),
      orderBy('createdAt', 'desc'),
      limit(60),
    );

    const unsubscribe = onSnapshot(
      visitsQuery,
      (snapshot) => {
        const items: SiteVisitRecord[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            visitorKey: String(data.visitorKey ?? ''),
            host: String(data.host ?? 'unknown'),
            referrerHost: String(data.referrerHost ?? 'direct'),
            deviceType:
              data.deviceType === 'mobile' || data.deviceType === 'tablet'
                ? data.deviceType
                : 'desktop',
            os: String(data.os ?? 'Autre'),
            browser: String(data.browser ?? 'Navigateur'),
            language: String(data.language ?? 'fr'),
            screen: String(data.screen ?? ''),
            initialTab: String(data.initialTab ?? 'search'),
            createdAt: (data.createdAt as Timestamp | null) ?? null,
          };
        });
        setVisits(items);
        setLoadingVisits(false);
      },
      (error) => {
        setLoadingVisits(false);
        handleFirestoreError(error, OperationType.LIST, collectionPath);
      },
    );

    return unsubscribe;
  }, [authReady, isOwner]);

  const filteredVisits = useMemo(() => {
    if (hostFilter === 'public') {
      return visits.filter((v) => !isStudioHost(v.host));
    }
    if (hostFilter === 'studio') {
      return visits.filter((v) => isStudioHost(v.host));
    }
    return visits;
  }, [visits, hostFilter]);

  const stats = useMemo(() => {
    const now = new Date();
    const uniqueVisitors = new Set(filteredVisits.map((v) => v.visitorKey)).size;
    const todayCount = filteredVisits.filter((v) =>
      isSameLocalDay(v.createdAt, now),
    ).length;
    const mobileCount = filteredVisits.filter(
      (v) => v.deviceType === 'mobile' || v.deviceType === 'tablet',
    ).length;
    const desktopCount = filteredVisits.length - mobileCount;
    const publicTotal = visits.filter((v) => !isStudioHost(v.host)).length;
    return {
      total: filteredVisits.length,
      uniqueVisitors,
      todayCount,
      mobileCount,
      desktopCount,
      publicTotal,
    };
  }, [filteredVisits, visits]);

  const handleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInOwnerWithGoogle();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Impossible de lancer la connexion Google.';
      setAuthError(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    await signOutOwner();
  };

  const handleDeleteVisit = async (visitId: string) => {
    const docPath = `site_visits/${visitId}`;
    setDeletingId(visitId);
    try {
      await deleteDoc(doc(db, 'site_visits', visitId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    } finally {
      setDeletingId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Vérification de votre session Studio…
      </div>
    );
  }

  if (!user || !isOwner) {
    return (
      <section className="max-w-xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              Visiteurs du site — Accès Studio privé
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Cet onglet est visible uniquement dans AI Studio et protégé pour
              votre compte propriétaire ({OWNER_EMAIL}). Les visiteurs du site
              public ne le voient jamais.
            </p>
          </div>
        </div>

        {user && !isOwner && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-sm text-amber-800 dark:text-amber-200">
            Compte connecté actuel : <strong>{user.email ?? 'inconnu'}</strong>.
            Connectez-vous avec <strong>{OWNER_EMAIL}</strong> pour consulter les
            visiteurs.
          </div>
        )}

        {authError && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-sm text-red-700 dark:text-red-300">
            {authError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSignIn}
            disabled={authLoading}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            {authLoading
              ? 'Connexion en cours…'
              : 'Se connecter avec Google (Propriétaire)'}
          </button>

          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Changer de compte
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                Visiteurs Nexora
              </h1>
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                Studio uniquement • En direct
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Journal anonyme sans données personnelles • Propriétaire :{' '}
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {user.email}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          Déconnexion
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Visites affichées
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.total}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Visiteurs uniques
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.uniqueVisitors}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Aujourd’hui
          </div>
          <div className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
            {stats.todayCount}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Mobile / Ordinateur
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.mobileCount} / {stats.desktopCount}
          </div>
        </div>
      </div>

      {/* Filters & Info */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
          {(
            [
              {id: 'all', label: `Toutes (${visits.length})`},
              {id: 'public', label: `Site public (${stats.publicTotal})`},
              {
                id: 'studio',
                label: `AI Studio (${visits.length - stats.publicTotal})`,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setHostFilter(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                hostFilter === item.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {stats.publicTotal === 0 && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pensez à envoyer cette mise à jour vers GitHub pour enregistrer les
            visiteurs du site public.
          </p>
        )}
      </div>

      {/* Visits Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {loadingVisits ? (
          <div className="p-8 flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
            Chargement des visites…
          </div>
        ) : filteredVisits.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Aucune visite enregistrée pour ce filtre pour le moment.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/50">
                  <th className="py-3 px-4">Date & heure</th>
                  <th className="py-3 px-4">Site</th>
                  <th className="py-3 px-4">Provenance</th>
                  <th className="py-3 px-4">Appareil</th>
                  <th className="py-3 px-4">Langue & écran</th>
                  <th className="py-3 px-4">Onglet</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredVisits.map((visit) => {
                  const studio = isStudioHost(visit.host);
                  return (
                    <tr
                      key={visit.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-slate-900 dark:text-slate-100">
                        {formatVisitDate(visit.createdAt)}
                        <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                          ID {visit.visitorKey.slice(0, 10)}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Globe
                            className="w-3.5 h-3.5 text-slate-400 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-slate-800 dark:text-slate-200">
                            {visit.host}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              studio
                                ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                : 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                            }`}
                          >
                            {studio ? 'Studio' : 'Public'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {visit.referrerHost === 'direct'
                          ? 'Accès direct'
                          : visit.referrerHost}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                          {visit.deviceType === 'mobile' ? (
                            <Smartphone className="w-3.5 h-3.5 text-blue-500" />
                          ) : visit.deviceType === 'tablet' ? (
                            <Tablet className="w-3.5 h-3.5 text-indigo-500" />
                          ) : (
                            <Laptop className="w-3.5 h-3.5 text-slate-500" />
                          )}
                          <span>
                            {visit.os} • {visit.browser}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400 text-xs">
                        {visit.language} • {visit.screen || '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs font-medium text-slate-700 dark:text-slate-300">
                        {visit.initialTab}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleDeleteVisit(visit.id)}
                          disabled={deletingId === visit.id}
                          aria-label="Supprimer cette ligne"
                          className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
