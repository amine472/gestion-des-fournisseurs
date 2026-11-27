import { useRef } from 'react';
import {
  Database,
  Download,
  ExternalLink,
  FileCode2,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Upload,
} from 'lucide-react';
import type { Activity, SupplierStore } from '../types.ts';
import { exportAllExcel, exportAllPdf, exportJsonBackup } from '../utils/exports.ts';

interface ExportsViewProps {
  activities: Activity[];
  store: SupplierStore;
  onDownloadHtml: () => void;
  onImportJson: (file: File) => Promise<void>;
  onOpenPasswordSettings: () => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ExportsView({
  activities,
  store,
  onDownloadHtml,
  onImportJson,
  onOpenPasswordSettings,
  onToast,
}: ExportsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalSuppliers = activities.reduce((acc, a) => acc + (store[a.id] || []).length, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          Exports, Fichier HTML unique & Sauvegardes
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Générez un fichier HTML autonome tout-en-un ou exportez l’intégralité de votre annuaire.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-indigo-700 font-semibold text-sm">
            <FileCode2 className="w-4 h-4" />
            <span>Version autonome en un seul fichier HTML</span>
          </div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Exporter l’application complète en fichier HTML unique
          </h3>
          <p className="text-sm text-slate-600 max-w-2xl">
            Contient l’interface complète en français, vos {activities.length} activités et{' '}
            {totalSuppliers} fournisseur(s), la protection du clic droit et la synchronisation
            silencieuse toutes les 100 millisecondes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href="/fournisseurs-unique.html"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4" />
            Aperçu HTML unique
          </a>
          <button
            type="button"
            onClick={onDownloadHtml}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Télécharger (.html)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Classeur Excel global
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Exporte toutes les activités, emails, téléphones, villes, notes et favoris dans un
              classeur .xlsx structuré.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              exportAllExcel(activities, store);
              onToast('Classeur Excel global téléchargé.', 'success');
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg"
          >
            <Download className="w-4 h-4" />
            Exporter en Excel
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center mb-3">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Annuaire PDF paysage
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Génère un document PDF prêt à imprimer regroupant l’ensemble des fournisseurs classés
              par activité.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              exportAllPdf(activities, store);
              onToast('Annuaire PDF téléchargé.', 'success');
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"
          >
            <Download className="w-4 h-4" />
            Exporter en PDF
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center mb-3">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Sauvegarde & Restauration JSON
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Téléchargez une copie complète de la base serveur ou restaurez un fichier JSON
              existant.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                exportJsonBackup(activities, store);
                onToast('Sauvegarde JSON téléchargée.', 'success');
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              Sauvegarder
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"
            >
              <Upload className="w-3.5 h-3.5" />
              Importer
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void onImportJson(file);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              Mot de passe administrateur du serveur
            </h4>
            <p className="text-xs text-slate-500">
              Protège la suppression de cartes, la suppression de fournisseurs et la réinitialisation.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenPasswordSettings}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
        >
          Configurer / Modifier
        </button>
      </div>
    </div>
  );
}
