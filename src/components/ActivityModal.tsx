import { useState, useEffect } from 'react';
import {
  Copy,
  FileSpreadsheet,
  FileText,
  Info,
  Layers,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { Activity, Supplier } from '../types.ts';
import { ActivityIcon } from '../utils/icons.tsx';
import { exportActivityExcel, exportActivityPdf, exportActivityWord } from '../utils/exports.ts';

interface ActivityModalProps {
  open: boolean;
  activity: Activity | null;
  suppliers: Supplier[];
  editingSupplier: Supplier | null;
  onClearEditing: () => void;
  onStartEditing: (supplier: Supplier) => void;
  onClose: () => void;
  onAddSupplier: (activityId: string, data: Omit<Supplier, 'id' | 'updatedAt'>) => Promise<void>;
  onUpdateSupplier: (
    activityId: string,
    supplierId: string,
    data: Partial<Supplier>
  ) => Promise<void>;
  onDeleteSupplier: (activityId: string, supplier: Supplier) => void;
  onDeleteAllActivity: (activity: Activity) => void;
  onPurgeEverywhere: (supplierName: string) => void;
  onOpenDetail: (activity: Activity, supplier: Supplier) => void;
  onOpenMultiAdd: (supplier: Supplier | null, activityId: string) => void;
  onCopyText: (text: string, label: string) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ActivityModal({
  open,
  activity,
  suppliers,
  editingSupplier,
  onClearEditing,
  onStartEditing,
  onClose,
  onAddSupplier,
  onUpdateSupplier,
  onDeleteSupplier,
  onDeleteAllActivity,
  onPurgeEverywhere,
  onOpenDetail,
  onOpenMultiAdd,
  onCopyText,
  onToast,
}: ActivityModalProps) {
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [city, setCity] = useState('');
  const [email1, setEmail1] = useState('');
  const [email2, setEmail2] = useState('');
  const [email3, setEmail3] = useState('');
  const [phone1, setPhone1] = useState('');
  const [phone2, setPhone2] = useState('');
  const [phone3, setPhone3] = useState('');
  const [rating, setRating] = useState(5);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingSupplier) {
      setName(editingSupplier.name);
      setContactPerson(editingSupplier.contactPerson || '');
      setCity(editingSupplier.city || '');
      setEmail1(editingSupplier.emails[0] || '');
      setEmail2(editingSupplier.emails[1] || '');
      setEmail3(editingSupplier.emails[2] || '');
      setPhone1(editingSupplier.phones[0] || '');
      setPhone2(editingSupplier.phones[1] || '');
      setPhone3(editingSupplier.phones[2] || '');
      setRating(editingSupplier.rating || 5);
      setNotes(editingSupplier.notes || '');
    } else {
      setName('');
      setContactPerson('');
      setCity('');
      setEmail1('');
      setEmail2('');
      setEmail3('');
      setPhone1('');
      setPhone2('');
      setPhone3('');
      setRating(5);
      setNotes('');
    }
  }, [editingSupplier, activity?.id, open]);

  if (!open || !activity) return null;

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activity) return;
    if (!name.trim()) {
      onToast('Veuillez saisir le nom de l’entreprise.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        contactPerson: contactPerson.trim(),
        city: city.trim(),
        emails: [email1.trim(), email2.trim(), email3.trim()] as [string, string, string],
        phones: [phone1.trim(), phone2.trim(), phone3.trim()] as [string, string, string],
        rating,
        notes: notes.trim(),
        isFavorite: editingSupplier?.isFavorite || false,
      };
      if (editingSupplier) {
        await onUpdateSupplier(activity.id, editingSupplier.id, payload);
        onClearEditing();
      } else {
        await onAddSupplier(activity.id, payload);
        setName('');
        setContactPerson('');
        setCity('');
        setEmail1('');
        setEmail2('');
        setEmail3('');
        setPhone1('');
        setPhone2('');
        setPhone3('');
        setRating(5);
        setNotes('');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopyAll() {
    if (!activity) return;
    if (suppliers.length === 0) {
      onToast('Aucun fournisseur à copier.', 'info');
      return;
    }
    const text =
      `Activité : ${activity.name}\n\n` +
      suppliers
        .map((s) => {
          const emails = s.emails.filter(Boolean).join(', ');
          const phones = s.phones.filter(Boolean).join(', ');
          return `Entreprise : ${s.name}${s.city ? ` (${s.city})` : ''}\nEmails : ${emails || '—'}\nTéléphones : ${phones || '—'}`;
        })
        .join('\n\n');
    onCopyText(text, 'Liste complète copiée');
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-3 sm:p-5">
      <div className="w-full max-w-6xl rounded-xl bg-white border border-slate-200 shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <ActivityIcon name={activity.icon} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-slate-900 truncate">
                {activity.name}
              </h2>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {suppliers.length} fournisseur(s) enregistré(s)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
            Fermer
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {suppliers.length === 0 ? (
            <div className="border border-dashed border-slate-300 rounded-xl p-10 text-center bg-slate-50/70">
              <p className="text-sm font-medium text-slate-700">
                Aucun fournisseur enregistré dans cette activité.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Utilisez le formulaire ci-dessous pour ajouter votre premier fournisseur.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4 w-10">Fav.</th>
                    <th className="py-3 px-4">Entreprise</th>
                    <th className="py-3 px-4">Ville</th>
                    <th className="py-3 px-4">Emails</th>
                    <th className="py-3 px-4">Téléphones</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {suppliers.map((sup) => {
                    const validEmails = sup.emails.filter(Boolean);
                    const validPhones = sup.phones.filter(Boolean);
                    return (
                      <tr key={sup.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-4">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSupplier(activity.id, sup.id, {
                                isFavorite: !sup.isFavorite,
                              })
                            }
                            className={`p-1 rounded ${
                              sup.isFavorite
                                ? 'text-amber-500'
                                : 'text-slate-300 hover:text-amber-400'
                            }`}
                            title="Basculer favori"
                          >
                            <Star
                              className={`w-4 h-4 ${sup.isFavorite ? 'fill-amber-400' : ''}`}
                            />
                          </button>
                        </td>
                        <td className="py-2.5 px-4">
                          <button
                            type="button"
                            onClick={() => onOpenDetail(activity, sup)}
                            className="font-semibold text-slate-900 hover:text-indigo-600 inline-flex items-center gap-1.5 text-left"
                          >
                            <span>{sup.name}</span>
                            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          </button>
                          {sup.contactPerson && (
                            <div className="text-xs text-slate-500 mt-0.5">{sup.contactPerson}</div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600">
                          {sup.city || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 space-y-0.5">
                          {validEmails.length > 0
                            ? validEmails.map((em, idx) => (
                                <div key={idx} className="truncate max-w-[230px]">
                                  {em}
                                </div>
                              ))
                            : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-xs font-mono tabular-nums text-slate-600 space-y-0.5">
                          {validPhones.length > 0
                            ? validPhones.map((ph, idx) => <div key={idx}>{ph}</div>)
                            : '—'}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                onCopyText(
                                  [...validEmails, ...validPhones].join(', '),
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
                              onClick={() => onStartEditing(sup)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                              title="Modifier"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenMultiAdd(sup, activity.id)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                              title="Ajouter à d’autres cartes"
                            >
                              <Layers className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSupplier(activity.id, sup)}
                              className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50"
                              title="Supprimer de cette carte"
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
          )}

          <form
            onSubmit={handleFormSubmit}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingSupplier
                  ? `Modifier : ${editingSupplier.name}`
                  : 'Ajouter un nouveau fournisseur'}
              </h3>
              {editingSupplier && (
                <button
                  type="button"
                  onClick={onClearEditing}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Annuler la modification
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nom de l’entreprise *"
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Nom de l’interlocuteur"
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Ville / Wilaya"
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                aria-label="Évaluation"
              >
                <option value={5}>Évaluation : 5 / 5</option>
                <option value={4}>Évaluation : 4 / 5</option>
                <option value={3}>Évaluation : 3 / 5</option>
                <option value={2}>Évaluation : 2 / 5</option>
                <option value={1}>Évaluation : 1 / 5</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="email"
                value={email1}
                onChange={(e) => setEmail1(e.target.value)}
                placeholder="Email 1"
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
              <input
                type="email"
                value={email2}
                onChange={(e) => setEmail2(e.target.value)}
                placeholder="Email 2"
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
              <input
                type="email"
                value={email3}
                onChange={(e) => setEmail3(e.target.value)}
                placeholder="Email 3"
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="tel"
                value={phone1}
                onChange={(e) => setPhone1(e.target.value)}
                placeholder="Téléphone 1"
                className="px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
              <input
                type="tel"
                value={phone2}
                onChange={(e) => setPhone2(e.target.value)}
                placeholder="Téléphone 2"
                className="px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
              <input
                type="tel"
                value={phone3}
                onChange={(e) => setPhone3(e.target.value)}
                placeholder="Téléphone 3"
                className="px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observations, conditions de paiement, délais..."
                className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {editingSupplier ? 'Enregistrer' : 'Ajouter'}
              </button>
            </div>
          </form>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenMultiAdd(null, activity.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              Ajouter à plusieurs cartes
            </button>
            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              Copier tout
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!suppliers.length) {
                  onToast('Aucune donnée à exporter.', 'info');
                  return;
                }
                exportActivityExcel(activity, suppliers);
                onToast('Fichier Excel téléchargé.', 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-white border border-emerald-200 hover:bg-emerald-50 rounded-lg whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!suppliers.length) {
                  onToast('Aucune donnée à exporter.', 'info');
                  return;
                }
                exportActivityPdf(activity, suppliers);
                onToast('Fichier PDF téléchargé.', 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              PDF
            </button>
            <button
              type="button"
              onClick={() => {
                if (!suppliers.length) {
                  onToast('Aucune donnée à exporter.', 'info');
                  return;
                }
                exportActivityWord(activity, suppliers);
                onToast('Document Word (paysage) téléchargé.', 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              Word
            </button>
            {suppliers.length > 0 && (
              <button
                type="button"
                onClick={() => onDeleteAllActivity(activity)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Tout supprimer
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
