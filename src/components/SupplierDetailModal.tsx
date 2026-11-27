import {
  Building2,
  Copy,
  Layers,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Star,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { Activity, Supplier } from '../types.ts';

interface SupplierDetailModalProps {
  open: boolean;
  activity: Activity | null;
  supplier: Supplier | null;
  onClose: () => void;
  onCopyText: (text: string, label: string) => void;
  onToggleFavorite: (activityId: string, supplier: Supplier) => void;
  onEditSupplier: (activityId: string, supplier: Supplier) => void;
  onMultiAdd: (supplier: Supplier, activityId: string) => void;
  onPurgeEverywhere: (supplierName: string) => void;
}

export function SupplierDetailModal({
  open,
  activity,
  supplier,
  onClose,
  onCopyText,
  onToggleFavorite,
  onEditSupplier,
  onMultiAdd,
  onPurgeEverywhere,
}: SupplierDetailModalProps) {
  if (!open || !activity || !supplier) return null;

  const emails = supplier.emails.filter((e) => e && e.trim());
  const phones = supplier.phones.filter((p) => p && p.trim());
  const rating = supplier.rating || 5;

  function handleCopyAll() {
    if (!supplier || !activity) return;
    const lines: string[] = [
      `Entreprise : ${supplier.name}`,
      `Activité : ${activity.name}`,
    ];
    if (supplier.contactPerson) lines.push(`Interlocuteur : ${supplier.contactPerson}`);
    if (supplier.city) lines.push(`Ville : ${supplier.city}`);
    if (emails.length) lines.push(`Emails : ${emails.join(', ')}`);
    if (phones.length) lines.push(`Téléphones : ${phones.join(', ')}`);
    if (supplier.notes) lines.push(`Observations : ${supplier.notes}`);
    onCopyText(lines.join('\n'), 'Fiche complète copiée');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white border border-slate-200 p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-bold text-slate-900 truncate">
                {supplier.name}
              </h3>
              <div className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap mt-0.5">
                <span>{activity.name}</span>
                {supplier.city && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {supplier.city}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(activity.id, supplier)}
              className={`p-2 rounded-lg transition-colors ${
                supplier.isFavorite
                  ? 'text-amber-500 bg-amber-50'
                  : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100'
              }`}
              title={supplier.isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            >
              <Star className={`w-4 h-4 ${supplier.isFavorite ? 'fill-amber-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-5">
          {(supplier.contactPerson || rating > 0) && (
            <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                {supplier.contactPerson || 'Interlocuteur non précisé'}
              </span>
              <span className="inline-flex items-center gap-0.5 text-amber-500 font-mono">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${i < rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                  />
                ))}
              </span>
            </div>
          )}

          <div>
            <div className="text-xs font-semibold text-slate-500 mb-2">Adresses email</div>
            {emails.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Aucune adresse email enregistrée.</p>
            ) : (
              <div className="space-y-1.5">
                {emails.map((email, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-indigo-50/50 transition-colors"
                  >
                    <a
                      href={`mailto:${email}`}
                      className="flex items-center gap-2 text-sm text-slate-800 hover:text-indigo-700 truncate"
                    >
                      <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span className="truncate">{email}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onCopyText(email, 'Email copié')}
                      className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-white shrink-0"
                      title="Copier l’email"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-500 mb-2">Numéros de téléphone</div>
            {phones.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Aucun numéro enregistré.</p>
            ) : (
              <div className="space-y-1.5">
                {phones.map((phone, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-indigo-50/50 transition-colors"
                  >
                    <a
                      href={`tel:${phone.replace(/\s+/g, '')}`}
                      className="flex items-center gap-2 text-sm font-mono tabular-nums text-slate-800 hover:text-indigo-700 truncate"
                    >
                      <Phone className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span className="truncate">{phone}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onCopyText(phone, 'Téléphone copié')}
                      className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-white shrink-0"
                      title="Copier le numéro"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {supplier.notes && (
            <div>
              <div className="text-xs font-semibold text-slate-500 mb-1.5">Observations</div>
              <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                {supplier.notes}
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopyAll}
            className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            Copier la fiche
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEditSupplier(activity.id, supplier);
            }}
            className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5" />
            Modifier
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onMultiAdd(supplier, activity.id);
            }}
            className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            Multi-cartes
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onPurgeEverywhere(supplier.name);
            }}
            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Supprimer partout
          </button>
        </div>
      </div>
    </div>
  );
}
