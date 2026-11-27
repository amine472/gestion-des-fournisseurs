import {
  BookOpen,
  Download,
  FileCode2,
  KeyRound,
  LayoutGrid,
  Plus,
  Star,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Activity, SupplierStore, WorkspaceView } from '../types.ts';
import { ActivityIcon } from '../utils/icons.tsx';

interface SidebarProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  activities: Activity[];
  store: SupplierStore;
  onOpenActivity: (activityId: string) => void;
  onAddActivity: () => void;
  onOpenPasswordSettings: () => void;
  onPurgeAll: () => void;
  onDownloadHtml: () => void;
  muted: boolean;
  onToggleMute: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeView,
  onSelectView,
  activities,
  store,
  onOpenActivity,
  onAddActivity,
  onOpenPasswordSettings,
  onPurgeAll,
  onDownloadHtml,
  muted,
  onToggleMute,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const favoritesCount = activities.reduce(
    (sum, a) => sum + (store[a.id] || []).filter((s) => s.isFavorite).length,
    0
  );

  const totalSuppliers = activities.reduce((sum, a) => sum + (store[a.id] || []).length, 0);

  const navItems: { id: WorkspaceView; label: string; icon: typeof LayoutGrid; count?: number }[] = [
    { id: 'activities', label: 'Activités', icon: LayoutGrid, count: activities.length },
    { id: 'directory', label: 'Répertoire global', icon: BookOpen, count: totalSuppliers },
    { id: 'favorites', label: 'Favoris', icon: Star, count: favoritesCount },
    { id: 'exports', label: 'Exports & Fichier HTML', icon: Download },
  ];

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-[264px] shrink-0">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
          Annuaire Fournisseurs
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          aria-label="Fermer le menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 space-y-1 border-b border-slate-200">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span className="font-mono text-xs tabular-nums text-slate-500">{item.count}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <span className="text-xs font-semibold text-slate-500">Catégories</span>
        <button
          type="button"
          onClick={onAddActivity}
          className="text-xs font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          Nouvelle
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-0.5">
        {activities.map((act) => {
          const count = (store[act.id] || []).length;
          return (
            <button
              key={act.id}
              type="button"
              onClick={() => {
                onOpenActivity(act.id);
                onCloseMobile();
              }}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors text-left"
            >
              <span className="flex items-center gap-2 min-w-0">
                <ActivityIcon name={act.icon} className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{act.name}</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-400 pl-2 shrink-0">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="p-3 border-t border-slate-200 space-y-1.5">
        <button
          type="button"
          onClick={onDownloadHtml}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition-colors"
        >
          <FileCode2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Télécharger en fichier HTML</span>
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenPasswordSettings}
            className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
            title="Gérer le mot de passe administrateur"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Sécurité</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            title={muted ? 'Activer les sons' : 'Couper les sons'}
            aria-label={muted ? 'Activer les sons' : 'Couper les sons'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onPurgeAll}
            className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
            title="Tout supprimer"
            aria-label="Tout supprimer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
