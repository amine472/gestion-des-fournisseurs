import { useState, useEffect } from 'react';
import { KeyRound, ShieldAlert, X } from 'lucide-react';
import type { AuthStatus } from '../types.ts';

interface PasswordModalProps {
  open: boolean;
  mode: 'verify' | 'change' | 'setup';
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  authStatus: AuthStatus;
  onClose: () => void;
  onVerified: (password: string) => Promise<boolean | void> | boolean | void;
  onSetupSuccess: () => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function PasswordModal({
  open,
  mode,
  title,
  description,
  confirmLabel = 'Confirmer',
  danger = false,
  authStatus,
  onClose,
  onVerified,
  onSetupSuccess,
  onToast,
}: PasswordModalProps) {
  const [password, setPassword] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState('');

  const effectiveMode = !authStatus.configured && mode === 'verify' ? 'setup' : mode;

  useEffect(() => {
    if (open) {
      setPassword('');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setErrorText('');
      setSubmitting(false);
    }
  }, [open, mode]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorText('');

    if (effectiveMode === 'setup') {
      if (newPassword.length < 4) {
        setErrorText('Le mot de passe doit contenir au moins 4 caractères.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setErrorText('Les deux mots de passe ne correspondent pas.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch('/api/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: newPassword }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorText(data.error || 'Impossible de configurer le mot de passe.');
          return;
        }
        onSetupSuccess();
        onToast('Mot de passe administrateur enregistré.', 'success');
        if (mode === 'verify') {
          await onVerified(newPassword);
        } else {
          onClose();
        }
      } catch {
        setErrorText('Erreur de communication avec le serveur.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (effectiveMode === 'change') {
      if (!oldPassword) {
        setErrorText('Saisissez le mot de passe actuel.');
        return;
      }
      if (newPassword.length < 4) {
        setErrorText('Le nouveau mot de passe doit contenir au moins 4 caractères.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setErrorText('Les nouveaux mots de passe ne correspondent pas.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch('/api/auth/change', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ oldPassword, newPassword }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorText(data.error || 'Mot de passe actuel incorrect.');
          return;
        }
        onToast('Mot de passe modifié avec succès.', 'success');
        onClose();
      } catch {
        setErrorText('Erreur de communication avec le serveur.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // verify mode
    if (!password) {
      setErrorText('Veuillez saisir votre mot de passe.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorText(data.error || 'Mot de passe incorrect.');
        return;
      }
      await onVerified(password);
    } catch {
      setErrorText('Erreur de communication avec le serveur.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                danger ? 'bg-red-50 text-red-600' : 'bg-indigo-50 text-indigo-600'
              }`}
            >
              {danger ? <ShieldAlert className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                {effectiveMode === 'setup'
                  ? 'Créer le mot de passe administrateur'
                  : effectiveMode === 'change'
                    ? 'Modifier le mot de passe'
                    : title}
              </h3>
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
          <p className="text-sm text-slate-600 leading-relaxed">
            {effectiveMode === 'setup'
              ? 'Aucun mot de passe administrateur n’est encore défini sur le serveur. Définissez-le maintenant pour protéger les suppressions.'
              : effectiveMode === 'change' && authStatus.envControlled
                ? 'Ce mot de passe est contrôlé par la variable serveur ADMIN_PASSCODE.'
                : description}
          </p>

          {effectiveMode === 'verify' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Mot de passe administrateur
              </label>
              <input
                type="password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Saisissez le mot de passe"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
          )}

          {effectiveMode === 'change' && !authStatus.envControlled && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Mot de passe actuel
                </label>
                <input
                  type="password"
                  autoFocus
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Nouveau mot de passe (min. 4 caractères)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Confirmer le nouveau mot de passe
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>
            </>
          )}

          {effectiveMode === 'setup' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Nouveau mot de passe (min. 4 caractères)
                </label>
                <input
                  type="password"
                  autoFocus
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Confirmer le mot de passe
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>
            </>
          )}

          {errorText && (
            <div className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {errorText}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Annuler
            </button>
            {!(effectiveMode === 'change' && authStatus.envControlled) && (
              <button
                type="submit"
                disabled={submitting}
                className={`px-4 py-2 text-sm font-semibold text-white rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 ${
                  danger
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {submitting ? 'Vérification...' : effectiveMode === 'setup' ? 'Enregistrer' : confirmLabel}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
