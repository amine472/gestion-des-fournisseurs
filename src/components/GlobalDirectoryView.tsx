import { useState, useMemo } from 'react';
import { Copy, Info, Search, Star, Trash2 } from 'lucide-react';
import type { Activity, Supplier, SupplierStore } from '../types.ts';

interface GlobalDirectoryViewProps {
  title: string;
  subtitle: string;
  onlyFavorites?: boolean;
  activities: Activity[];
  store: SupplierStore;
  onOpenDetail: (activity: Activity, supplier: Supplier) => void;
  onToggleFavorite: (activityId: string, supplier: Supplier) => void;
  onDeleteSupplier: (activityId: string, supplier: Supplier) => void;
  onCopyText: (text: string, label: string) => void;
}

export function GlobalDirectoryView({
  title,
  subtitle,
  onlyFavorites = false,
  activities,
  store,
  onOpenDetail,
  onToggleFavorite,
  onDeleteSupplier,
  onCopyText,
}: GlobalDirectoryViewProps) {
  const [filterText, setFilterText] = useState('');
  const [selectedActivity, setSelectedActivity] = useState('all');
  const [sortBy, setSortBy] = useState<'name' | 'rating' | 'city'>('name');

  const rows = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const list: { activity: Activity; supplier: Supplier }[] = [];

    for (const act of activities) {
      if (selectedActivity !== 'all' && act.id !== selectedActivity) continue;
      for (const sup of store[act.id] || []) {
        if (onlyFavorites && !sup.isFavorite) continue;
        if (q) {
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
          if (!hay.includes(q)) continue;
        }
        list.push({ activity: act, supplier: sup });
      }
    }

    list.sort((a, b) => {
      if (sortBy === 'rating') {
        return (b.supplier.rating || 0) - (a.supplier.rating || 0);
      }
      if (sortBy === 'city') {
        return (a.supplier.city || '').localeCompare(b.supplier.city || '', 'fr');
      }
      return a.supplier.name.localeCompare(b.supplier.name, 'fr');
    });

    return list;
  }, [activities, store, filterText, selectedActivity, sortBy, onlyFavorites]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500">
          {rows.length} fournisseur(s) affiché(s)
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filtrer par entreprise, ville, email ou téléphone..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={selectedActivity}
          onChange={(e) => setSelectedActivity(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-indigo-500"
          aria-label="Filtrer par activité"
        >
          <option value="all">Toutes les activités</option>
          {activities.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setSortBy('name')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              sortBy === 'name' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Nom
          </button>
          <button
            type="button"
            onClick={() => setSortBy('city')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              sortBy === 'city' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Ville
          </button>
          <button
            type="button"
            onClick={() => setSortBy('rating')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              sortBy === 'rating' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Note
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            {onlyFavorites
              ? 'Aucun fournisseur favori pour le moment.'
              : 'Aucun fournisseur ne correspond à votre recherche.'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {onlyFavorites
              ? 'Cliquez sur l’étoile d’un fournisseur pour l’ajouter aux favoris.'
              : 'Modifiez vos critères de filtrage ou ajoutez un nouveau fournisseur.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[860px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4 w-10">Fav.</th>
                  <th className="py-3 px-4">Entreprise</th>
                  <th className="py-3 px-4">Activité</th>
                  <th className="py-3 px-4">Ville</th>
                  <th className="py-3 px-4">Email principal</th>
                  <th className="py-3 px-4">Téléphone</th>
                  <th className="py-3 px-4 text-right">Note</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {rows.map(({ activity, supplier }) => {
                  const primaryEmail = supplier.emails.find(Boolean) || '—';
                  const primaryPhone = supplier.phones.find(Boolean) || '—';
                  return (
                    <tr
                      key={`${activity.id}_${supplier.id}`}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(activity.id, supplier)}
                          className={`p-1 rounded ${
                            supplier.isFavorite
                              ? 'text-amber-500'
                              : 'text-slate-300 hover:text-amber-400'
                          }`}
                          title="Favori"
                        >
                          <Star
                            className={`w-4 h-4 ${supplier.isFavorite ? 'fill-amber-400' : ''}`}
                          />
                        </button>
                      </td>
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(activity, supplier)}
                          className="font-semibold text-slate-900 hover:text-indigo-600 inline-flex items-center gap-1.5 text-left"
                        >
                          <span>{supplier.name}</span>
                          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </button>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">{activity.name}</td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {supplier.city || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 truncate max-w-[220px]">
                        {primaryEmail}
                      </td>
                      <td className="py-2.5 px-4 text-xs font-mono tabular-nums text-slate-600">
                        {primaryPhone}
                      </td>
                      <td className="py-2.5 px-4 text-right text-xs font-mono tabular-nums text-slate-700">
                        {supplier.rating || 5}/5
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              onCopyText(
                                [...supplier.emails, ...supplier.phones].filter(Boolean).join(', '),
                                'Coordonnées copiées'
                              )
                            }
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                            title="Copier les coordonnées"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSupplier(activity.id, supplier)}
                            className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
