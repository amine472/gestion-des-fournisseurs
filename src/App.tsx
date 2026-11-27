import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileCode2,
  Info,
  Layers,
  Menu,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Activity, AuthStatus, ServerState, Supplier, SupplierStore, WorkspaceView } from './types.ts';
import { Sidebar } from './components/Sidebar.tsx';
import { ActivityModal } from './components/ActivityModal.tsx';
import { SupplierDetailModal } from './components/SupplierDetailModal.tsx';
import { MultiAddModal } from './components/MultiAddModal.tsx';
import { PasswordModal } from './components/PasswordModal.tsx';
import { ActivityFormModal } from './components/ActivityFormModal.tsx';
import { GlobalDirectoryView } from './components/GlobalDirectoryView.tsx';
import { ExportsView } from './components/ExportsView.tsx';
import { ActivityIcon } from './utils/icons.tsx';
import { isAudioMuted, playClickSound, playHoverSound, setAudioMuted } from './utils/audio.ts';

interface PendingPasswordAction {
  mode: 'verify' | 'change' | 'setup';
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onExecute: (password: string) => Promise<void>;
}

interface ToastState {
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function App() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [store, setStore] = useState<SupplierStore>({});
  const [authStatus, setAuthStatus] = useState<AuthStatus>({ configured: false, envControlled: false });
  const [loading, setLoading] = useState(true);

  const [activeView, setActiveView] = useState<WorkspaceView>('activities');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [muted, setMuted] = useState(() => isAudioMuted());

  const [openActivityId, setOpenActivityId] = useState<string | null>(null);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [detailTarget, setDetailTarget] = useState<{ activity: Activity; supplier: Supplier } | null>(null);
  const [multiAddState, setMultiAddState] = useState<{
    open: boolean;
    supplier: Supplier | null;
    preselectedIds: string[];
  }>({ open: false, supplier: null, preselectedIds: [] });
  const [activityFormOpen, setActivityFormOpen] = useState(false);
  const [passwordAction, setPasswordAction] = useState<PendingPasswordAction | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const versionRef = useRef<number>(0);
  const syncInFlightRef = useRef<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  const applyServerState = useCallback((state: ServerState) => {
    versionRef.current = state.version;
    setActivities(state.activities);
    setStore(state.store);
    setAuthStatus(state.auth);
  }, []);

  // Chargement initial depuis le backend
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/state', { cache: 'no-store' });
        if (res.ok && active) {
          const data = (await res.json()) as ServerState;
          applyServerState(data);
        }
      } catch {
        if (active) showToast('Impossible de joindre le serveur.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [applyServerState, showToast]);

  // Désactivation totale du clic droit sur toute la page (aucun effet)
  useEffect(() => {
    const blockContextMenu = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      return false;
    };
    window.addEventListener('contextmenu', blockContextMenu, { capture: true });
    document.addEventListener('contextmenu', blockContextMenu, { capture: true });
    return () => {
      window.removeEventListener('contextmenu', blockContextMenu, { capture: true });
      document.removeEventListener('contextmenu', blockContextMenu, { capture: true });
    };
  }, []);

  // Exécution silencieuse toutes les 100 millisecondes (0.1 s) sans que l'utilisateur ne le remarque
  useEffect(() => {
    let mounted = true;
    const intervalId = window.setInterval(() => {
      if (!mounted) return;
      const currentNow = new Date();
      setNow((prev) => (prev.getSeconds() !== currentNow.getSeconds() ? currentNow : prev));

      if (syncInFlightRef.current) return;
      syncInFlightRef.current = true;

      fetch(`/api/sync?v=${versionRef.current}`, { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { changed?: boolean; version?: number; state?: ServerState } | null) => {
          if (!mounted || !data) return;
          if (data.changed && data.state) {
            applyServerState(data.state);
          } else if (typeof data.version === 'number') {
            versionRef.current = data.version;
          }
        })
        .catch(() => {
          // Silencieux en arrière-plan
        })
        .finally(() => {
          syncInFlightRef.current = false;
        });
    }, 100);

    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, [applyServerState]);

  const stats = useMemo(() => {
    let suppliers = 0;
    let emails = 0;
    let phones = 0;
    let favorites = 0;
    for (const act of activities) {
      const list = store[act.id] || [];
      suppliers += list.length;
      for (const s of list) {
        emails += s.emails.filter((e) => e && e.trim()).length;
        phones += s.phones.filter((p) => p && p.trim()).length;
        if (s.isFavorite) favorites += 1;
      }
    }
    return { activities: activities.length, suppliers, emails, phones, favorites };
  }, [activities, store]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const matches: { activity: Activity; supplier: Supplier }[] = [];
    for (const act of activities) {
      for (const sup of store[act.id] || []) {
        const hay = [
          sup.name,
          sup.city || '',
          sup.contactPerson || '',
          act.name,
          ...sup.emails,
          ...sup.phones,
        ]
          .join(' ')
          .toLowerCase();
        if (hay.includes(q)) {
          matches.push({ activity: act, supplier: sup });
        }
      }
    }
    return matches;
  }, [activities, store, searchQuery]);

  const currentActivity = useMemo(
    () => activities.find((a) => a.id === openActivityId) || null,
    [activities, openActivityId]
  );

  const currentSuppliers = useMemo(
    () => (openActivityId ? store[openActivityId] || [] : []),
    [store, openActivityId]
  );

  const handleCopyText = useCallback(
    (text: string, label: string) => {
      if (!text.trim()) {
        showToast('Aucune donnée à copier.', 'info');
        return;
      }
      navigator.clipboard
        .writeText(text)
        .then(() => showToast(label, 'success'))
        .catch(() => showToast('Échec de la copie.', 'error'));
    },
    [showToast]
  );

  async function handleCreateActivity(name: string, icon: string) {
    const res = await fetch('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, icon }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Impossible de créer l’activité.', 'error');
      return;
    }
    if (data.state) applyServerState(data.state);
    showToast('Activité ajoutée.', 'success');
  }

  function handleRequestDeleteActivity(act: Activity) {
    const count = (store[act.id] || []).length;
    setPasswordAction({
      mode: 'verify',
      title: 'Supprimer la carte d’activité',
      description: `Saisissez votre mot de passe pour supprimer "${act.name}" et ses ${count} fournisseur(s).`,
      confirmLabel: 'Supprimer la carte',
      danger: true,
      onExecute: async (pwd) => {
        const res = await fetch(`/api/activities/${encodeURIComponent(act.id)}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: pwd }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Suppression refusée.', 'error');
          return;
        }
        if (openActivityId === act.id) setOpenActivityId(null);
        if (data.state) applyServerState(data.state);
        setPasswordAction(null);
        showToast(`Activité "${act.name}" supprimée.`, 'success');
      },
    });
  }

  async function handleAddSupplier(activityId: string, payload: Omit<Supplier, 'id' | 'updatedAt'>) {
    const res = await fetch(`/api/activities/${encodeURIComponent(activityId)}/suppliers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Erreur lors de l’ajout.', 'error');
      return;
    }
    if (data.state) applyServerState(data.state);
    showToast('Fournisseur ajouté.', 'success');
  }

  async function handleUpdateSupplier(
    activityId: string,
    supplierId: string,
    payload: Partial<Supplier>
  ) {
    const res = await fetch(
      `/api/activities/${encodeURIComponent(activityId)}/suppliers/${encodeURIComponent(supplierId)}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Erreur lors de la mise à jour.', 'error');
      return;
    }
    if (data.state) applyServerState(data.state);
    showToast('Fournisseur mis à jour.', 'info');
  }

  function handleRequestDeleteSupplier(activityId: string, supplier: Supplier) {
    setPasswordAction({
      mode: 'verify',
      title: 'Supprimer le fournisseur',
      description: `Saisissez votre mot de passe pour supprimer "${supplier.name}" de cette carte.`,
      confirmLabel: 'Supprimer',
      danger: true,
      onExecute: async (pwd) => {
        const res = await fetch(
          `/api/activities/${encodeURIComponent(activityId)}/suppliers/${encodeURIComponent(supplier.id)}`,
          {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: pwd }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Suppression refusée.', 'error');
          return;
        }
        if (data.state) applyServerState(data.state);
        setPasswordAction(null);
        showToast('Fournisseur supprimé.', 'success');
      },
    });
  }

  function handleRequestDeleteAllInActivity(act: Activity) {
    setPasswordAction({
      mode: 'verify',
      title: 'Vider la carte d’activité',
      description: `Supprimer tous les fournisseurs de "${act.name}" ? Cette action est irréversible.`,
      confirmLabel: 'Tout supprimer',
      danger: true,
      onExecute: async (pwd) => {
        const res = await fetch(`/api/activities/${encodeURIComponent(act.id)}/suppliers`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: pwd }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Suppression refusée.', 'error');
          return;
        }
        if (data.state) applyServerState(data.state);
        setPasswordAction(null);
        showToast(`Tous les fournisseurs de "${act.name}" ont été supprimés.`, 'success');
      },
    });
  }

  function handlePurgeEverywhere(supplierName: string) {
    setPasswordAction({
      mode: 'verify',
      title: 'Suppression globale du fournisseur',
      description: `Supprimer définitivement "${supplierName}" de toutes les cartes d’activité ?`,
      confirmLabel: 'Supprimer partout',
      danger: true,
      onExecute: async (pwd) => {
        const res = await fetch('/api/suppliers/purge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: supplierName, password: pwd }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Suppression refusée.', 'error');
          return;
        }
        if (data.state) applyServerState(data.state);
        setPasswordAction(null);
        showToast(`"${supplierName}" supprimé partout (${data.removed} occurrence(s)).`, 'success');
      },
    });
  }

  function handlePurgeAll() {
    if (stats.suppliers === 0) {
      showToast('Aucun fournisseur à supprimer.', 'info');
      return;
    }
    setPasswordAction({
      mode: 'verify',
      title: 'Réinitialisation complète',
      description: `Vous allez supprimer les ${stats.suppliers} fournisseur(s) de toutes les cartes. Saisissez votre mot de passe pour confirmer.`,
      confirmLabel: 'Tout supprimer',
      danger: true,
      onExecute: async (pwd) => {
        const res = await fetch('/api/purge-all', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: pwd }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Opération refusée.', 'error');
          return;
        }
        if (data.state) applyServerState(data.state);
        setPasswordAction(null);
        showToast('Toutes les données fournisseurs ont été supprimées.', 'success');
      },
    });
  }

  async function handleMultiAddSubmit(payload: {
    name: string;
    contactPerson: string;
    city: string;
    emails: [string, string, string];
    phones: [string, string, string];
    notes: string;
    rating: number;
    isFavorite: boolean;
    activityIds: string[];
  }) {
    const res = await fetch('/api/suppliers/multi-add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Erreur lors de l’ajout multiple.', 'error');
      return;
    }
    if (data.state) applyServerState(data.state);
    if (data.addedCount > 0) {
      showToast(`Fournisseur ajouté à ${data.addedCount} carte(s).`, 'success');
    } else {
      showToast('Ce fournisseur figure déjà dans les cartes sélectionnées.', 'info');
    }
  }

  function handleOpenPasswordSettings() {
    setPasswordAction({
      mode: authStatus.configured ? 'change' : 'setup',
      title: 'Sécurité administrateur',
      description: 'Modifiez le mot de passe utilisé pour autoriser les suppressions.',
      confirmLabel: 'Mettre à jour',
      danger: false,
      onExecute: async () => {
        setPasswordAction(null);
      },
    });
  }

  function handleDownloadHtml() {
    const link = document.createElement('a');
    link.href = '/api/export/html';
    link.download = 'Gestion_Fournisseurs_Unique.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Fichier HTML unique téléchargé.', 'success');
  }

  async function handleImportJson(file: File) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Fichier JSON invalide.', 'error');
        return;
      }
      if (data.state) applyServerState(data.state);
      showToast('Sauvegarde restaurée avec succès.', 'success');
    } catch {
      showToast('Impossible de lire le fichier JSON.', 'error');
    }
  }

  function handleToggleMute() {
    const next = !muted;
    setAudioMuted(next);
    setMuted(next);
    showToast(next ? 'Effets sonores désactivés.' : 'Effets sonores activés.', 'info');
  }

  const formattedTime = now.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const formattedDate = now.toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const viewBreadcrumb =
    activeView === 'activities'
      ? 'Tableau de bord / Activités'
      : activeView === 'directory'
        ? 'Tableau de bord / Répertoire global'
        : activeView === 'favorites'
          ? 'Tableau de bord / Favoris'
          : 'Tableau de bord / Exports & HTML unique';

  return (
    <div
      className="min-h-screen flex bg-slate-50 text-slate-900"
      onContextMenu={(e) => e.preventDefault()}
    >
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        activities={activities}
        store={store}
        onOpenActivity={(id) => {
          playClickSound();
          setOpenActivityId(id);
        }}
        onAddActivity={() => setActivityFormOpen(true)}
        onOpenPasswordSettings={handleOpenPasswordSettings}
        onPurgeAll={handlePurgeAll}
        onDownloadHtml={handleDownloadHtml}
        muted={muted}
        onToggleMute={handleToggleMute}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-slate-600 whitespace-nowrap">
              {viewBreadcrumb}
            </span>
          </div>

          <div className="relative flex-1 max-w-md hidden sm:block">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un fournisseur, email, téléphone ou ville..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-indigo-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Effacer la recherche"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() =>
                setMultiAddState({
                  open: true,
                  supplier: null,
                  preselectedIds: activities.slice(0, 1).map((a) => a.id),
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Layers className="w-4 h-4" />
              <span>Ajout multi-cartes</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full mx-auto space-y-6">
          <div className="sm:hidden relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un fournisseur..."
              className="w-full pl-9 pr-8 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
            />
          </div>

          {searchQuery.trim() && (
            <section className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">
                  Résultats de recherche ({searchResults.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Fermer
                </button>
              </div>
              {searchResults.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Aucun fournisseur trouvé pour « {searchQuery} ».
                </p>
              ) : (
                <div className="divide-y divide-slate-100 mt-1">
                  {searchResults.slice(0, 12).map(({ activity, supplier }) => (
                    <div
                      key={`${activity.id}_${supplier.id}`}
                      className="py-2.5 flex items-center justify-between gap-3 flex-wrap"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {supplier.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {activity.name}
                          {supplier.city ? ` · ${supplier.city}` : ''}
                          {supplier.emails[0] ? ` · ${supplier.emails[0]}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailTarget({ activity, supplier })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"
                        >
                          <Info className="w-3.5 h-3.5" />
                          Détails
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePurgeEverywhere(supplier.name)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                          title="Supprimer partout"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeView === 'activities' && (
            <>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                    Gestion des Fournisseurs
                  </h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Organisez vos partenaires par secteur d’activité, centralisez les coordonnées et
                    exportez vos listes en un clic.
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <div className="font-mono text-lg font-bold tabular-nums text-indigo-600">
                      {formattedTime}
                    </div>
                    <div className="text-xs text-slate-500 capitalize">{formattedDate}</div>
                  </div>
                </div>
              </div>

              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
                  <div className="text-xs font-medium text-slate-500">Secteurs d’activité</div>
                  <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 mt-1">
                    {stats.activities}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
                  <div className="text-xs font-medium text-slate-500">Fournisseurs</div>
                  <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 mt-1">
                    {stats.suppliers}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
                  <div className="text-xs font-medium text-slate-500">Adresses email</div>
                  <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 mt-1">
                    {stats.emails}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
                  <div className="text-xs font-medium text-slate-500">Lignes téléphoniques</div>
                  <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 mt-1">
                    {stats.phones}
                  </div>
                </div>
              </section>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Cartes d’activités
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadHtml}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                    Fichier HTML unique
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivityFormOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Nouvelle activité
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {activities.map((act) => {
                    const count = (store[act.id] || []).length;
                    return (
                      <div
                        key={act.id}
                        role="button"
                        tabIndex={0}
                        onMouseEnter={playHoverSound}
                        onClick={() => {
                          playClickSound();
                          setOpenActivityId(act.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            playClickSound();
                            setOpenActivityId(act.id);
                          }
                        }}
                        className="group bg-white border border-slate-200 hover:border-indigo-500 rounded-xl p-4 cursor-pointer transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                            <ActivityIcon name={act.icon} className="w-4 h-4" />
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playClickSound();
                              handleRequestDeleteActivity(act);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Supprimer cette activité"
                            aria-label={`Supprimer ${act.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div>
                          <div className="font-semibold text-sm text-slate-900 leading-snug">
                            {act.name}
                          </div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums mt-1">
                            {count} fournisseur{count > 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {activeView === 'directory' && (
            <GlobalDirectoryView
              title="Répertoire global des fournisseurs"
              subtitle="Consultez, filtrez et triez l’ensemble des partenaires enregistrés dans toutes les activités."
              activities={activities}
              store={store}
              onOpenDetail={(activity, supplier) => setDetailTarget({ activity, supplier })}
              onToggleFavorite={(activityId, supplier) =>
                void handleUpdateSupplier(activityId, supplier.id, {
                  isFavorite: !supplier.isFavorite,
                })
              }
              onDeleteSupplier={handleRequestDeleteSupplier}
              onCopyText={handleCopyText}
            />
          )}

          {activeView === 'favorites' && (
            <GlobalDirectoryView
              title="Fournisseurs favoris & prioritaires"
              subtitle="Accès rapide à vos partenaires privilégiés."
              onlyFavorites
              activities={activities}
              store={store}
              onOpenDetail={(activity, supplier) => setDetailTarget({ activity, supplier })}
              onToggleFavorite={(activityId, supplier) =>
                void handleUpdateSupplier(activityId, supplier.id, {
                  isFavorite: !supplier.isFavorite,
                })
              }
              onDeleteSupplier={handleRequestDeleteSupplier}
              onCopyText={handleCopyText}
            />
          )}

          {activeView === 'exports' && (
            <ExportsView
              activities={activities}
              store={store}
              onDownloadHtml={handleDownloadHtml}
              onImportJson={handleImportJson}
              onOpenPasswordSettings={handleOpenPasswordSettings}
              onToast={showToast}
            />
          )}
        </main>

        <footer className="px-6 py-4 border-t border-slate-200 bg-white text-center text-xs text-slate-500">
          Conçu et développé par <span className="font-semibold text-slate-800">ABDELHAKEM Lamine</span>
        </footer>
      </div>

      <ActivityModal
        open={Boolean(currentActivity)}
        activity={currentActivity}
        suppliers={currentSuppliers}
        editingSupplier={editingSupplier}
        onClearEditing={() => setEditingSupplier(null)}
        onStartEditing={(sup) => setEditingSupplier(sup)}
        onClose={() => {
          setOpenActivityId(null);
          setEditingSupplier(null);
        }}
        onAddSupplier={handleAddSupplier}
        onUpdateSupplier={handleUpdateSupplier}
        onDeleteSupplier={handleRequestDeleteSupplier}
        onDeleteAllActivity={handleRequestDeleteAllInActivity}
        onPurgeEverywhere={handlePurgeEverywhere}
        onOpenDetail={(activity, supplier) => setDetailTarget({ activity, supplier })}
        onOpenMultiAdd={(supplier, activityId) =>
          setMultiAddState({ open: true, supplier, preselectedIds: [activityId] })
        }
        onCopyText={handleCopyText}
        onToast={showToast}
      />

      <SupplierDetailModal
        open={Boolean(detailTarget)}
        activity={detailTarget?.activity || null}
        supplier={detailTarget?.supplier || null}
        onClose={() => setDetailTarget(null)}
        onCopyText={handleCopyText}
        onToggleFavorite={(activityId, supplier) => {
          void handleUpdateSupplier(activityId, supplier.id, {
            isFavorite: !supplier.isFavorite,
          });
          setDetailTarget((prev) =>
            prev
              ? {
                  ...prev,
                  supplier: { ...prev.supplier, isFavorite: !prev.supplier.isFavorite },
                }
              : null
          );
        }}
        onEditSupplier={(activityId, supplier) => {
          setOpenActivityId(activityId);
          setEditingSupplier(supplier);
        }}
        onMultiAdd={(supplier, activityId) =>
          setMultiAddState({ open: true, supplier, preselectedIds: [activityId] })
        }
        onPurgeEverywhere={handlePurgeEverywhere}
      />

      <MultiAddModal
        open={multiAddState.open}
        activities={activities}
        store={store}
        initialSupplier={multiAddState.supplier}
        preselectedActivityIds={multiAddState.preselectedIds}
        onClose={() => setMultiAddState({ open: false, supplier: null, preselectedIds: [] })}
        onSubmit={handleMultiAddSubmit}
      />

      <ActivityFormModal
        open={activityFormOpen}
        onClose={() => setActivityFormOpen(false)}
        onCreate={handleCreateActivity}
      />

      <PasswordModal
        open={Boolean(passwordAction)}
        mode={passwordAction?.mode || 'verify'}
        title={passwordAction?.title || 'Confirmation'}
        description={passwordAction?.description || ''}
        confirmLabel={passwordAction?.confirmLabel}
        danger={passwordAction?.danger}
        authStatus={authStatus}
        onClose={() => setPasswordAction(null)}
        onVerified={async (pwd) => {
          if (passwordAction) {
            await passwordAction.onExecute(pwd);
          }
        }}
        onSetupSuccess={() => setAuthStatus((prev) => ({ ...prev, configured: true }))}
        onToast={showToast}
      />

      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-medium text-white shadow-lg ${
            toast.type === 'error'
              ? 'bg-red-600'
              : toast.type === 'info'
                ? 'bg-slate-900'
                : 'bg-emerald-600'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
