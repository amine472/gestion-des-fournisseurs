import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import type { Activity, Supplier, SupplierStore } from './src/types.ts';
import { buildStandaloneHtml } from './server/standaloneHtml.ts';

interface PersistedDb {
  version: number;
  passwordHash: string | null;
  activities: Activity[];
  store: SupplierStore;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'fournisseurs.json');

const DEFAULT_ACTIVITIES: Activity[] = [
  { id: 'media', name: 'Fourniture équipements média', icon: 'Tv', custom: false },
  { id: 'car', name: 'Location de voitures', icon: 'Car', custom: false },
  { id: 'heavy', name: 'Location engins lourds', icon: 'Tractor', custom: false },
  { id: 'truck', name: 'Location de camions', icon: 'Truck', custom: false },
  { id: 'concrete', name: 'Fourniture de béton', icon: 'Boxes', custom: false },
  { id: 'scaffold', name: 'Location échafaudages', icon: 'Layers', custom: false },
  { id: 'crane', name: 'Location de grues', icon: 'ArrowUpFromLine', custom: false },
  { id: 'electric', name: 'Fourniture électrique', icon: 'Zap', custom: false },
  { id: 'plumbing', name: 'Fourniture plomberie', icon: 'Wrench', custom: false },
  { id: 'paint', name: 'Fourniture de peinture', icon: 'PaintRoller', custom: false },
  { id: 'furniture', name: 'Fourniture de mobilier', icon: 'Armchair', custom: false },
  { id: 'it', name: 'Matériel informatique', icon: 'Laptop', custom: false },
  { id: 'safety', name: 'Équipements de sécurité', icon: 'HardHat', custom: false },
  { id: 'tool', name: 'Location outillage', icon: 'Hammer', custom: false },
  { id: 'generator', name: 'Location groupes électrogènes', icon: 'PlugZap', custom: false },
  { id: 'network', name: 'Réseaux & Télécoms', icon: 'Network', custom: false },
  { id: 'solar', name: 'Panneaux solaires', icon: 'Sun', custom: false },
  { id: 'water', name: 'Traitement des eaux', icon: 'Droplets', custom: false },
  { id: 'hvac', name: 'Climatisation & Chauffage', icon: 'Fan', custom: false },
  { id: 'cleaning', name: 'Produits de nettoyage', icon: 'Sparkles', custom: false },
];

const CITIES = ['Alger', 'Oran', 'Constantine', 'Annaba', 'Sétif', 'Blida', 'Béjaïa', 'Tlemcen', 'Hassi Messaoud', 'Skikda'];

function generateSeedSuppliers(activityId: string, actName: string): Supplier[] {
  const prefixes = ['Alpha', 'Atlas', 'Delta', 'Maghreb', 'Sigma', 'Prime', 'Nova', 'Zénith'];
  const suffixes = ['Solutions', 'Services', 'Industries', 'Group', 'Tech', 'Pro', 'Équipement', 'Global'];
  const domains = ['entreprise.dz', 'business.dz', 'services-pro.fr', 'industrie.dz', 'groupe.com'];
  const suppliers: Supplier[] = [];

  for (let i = 0; i < 4; i++) {
    const prefix = prefixes[(i * 3 + activityId.length) % prefixes.length];
    const keyword = actName.split(' ')[0] || 'Pro';
    const suffix = suffixes[(i * 5 + activityId.length) % suffixes.length];
    const name = `${prefix} ${keyword} ${suffix}`;
    const slug = `${prefix}${suffix}`.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14);
    const d1 = domains[i % domains.length];
    const d2 = domains[(i + 2) % domains.length];

    suppliers.push({
      id: `sup_${activityId}_${i + 1}`,
      name,
      contactPerson: ['Karim Benali', 'Nadia Mansouri', 'Sofiane Khelifi', 'Yacine Boudjemaa'][i % 4],
      city: CITIES[(i * 3 + activityId.length) % CITIES.length],
      emails: [
        `contact@${slug}.${d1}`,
        `commercial@${slug}.${d2}`,
        `direction@${slug}.dz`,
      ],
      phones: [
        `0550 ${String(120 + i * 13).padStart(3, '0')} ${String(14 + i * 7).padStart(2, '0')} ${String(22 + i * 5).padStart(2, '0')}`,
        `0661 ${String(240 + i * 11).padStart(3, '0')} ${String(31 + i * 6).padStart(2, '0')} ${String(44 + i * 8).padStart(2, '0')}`,
        `021 ${String(45 + i * 9).padStart(2, '0')} ${String(60 + i * 4).padStart(2, '0')} ${String(80 + i * 3).padStart(2, '0')}`,
      ],
      rating: 4 + (i % 2),
      isFavorite: i === 0,
      notes: 'Fournisseur référencé avec délais de livraison conformes.',
      updatedAt: new Date().toISOString(),
    });
  }
  return suppliers;
}

function createInitialDb(): PersistedDb {
  const store: SupplierStore = {};
  for (const act of DEFAULT_ACTIVITIES) {
    store[act.id] = generateSeedSuppliers(act.id, act.name);
  }
  return {
    version: 1,
    passwordHash: null,
    activities: DEFAULT_ACTIVITIES.map((a) => ({ ...a })),
    store,
  };
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadDb(): PersistedDb {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    saveDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PersistedDb>;
    const activities = Array.isArray(parsed.activities) && parsed.activities.length > 0
      ? parsed.activities
      : DEFAULT_ACTIVITIES.map((a) => ({ ...a }));
    const store: SupplierStore = parsed.store && typeof parsed.store === 'object' ? parsed.store : {};
    for (const act of activities) {
      if (!Array.isArray(store[act.id])) {
        store[act.id] = [];
      }
    }
    return {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      passwordHash: typeof parsed.passwordHash === 'string' ? parsed.passwordHash : null,
      activities,
      store,
    };
  } catch {
    const initial = createInitialDb();
    saveDb(initial);
    return initial;
  }
}

function saveDb(data: PersistedDb): void {
  ensureDataDir();
  const tmpPath = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_FILE);
}

let db: PersistedDb = loadDb();

function bumpVersion(): void {
  db.version += 1;
  saveDb(db);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getAuthStatus() {
  const envPasscode = getEnvPasscode();
  return {
    configured: Boolean(envPasscode) || Boolean(db.passwordHash),
    envControlled: Boolean(envPasscode),
  };
}

function verifyAdminPassword(candidate: unknown): { valid: boolean; reason?: string } {
  if (typeof candidate !== 'string' || candidate.length === 0) {
    return { valid: false, reason: 'Mot de passe requis.' };
  }
  const envPasscode = getEnvPasscode();
  if (envPasscode) {
    const a = Buffer.from(candidate, 'utf-8');
    const b = Buffer.from(envPasscode, 'utf-8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { valid: false, reason: 'Mot de passe incorrect.' };
    }
    return { valid: true };
  }
  if (!db.passwordHash) {
    return { valid: false, reason: 'Veuillez d’abord définir un mot de passe administrateur.' };
  }
  if (!verifyPasswordHash(candidate, db.passwordHash)) {
    return { valid: false, reason: 'Mot de passe incorrect.' };
  }
  return { valid: true };
}

function sanitizeTuple3(arr: unknown): [string, string, string] {
  if (!Array.isArray(arr)) return ['', '', ''];
  return [
    typeof arr[0] === 'string' ? arr[0].trim().slice(0, 120) : '',
    typeof arr[1] === 'string' ? arr[1].trim().slice(0, 120) : '',
    typeof arr[2] === 'string' ? arr[2].trim().slice(0, 120) : '',
  ];
}

function sanitizeSupplierInput(body: Record<string, unknown>, existingId?: string): Supplier | null {
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
  if (!name) return null;
  const ratingRaw = typeof body.rating === 'number' ? body.rating : 5;
  const rating = Math.min(5, Math.max(1, Math.round(ratingRaw)));

  return {
    id: existingId || (typeof body.id === 'string' && body.id.trim() ? body.id.trim().slice(0, 64) : `sup_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`),
    name,
    emails: sanitizeTuple3(body.emails),
    phones: sanitizeTuple3(body.phones),
    city: typeof body.city === 'string' ? body.city.trim().slice(0, 80) : '',
    contactPerson: typeof body.contactPerson === 'string' ? body.contactPerson.trim().slice(0, 80) : '',
    notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 500) : '',
    rating,
    isFavorite: Boolean(body.isFavorite),
    updatedAt: new Date().toISOString(),
  };
}

function getPublicState() {
  return {
    version: db.version,
    activities: db.activities,
    store: db.store,
    auth: getAuthStatus(),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Etat complet
  app.get('/api/state', (_req: Request, res: Response) => {
    res.json(getPublicState());
  });

  // Synchronisation silencieuse toutes les 100ms
  app.get('/api/sync', (req: Request, res: Response) => {
    const clientVersion = Number(req.query.v);
    if (!Number.isNaN(clientVersion) && clientVersion === db.version) {
      res.json({ changed: false, version: db.version });
      return;
    }
    res.json({ changed: true, version: db.version, state: getPublicState() });
  });

  // Authentification / Mot de passe administrateur
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    res.json(getAuthStatus());
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    const envPasscode = getEnvPasscode();
    if (envPasscode || db.passwordHash) {
      res.status(409).json({ ok: false, error: 'Le mot de passe administrateur est déjà configuré.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 4 || password.length > 64) {
      res.status(400).json({ ok: false, error: 'Le mot de passe doit contenir entre 4 et 64 caractères.' });
      return;
    }
    db.passwordHash = hashPassword(password);
    bumpVersion();
    res.json({ ok: true, auth: getAuthStatus(), version: db.version });
  });

  app.post('/api/auth/verify', (req: Request, res: Response) => {
    const check = verifyAdminPassword(req.body?.password);
    if (!check.valid) {
      res.status(401).json({ ok: false, error: check.reason });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/auth/change', (req: Request, res: Response) => {
    if (getEnvPasscode()) {
      res.status(403).json({ ok: false, error: 'Le mot de passe est géré via les secrets serveur (ADMIN_PASSCODE).' });
      return;
    }
    const check = verifyAdminPassword(req.body?.oldPassword);
    if (!check.valid) {
      res.status(401).json({ ok: false, error: check.reason });
      return;
    }
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 4 || newPassword.length > 64) {
      res.status(400).json({ ok: false, error: 'Le nouveau mot de passe doit contenir entre 4 et 64 caractères.' });
      return;
    }
    db.passwordHash = hashPassword(newPassword);
    bumpVersion();
    res.json({ ok: true, version: db.version });
  });

  // Activités
  app.post('/api/activities', (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 90) : '';
    const icon = typeof req.body?.icon === 'string' && req.body.icon.trim() ? req.body.icon.trim().slice(0, 40) : 'Briefcase';
    if (!name) {
      res.status(400).json({ error: 'Le nom de l’activité est obligatoire.' });
      return;
    }
    const id = `custom_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
    const activity: Activity = { id, name, icon, custom: true };
    db.activities.push(activity);
    db.store[id] = [];
    bumpVersion();
    res.status(201).json({ activity, state: getPublicState() });
  });

  app.put('/api/activities/:id', (req: Request, res: Response) => {
    const activity = db.activities.find((a) => a.id === req.params.id);
    if (!activity) {
      res.status(404).json({ error: 'Activité introuvable.' });
      return;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      activity.name = req.body.name.trim().slice(0, 90);
    }
    if (typeof req.body?.icon === 'string' && req.body.icon.trim()) {
      activity.icon = req.body.icon.trim().slice(0, 40);
    }
    bumpVersion();
    res.json({ activity, state: getPublicState() });
  });

  app.delete('/api/activities/:id', (req: Request, res: Response) => {
    const check = verifyAdminPassword(req.body?.password ?? req.headers['x-admin-password']);
    if (!check.valid) {
      res.status(401).json({ error: check.reason });
      return;
    }
    const exists = db.activities.some((a) => a.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Activité introuvable.' });
      return;
    }
    db.activities = db.activities.filter((a) => a.id !== req.params.id);
    delete db.store[req.params.id];
    bumpVersion();
    res.json({ ok: true, state: getPublicState() });
  });

  // Fournisseurs
  app.post('/api/activities/:id/suppliers', (req: Request, res: Response) => {
    const actId = req.params.id;
    if (!db.activities.some((a) => a.id === actId)) {
      res.status(404).json({ error: 'Activité introuvable.' });
      return;
    }
    const supplier = sanitizeSupplierInput((req.body || {}) as Record<string, unknown>);
    if (!supplier) {
      res.status(400).json({ error: 'Le nom de l’entreprise est obligatoire.' });
      return;
    }
    if (!Array.isArray(db.store[actId])) {
      db.store[actId] = [];
    }
    db.store[actId].push(supplier);
    bumpVersion();
    res.status(201).json({ supplier, state: getPublicState() });
  });

  app.put('/api/activities/:id/suppliers/:supId', (req: Request, res: Response) => {
    const actId = req.params.id;
    const supId = req.params.supId;
    const list = db.store[actId];
    if (!Array.isArray(list)) {
      res.status(404).json({ error: 'Activité introuvable.' });
      return;
    }
    const idx = list.findIndex((s) => s.id === supId);
    if (idx === -1) {
      res.status(404).json({ error: 'Fournisseur introuvable.' });
      return;
    }
    const current = list[idx];
    const merged: Record<string, unknown> = { ...current, ...(req.body || {}) };
    const updated = sanitizeSupplierInput(merged, current.id);
    if (!updated) {
      res.status(400).json({ error: 'Nom de l’entreprise invalide.' });
      return;
    }
    list[idx] = updated;
    bumpVersion();
    res.json({ supplier: updated, state: getPublicState() });
  });

  app.delete('/api/activities/:id/suppliers/:supId', (req: Request, res: Response) => {
    const check = verifyAdminPassword(req.body?.password ?? req.headers['x-admin-password']);
    if (!check.valid) {
      res.status(401).json({ error: check.reason });
      return;
    }
    const actId = req.params.id;
    const supId = req.params.supId;
    const list = db.store[actId];
    if (!Array.isArray(list)) {
      res.status(404).json({ error: 'Activité introuvable.' });
      return;
    }
    const before = list.length;
    db.store[actId] = list.filter((s) => s.id !== supId);
    if (db.store[actId].length === before) {
      res.status(404).json({ error: 'Fournisseur introuvable.' });
      return;
    }
    bumpVersion();
    res.json({ ok: true, state: getPublicState() });
  });

  app.delete('/api/activities/:id/suppliers', (req: Request, res: Response) => {
    const check = verifyAdminPassword(req.body?.password ?? req.headers['x-admin-password']);
    if (!check.valid) {
      res.status(401).json({ error: check.reason });
      return;
    }
    const actId = req.params.id;
    if (!db.activities.some((a) => a.id === actId)) {
      res.status(404).json({ error: 'Activité introuvable.' });
      return;
    }
    db.store[actId] = [];
    bumpVersion();
    res.json({ ok: true, state: getPublicState() });
  });

  app.post('/api/suppliers/multi-add', (req: Request, res: Response) => {
    const activityIds = Array.isArray(req.body?.activityIds)
      ? req.body.activityIds.filter((id: unknown): id is string => typeof id === 'string')
      : [];
    if (activityIds.length === 0) {
      res.status(400).json({ error: 'Sélectionnez au moins une activité.' });
      return;
    }
    const base = sanitizeSupplierInput((req.body || {}) as Record<string, unknown>);
    if (!base) {
      res.status(400).json({ error: 'Le nom de l’entreprise est obligatoire.' });
      return;
    }

    let addedCount = 0;
    for (const actId of activityIds) {
      if (!db.activities.some((a) => a.id === actId)) continue;
      if (!Array.isArray(db.store[actId])) db.store[actId] = [];
      const duplicate = db.store[actId].some((s) => s.name.toLowerCase() === base.name.toLowerCase());
      if (!duplicate) {
        db.store[actId].push({
          ...base,
          id: `sup_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        });
        addedCount += 1;
      }
    }
    if (addedCount > 0) bumpVersion();
    res.json({ addedCount, state: getPublicState() });
  });

  app.post('/api/suppliers/purge', (req: Request, res: Response) => {
    const check = verifyAdminPassword(req.body?.password ?? req.headers['x-admin-password']);
    if (!check.valid) {
      res.status(401).json({ error: check.reason });
      return;
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().toLowerCase() : '';
    if (!name) {
      res.status(400).json({ error: 'Nom du fournisseur requis.' });
      return;
    }
    let removed = 0;
    for (const act of db.activities) {
      const current = db.store[act.id] || [];
      const filtered = current.filter((s) => s.name.toLowerCase() !== name);
      removed += current.length - filtered.length;
      db.store[act.id] = filtered;
    }
    bumpVersion();
    res.json({ removed, state: getPublicState() });
  });

  app.post('/api/purge-all', (req: Request, res: Response) => {
    const check = verifyAdminPassword(req.body?.password ?? req.headers['x-admin-password']);
    if (!check.valid) {
      res.status(401).json({ error: check.reason });
      return;
    }
    for (const act of db.activities) {
      db.store[act.id] = [];
    }
    bumpVersion();
    res.json({ ok: true, state: getPublicState() });
  });

  app.post('/api/import', (req: Request, res: Response) => {
    const incomingActivities = Array.isArray(req.body?.activities) ? req.body.activities : null;
    const incomingStore = req.body?.store && typeof req.body.store === 'object' ? req.body.store : null;
    if (!incomingActivities || !incomingStore) {
      res.status(400).json({ error: 'Format de sauvegarde JSON invalide.' });
      return;
    }

    const sanitizedActivities: Activity[] = [];
    const sanitizedStore: SupplierStore = {};

    for (const item of incomingActivities) {
      if (!item || typeof item !== 'object') continue;
      const id = typeof item.id === 'string' ? item.id.trim().slice(0, 64) : '';
      const name = typeof item.name === 'string' ? item.name.trim().slice(0, 90) : '';
      if (!id || !name) continue;
      sanitizedActivities.push({
        id,
        name,
        icon: typeof item.icon === 'string' && item.icon.trim() ? item.icon.trim().slice(0, 40) : 'Briefcase',
        custom: Boolean(item.custom),
      });
      const list = Array.isArray(incomingStore[id]) ? incomingStore[id] : [];
      sanitizedStore[id] = list
        .map((s: unknown) => sanitizeSupplierInput((s || {}) as Record<string, unknown>))
        .filter((s: Supplier | null): s is Supplier => s !== null);
    }

    if (sanitizedActivities.length === 0) {
      res.status(400).json({ error: 'Aucune activité valide trouvée dans le fichier.' });
      return;
    }

    db.activities = sanitizedActivities;
    db.store = sanitizedStore;
    bumpVersion();
    res.json({ ok: true, state: getPublicState() });
  });

  // Export et affichage en fichier HTML unique autonome
  app.get('/api/export/html', (_req: Request, res: Response) => {
    const html = buildStandaloneHtml(db.activities, db.store);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="Gestion_Fournisseurs_Unique.html"');
    res.send(html);
  });

  app.get('/fournisseurs-unique.html', (_req: Request, res: Response) => {
    const html = buildStandaloneHtml(db.activities, db.store);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  });

  // Vite en dev / dist en production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Serveur Gestion des Fournisseurs actif sur le port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Erreur au démarrage du serveur :', err);
  process.exit(1);
});
