import { useState, useEffect } from 'react';
import { Check, Layers, X } from 'lucide-react';
import type { Activity, Supplier, SupplierStore } from '../types.ts';
import { ActivityIcon } from '../utils/icons.tsx';

interface MultiAddModalProps {
  open: boolean;
  activities: Activity[];
  store: SupplierStore;
  initialSupplier: Supplier | null;
  preselectedActivityIds: string[];
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    contactPerson: string;
    city: string;
    emails: [string, string, string];
    phones: [string, string, string];
    notes: string;
    rating: number;
    isFavorite: boolean;
    activityIds: string[];
  }) => Promise<void>;
}

export function MultiAddModal({
  open,
  activities,
  store,
  initialSupplier,
  preselectedActivityIds,
  onClose,
  onSubmit,
}: MultiAddModalProps) {
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [city, setCity] = useState('');
  const [email1, setEmail1] = useState('');
  const [email2, setEmail2] = useState('');
  const [email3, setEmail3] = useState('');
  const [phone1, setPhone1] = useState('');
  const [phone2, setPhone2] = useState('');
  const [phone3, setPhone3] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(initialSupplier?.name || '');
      setContactPerson(initialSupplier?.contactPerson || '');
      setCity(initialSupplier?.city || '');
      setEmail1(initialSupplier?.emails[0] || '');
      setEmail2(initialSupplier?.emails[1] || '');
      setEmail3(initialSupplier?.emails[2] || '');
      setPhone1(initialSupplier?.phones[0] || '');
      setPhone2(initialSupplier?.phones[1] || '');
      setPhone3(initialSupplier?.phones[2] || '');
      setNotes(initialSupplier?.notes || '');
      setSelectedIds(preselectedActivityIds);
      setSaving(false);
    }
  }, [open, initialSupplier, preselectedActivityIds]);

  if (!open) return null;

  function toggleId(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || selectedIds.length === 0) return;
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        contactPerson: contactPerson.trim(),
        city: city.trim(),
        emails: [email1.trim(), email2.trim(), email3.trim()],
        phones: [phone1.trim(), phone2.trim(), phone3.trim()],
        notes: notes.trim(),
        rating: initialSupplier?.rating || 5,
        isFavorite: Boolean(initialSupplier?.isFavorite),
        activityIds: selectedIds,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-2xl rounded-xl bg-white border border-slate-200 p-6 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Ajouter à plusieurs cartes d’activité
              </h3>
              <p className="text-xs text-slate-500">
                Renseignez le fournisseur puis cochez les catégories cibles.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nom de l’entreprise *"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
            />
            <input
              type="text"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="Interlocuteur"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
            />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ville / Wilaya"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="email"
              value={email1}
              onChange={(e) => setEmail1(e.target.value)}
              placeholder="Email 1"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
            />
            <input
              type="email"
              value={email2}
              onChange={(e) => setEmail2(e.target.value)}
              placeholder="Email 2"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
            />
            <input
              type="email"
              value={email3}
              onChange={(e) => setEmail3(e.target.value)}
              placeholder="Email 3"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="tel"
              value={phone1}
              onChange={(e) => setPhone1(e.target.value)}
              placeholder="Téléphone 1"
              className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
            />
            <input
              type="tel"
              value={phone2}
              onChange={(e) => setPhone2(e.target.value)}
              placeholder="Téléphone 2"
              className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
            />
            <input
              type="tel"
              value={phone3}
              onChange={(e) => setPhone3(e.target.value)}
              placeholder="Téléphone 3"
              className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-600">
                Cartes sélectionnées : <span className="font-mono">{selectedIds.length}</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedIds(activities.map((a) => a.id))}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                >
                  Tout sélectionner
                </button>
                <span className="text-slate-300">·</span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Aucun
                </button>
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
              {activities.map((act) => {
                const checked = selectedIds.includes(act.id);
                const count = (store[act.id] || []).length;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => toggleId(act.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left text-sm transition-colors ${
                      checked ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                      <ActivityIcon name={act.icon} className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate text-slate-800 font-medium">{act.name}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-400 pl-2">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim() || selectedIds.length === 0}
              className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
            >
              {saving ? 'Enregistrement...' : 'Ajouter aux cartes cochées'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
