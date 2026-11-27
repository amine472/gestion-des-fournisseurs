import type { Activity, SupplierStore } from '../src/types.ts';

function safeJsonForScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

export function buildStandaloneHtml(activities: Activity[], store: SupplierStore): string {
  const embeddedActivities = safeJsonForScript(activities);
  const embeddedStore = safeJsonForScript(store);

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Gestion des Fournisseurs — Édition Autonome</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"><\/script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js"><\/script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"><\/script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --text: #0f172a;
      --muted: #64748b;
      --border: #e2e8f0;
      --primary: #4f46e5;
      --primary-hover: #4338ca;
      --success: #16a34a;
      --danger: #dc2626;
      --warning: #d97706;
    }
    body {
      font-family: 'DM Sans', system-ui, sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      padding: 24px;
      user-select: none;
      -webkit-user-select: none;
    }
    input, textarea, select { user-select: text; -webkit-user-select: text; font-family: inherit; }
    h1, h2, h3 { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
    .mono { font-family: 'JetBrains Mono', monospace; font-variant-numeric: tabular-nums; }
    .container { max-width: 1360px; margin: 0 auto; }
    .header {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 18px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 24px;
    }
    .brand-title { font-size: 1.35rem; font-weight: 800; color: var(--text); letter-spacing: -0.02em; }
    .brand-sub { font-size: 0.85rem; color: var(--muted); margin-top: 2px; }
    .header-meta { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
    .clock { text-align: right; }
    .clock-time { font-size: 1.25rem; font-weight: 700; color: var(--primary); }
    .clock-date { font-size: 0.8rem; color: var(--muted); text-transform: capitalize; }
    .stats-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 14px;
      margin-bottom: 22px;
    }
    .stat-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px 18px;
    }
    .stat-label { font-size: 0.8rem; color: var(--muted); font-weight: 500; }
    .stat-value { font-size: 1.6rem; font-weight: 700; color: var(--text); margin-top: 4px; }
    .toolbar-top {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      align-items: center;
      margin-bottom: 20px;
    }
    .search-box {
      flex: 1;
      min-width: 240px;
      position: relative;
    }
    .search-box i {
      position: absolute;
      left: 14px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--muted);
    }
    .search-box input {
      width: 100%;
      padding: 11px 14px 11px 40px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      font-size: 0.92rem;
      outline: none;
    }
    .search-box input:focus { border-color: var(--primary); }
    .btn {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      padding: 10px 16px;
      border-radius: 10px;
      font-size: 0.86rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      white-space: nowrap;
      transition: transform 0.15s ease, background-color 0.15s ease, border-color 0.15s ease;
    }
    .btn:hover { background: #f1f5f9; transform: translateY(-1px); }
    .btn-primary { background: var(--primary); border-color: var(--primary); color: #fff; }
    .btn-primary:hover { background: var(--primary-hover); }
    .btn-danger { color: var(--danger); border-color: #fecaca; background: #fef2f2; }
    .btn-danger:hover { background: var(--danger); color: #fff; border-color: var(--danger); }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 14px;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px 16px;
      cursor: pointer;
      position: relative;
      transition: transform 0.18s ease, border-color 0.18s ease;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .card:hover { transform: translateY(-2px); border-color: var(--primary); }
    .card-top { display: flex; justify-content: space-between; align-items: center; }
    .card-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: #eef2ff;
      color: var(--primary);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
    }
    .card-del {
      border: none;
      background: transparent;
      color: var(--muted);
      cursor: pointer;
      padding: 6px;
      border-radius: 8px;
      opacity: 0;
      transition: opacity 0.15s ease, color 0.15s ease, background 0.15s ease;
    }
    .card:hover .card-del { opacity: 1; }
    .card-del:hover { color: var(--danger); background: #fef2f2; }
    .card-title { font-weight: 600; font-size: 0.94rem; color: var(--text); line-height: 1.35; }
    .card-meta { font-size: 0.8rem; color: var(--muted); }
    .search-results {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 20px;
      display: none;
    }
    .search-results.show { display: block; }
    .search-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 12px;
      border-bottom: 1px solid var(--border);
      gap: 10px;
      flex-wrap: wrap;
    }
    .search-item:last-child { border-bottom: none; }
    .modal-backdrop {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.45);
      z-index: 1000;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .modal-backdrop.show { display: flex; }
    .modal-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      width: 100%;
      max-width: 1080px;
      max-height: 90vh;
      overflow-y: auto;
      padding: 24px;
    }
    .modal-box.sm { max-width: 460px; }
    .modal-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 16px;
    }
    table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
    th {
      text-align: left;
      padding: 10px 12px;
      background: #f8fafc;
      border-bottom: 1px solid var(--border);
      color: var(--muted);
      font-weight: 600;
      font-size: 0.78rem;
    }
    td { padding: 10px 12px; border-bottom: 1px solid var(--border); vertical-align: middle; }
    tr:hover td { background: #f8fafc; }
    .form-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 10px;
      margin-top: 16px;
      padding: 16px;
      background: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 12px;
    }
    .form-grid input {
      width: 100%;
      padding: 9px 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: #fff;
      font-size: 0.86rem;
    }
    .toast {
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: #0f172a;
      color: #fff;
      padding: 12px 18px;
      border-radius: 10px;
      font-size: 0.86rem;
      font-weight: 500;
      opacity: 0;
      transform: translateY(16px);
      pointer-events: none;
      transition: opacity 0.2s ease, transform 0.2s ease;
      z-index: 2000;
    }
    .toast.show { opacity: 1; transform: translateY(0); }
    .footer {
      text-align: center;
      margin-top: 32px;
      padding-top: 18px;
      border-top: 1px solid var(--border);
      color: var(--muted);
      font-size: 0.85rem;
    }
  </style>
</head>
<body oncontextmenu="return false;">
  <div class="container">
    <header class="header">
      <div>
        <div class="brand-title">Gestion des Fournisseurs</div>
        <div class="brand-sub">Annuaire centralisé des activités, contacts et exports professionnels</div>
      </div>
      <div class="header-meta">
        <div class="clock">
          <div class="clock-time mono" id="clockTime">00:00:00</div>
          <div class="clock-date" id="clockDate">Chargement...</div>
        </div>
        <button class="btn" id="btnPwdSettings"><i class="fa-solid fa-key"></i> Mot de passe</button>
        <button class="btn btn-danger" id="btnPurgeAll"><i class="fa-solid fa-trash"></i> Tout vider</button>
      </div>
    </header>

    <section class="stats-row">
      <div class="stat-card">
        <div class="stat-label">Activités actives</div>
        <div class="stat-value mono" id="statActivities">0</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Fournisseurs enregistrés</div>
        <div class="stat-value mono" id="statSuppliers">0</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Adresses email</div>
        <div class="stat-value mono" id="statEmails">0</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Numéros de téléphone</div>
        <div class="stat-value mono" id="statPhones">0</div>
      </div>
    </section>

    <div class="toolbar-top">
      <div class="search-box">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input type="text" id="globalSearch" placeholder="Rechercher un fournisseur, email, téléphone ou ville...">
      </div>
      <button class="btn btn-primary" id="btnAddActivity"><i class="fa-solid fa-plus"></i> Nouvelle activité</button>
      <button class="btn" id="btnMultiAddGlobal"><i class="fa-solid fa-layer-group"></i> Ajout multi-cartes</button>
    </div>

    <div class="search-results" id="searchResults"></div>
    <div class="grid" id="activitiesGrid"></div>

    <footer class="footer">
      Conçu et développé par <strong>ABDELHAKEM Lamine</strong>
    </footer>
  </div>

  <div class="modal-backdrop" id="activityModal">
    <div class="modal-box">
      <div class="modal-head">
        <h2 id="modalTitle">Activité</h2>
        <button class="btn" id="closeActivityModal"><i class="fa-solid fa-xmark"></i> Fermer</button>
      </div>
      <div id="modalBody"></div>
    </div>
  </div>

  <div class="modal-backdrop" id="detailModal">
    <div class="modal-box sm" id="detailBody"></div>
  </div>

  <div class="modal-backdrop" id="passwordModal">
    <div class="modal-box sm">
      <div class="modal-head">
        <h3 id="pwdTitle">Confirmation requise</h3>
        <button class="btn" id="pwdCancel"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <p id="pwdDesc" style="font-size:0.88rem;color:#64748b;margin-bottom:14px;"></p>
      <input type="password" id="pwdInput" placeholder="Mot de passe" style="width:100%;padding:10px 12px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:14px;">
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn" id="pwdCancel2">Annuler</button>
        <button class="btn btn-primary" id="pwdConfirm">Confirmer</button>
      </div>
    </div>
  </div>

  <div class="modal-backdrop" id="multiModal">
    <div class="modal-box sm" style="max-width:540px;">
      <div class="modal-head">
        <h3>Ajouter à plusieurs cartes</h3>
        <button class="btn" id="multiClose"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="form-grid" style="margin-top:0;">
        <input type="text" id="mName" placeholder="Nom de l'entreprise">
        <input type="text" id="mCity" placeholder="Ville / Wilaya">
        <input type="email" id="mE1" placeholder="Email 1">
        <input type="email" id="mE2" placeholder="Email 2">
        <input type="email" id="mE3" placeholder="Email 3">
        <input type="tel" id="mP1" placeholder="Téléphone 1">
        <input type="tel" id="mP2" placeholder="Téléphone 2">
        <input type="tel" id="mP3" placeholder="Téléphone 3">
      </div>
      <div id="multiChecklist" style="max-height:220px;overflow:auto;border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin:14px 0;"></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn" id="multiCancel">Annuler</button>
        <button class="btn btn-primary" id="multiSave">Enregistrer</button>
      </div>
    </div>
  </div>

  <div class="toast" id="toast"></div>

  <script>
    (function() {
      // Blocage complet du clic droit sans aucun effet
      const blockContext = function(e) { e.preventDefault(); e.stopPropagation(); return false; };
      window.addEventListener('contextmenu', blockContext, true);
      document.addEventListener('contextmenu', blockContext, true);

      const STORAGE_KEY = 'sarpi_standalone_state_v1';
      const PWD_HASH_KEY = 'sarpi_standalone_pwd_hash_v1';

      let activities = ${embeddedActivities};
      let store = ${embeddedStore};
      let currentActId = null;
      let syncVersion = 0;
      let syncInFlight = false;
      const canUseServer = window.location.protocol.startsWith('http');

      function saveLocal() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ activities, store }));
        } catch (e) {}
      }

      function loadLocalIfEmpty() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed.activities) && parsed.store) {
              activities = parsed.activities;
              store = parsed.store;
            }
          }
        } catch (e) {}
      }
      if (!canUseServer) loadLocalIfEmpty();

      async function sha256(str) {
        const buf = new TextEncoder().encode(str);
        const hash = await crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
      }

      // Audio subtil Web Audio API
      let audioCtx = null;
      function playTone(freqStart, freqEnd, dur) {
        try {
          if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          if (audioCtx.state === 'suspended') audioCtx.resume();
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freqStart, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(freqEnd, audioCtx.currentTime + dur);
          gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.035, audioCtx.currentTime + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          osc.stop(audioCtx.currentTime + dur + 0.01);
        } catch (e) {}
      }

      function toast(msg) {
        const el = document.getElementById('toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(el._timer);
        el._timer = setTimeout(() => el.classList.remove('show'), 2400);
      }

      function esc(s) {
        const d = document.createElement('div');
        d.textContent = s || '';
        return d.innerHTML;
      }

      function updateClock() {
        const now = new Date();
        document.getElementById('clockTime').textContent = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        document.getElementById('clockDate').textContent = now.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      }

      function updateStats() {
        let supCount = 0, emailCount = 0, phoneCount = 0;
        activities.forEach(a => {
          const list = store[a.id] || [];
          supCount += list.length;
          list.forEach(s => {
            emailCount += (s.emails || []).filter(x => x && x.trim()).length;
            phoneCount += (s.phones || []).filter(x => x && x.trim()).length;
          });
        });
        document.getElementById('statActivities').textContent = activities.length;
        document.getElementById('statSuppliers').textContent = supCount;
        document.getElementById('statEmails').textContent = emailCount;
        document.getElementById('statPhones').textContent = phoneCount;
      }

      async function verifyPassword(title, desc, onOk) {
        const modal = document.getElementById('passwordModal');
        const input = document.getElementById('pwdInput');
        const storedHash = localStorage.getItem(PWD_HASH_KEY);

        let isSetup = false;
        if (canUseServer) {
          try {
            const st = await fetch('/api/auth/status').then(r => r.json());
            isSetup = !st.configured;
          } catch (e) { isSetup = !storedHash; }
        } else {
          isSetup = !storedHash;
        }

        document.getElementById('pwdTitle').textContent = isSetup ? 'Définir le mot de passe administrateur' : title;
        document.getElementById('pwdDesc').textContent = isSetup
          ? 'Aucun mot de passe n’est encore configuré. Choisissez votre mot de passe (4 caractères minimum).'
          : desc;
        input.value = '';
        modal.classList.add('show');
        setTimeout(() => input.focus(), 60);

        const close = () => modal.classList.remove('show');
        document.getElementById('pwdCancel').onclick = close;
        document.getElementById('pwdCancel2').onclick = close;
        document.getElementById('pwdConfirm').onclick = async () => {
          const pwd = input.value;
          if (!pwd || pwd.length < 4) { toast('Minimum 4 caractères requis'); return; }
          if (canUseServer) {
            try {
              const endpoint = isSetup ? '/api/auth/setup' : '/api/auth/verify';
              const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: pwd })
              });
              const data = await res.json();
              if (!res.ok || !data.ok) { toast(data.error || 'Mot de passe incorrect'); return; }
              close();
              onOk(pwd);
              return;
            } catch (e) {}
          }
          const h = await sha256(pwd);
          if (isSetup) {
            localStorage.setItem(PWD_HASH_KEY, h);
            close();
            onOk(pwd);
          } else if (h === storedHash) {
            close();
            onOk(pwd);
          } else {
            toast('Mot de passe incorrect');
          }
        };
      }

      function renderGrid() {
        const grid = document.getElementById('activitiesGrid');
        grid.innerHTML = activities.map(a => {
          const count = (store[a.id] || []).length;
          return \`
            <div class="card" data-id="\${esc(a.id)}">
              <div class="card-top">
                <div class="card-icon"><i class="fa-solid \${esc(a.icon || 'fa-briefcase')}"></i></div>
                <button class="card-del" data-del="\${esc(a.id)}" title="Supprimer cette activité"><i class="fa-solid fa-trash"></i></button>
              </div>
              <div class="card-title">\${esc(a.name)}</div>
              <div class="card-meta mono">\${count} fournisseur(s)</div>
            </div>
          \`;
        }).join('');

        grid.querySelectorAll('.card').forEach(card => {
          card.addEventListener('mouseenter', () => playTone(840, 1180, 0.06));
          card.addEventListener('click', (e) => {
            if (e.target.closest('.card-del')) return;
            playTone(620, 920, 0.05);
            openActivity(card.dataset.id);
          });
        });

        grid.querySelectorAll('.card-del').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = btn.dataset.del;
            const act = activities.find(x => x.id === id);
            verifyPassword('Supprimer l’activité', \`Supprimer "\${act ? act.name : ''}" et tous ses fournisseurs ?\`, async (pwd) => {
              if (canUseServer) {
                await fetch('/api/activities/' + encodeURIComponent(id), {
                  method: 'DELETE',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ password: pwd })
                });
              }
              activities = activities.filter(x => x.id !== id);
              delete store[id];
              saveLocal();
              renderGrid();
              updateStats();
              toast('Activité supprimée');
            });
          });
        });
      }

      function openActivity(actId) {
        currentActId = actId;
        const act = activities.find(x => x.id === actId);
        if (!act) return;
        document.getElementById('modalTitle').textContent = act.name;
        renderActivityModal();
        document.getElementById('activityModal').classList.add('show');
      }

      function renderActivityModal() {
        const act = activities.find(x => x.id === currentActId);
        if (!act) return;
        const list = store[currentActId] || [];
        const body = document.getElementById('modalBody');

        let html = list.length === 0
          ? '<p style="padding:24px;text-align:center;color:#64748b;">Aucun fournisseur dans cette activité.</p>'
          : \`<table>
              <thead>
                <tr>
                  <th>Entreprise</th>
                  <th>Ville</th>
                  <th>Emails</th>
                  <th>Téléphones</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                \${list.map((s, idx) => \`
                  <tr>
                    <td><button class="btn" style="padding:5px 10px;" data-detail="\${idx}">\${esc(s.name)}</button></td>
                    <td>\${esc(s.city || '—')}</td>
                    <td>\${(s.emails || []).filter(Boolean).map(esc).join('<br>') || '—'}</td>
                    <td class="mono">\${(s.phones || []).filter(Boolean).map(esc).join('<br>') || '—'}</td>
                    <td style="white-space:nowrap;">
                      <button class="btn" data-copy="\${idx}" title="Copier"><i class="fa-solid fa-copy"></i></button>
                      <button class="btn btn-danger" data-rm="\${idx}" title="Supprimer"><i class="fa-solid fa-trash"></i></button>
                    </td>
                  </tr>
                \`).join('')}
              </tbody>
            </table>\`;

        html += \`
          <div class="form-grid">
            <input type="text" id="nName" placeholder="Nom de l'entreprise">
            <input type="text" id="nCity" placeholder="Ville / Wilaya">
            <input type="email" id="nE1" placeholder="Email 1">
            <input type="email" id="nE2" placeholder="Email 2">
            <input type="email" id="nE3" placeholder="Email 3">
            <input type="tel" id="nP1" placeholder="Téléphone 1">
            <input type="tel" id="nP2" placeholder="Téléphone 2">
            <input type="tel" id="nP3" placeholder="Téléphone 3">
            <button class="btn btn-primary" id="btnAddSup"><i class="fa-solid fa-plus"></i> Ajouter</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:16px;">
            <button class="btn" id="btnExXlsx"><i class="fa-solid fa-file-excel"></i> Excel</button>
            <button class="btn" id="btnExPdf"><i class="fa-solid fa-file-pdf"></i> PDF</button>
            <button class="btn" id="btnExWord"><i class="fa-solid fa-file-word"></i> Word</button>
          </div>
        \`;

        body.innerHTML = html;

        body.querySelectorAll('[data-detail]').forEach(b => {
          b.onclick = () => showDetail(currentActId, parseInt(b.dataset.detail, 10));
        });
        body.querySelectorAll('[data-copy]').forEach(b => {
          b.onclick = () => {
            const s = list[parseInt(b.dataset.copy, 10)];
            navigator.clipboard.writeText([...(s.emails || []), ...(s.phones || [])].filter(Boolean).join(', '));
            toast('Coordonnées copiées');
          };
        });
        body.querySelectorAll('[data-rm]').forEach(b => {
          b.onclick = () => {
            const idx = parseInt(b.dataset.rm, 10);
            const s = list[idx];
            verifyPassword('Supprimer le fournisseur', \`Supprimer "\${s.name}" ?\`, async (pwd) => {
              if (canUseServer && s.id) {
                await fetch(\`/api/activities/\${encodeURIComponent(currentActId)}/suppliers/\${encodeURIComponent(s.id)}\`, {
                  method: 'DELETE',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ password: pwd })
                });
              }
              store[currentActId].splice(idx, 1);
              saveLocal();
              renderActivityModal();
              renderGrid();
              updateStats();
              toast('Fournisseur supprimé');
            });
          };
        });

        document.getElementById('btnAddSup').onclick = async () => {
          const name = document.getElementById('nName').value.trim();
          if (!name) { toast('Saisissez un nom'); return; }
          const payload = {
            id: 'sup_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            name,
            city: document.getElementById('nCity').value.trim(),
            emails: [document.getElementById('nE1').value.trim(), document.getElementById('nE2').value.trim(), document.getElementById('nE3').value.trim()],
            phones: [document.getElementById('nP1').value.trim(), document.getElementById('nP2').value.trim(), document.getElementById('nP3').value.trim()]
          };
          if (canUseServer) {
            try {
              const r = await fetch(\`/api/activities/\${encodeURIComponent(currentActId)}/suppliers\`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
              });
              if (r.ok) {
                const d = await r.json();
                if (d.supplier) payload.id = d.supplier.id;
              }
            } catch (e) {}
          }
          if (!store[currentActId]) store[currentActId] = [];
          store[currentActId].push(payload);
          saveLocal();
          renderActivityModal();
          renderGrid();
          updateStats();
          toast('Fournisseur ajouté');
        };

        document.getElementById('btnExXlsx').onclick = () => {
          const rows = [['N°', 'Entreprise', 'Ville', 'Email 1', 'Email 2', 'Email 3', 'Tél 1', 'Tél 2', 'Tél 3']];
          list.forEach((s, i) => rows.push([i + 1, s.name, s.city || '', s.emails[0] || '', s.emails[1] || '', s.emails[2] || '', s.phones[0] || '', s.phones[1] || '', s.phones[2] || '']));
          const ws = XLSX.utils.aoa_to_sheet(rows);
          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, 'Fournisseurs');
          XLSX.writeFile(wb, \`fournisseurs_\${currentActId}.xlsx\`);
        };

        document.getElementById('btnExPdf').onclick = () => {
          const { jsPDF } = window.jspdf;
          const doc = new jsPDF({ orientation: 'landscape' });
          doc.text(act.name, 14, 16);
          doc.autoTable({
            startY: 24,
            head: [['N°', 'Entreprise', 'Ville', 'Email 1', 'Téléphone 1']],
            body: list.map((s, i) => [i + 1, s.name, s.city || '—', s.emails[0] || '—', s.phones[0] || '—'])
          });
          doc.save(\`fournisseurs_\${currentActId}.pdf\`);
        };

        document.getElementById('btnExWord').onclick = () => {
          const rows = list.map((s, i) => \`<tr><td>\${i + 1}</td><td>\${esc(s.name)}</td><td>\${esc(s.emails[0] || '—')}</td><td>\${esc(s.phones[0] || '—')}</td></tr>\`).join('');
          const docHtml = \`<html><head><meta charset="utf-8"><style>@page{size:29.7cm 21cm;mso-page-orientation:landscape;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid #cbd5e1;padding:8px;}</style></head><body><h1>\${esc(act.name)}</h1><table><thead><tr><th>N°</th><th>Entreprise</th><th>Email</th><th>Téléphone</th></tr></thead><tbody>\${rows}</tbody></table></body></html>\`;
          const blob = new Blob(['\\ufeff', docHtml], { type: 'application/msword' });
          const u = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = u;
          a.download = \`fournisseurs_\${currentActId}.doc\`;
          a.click();
          URL.revokeObjectURL(u);
        };
      }

      function showDetail(actId, idx) {
        const s = (store[actId] || [])[idx];
        const act = activities.find(x => x.id === actId);
        if (!s || !act) return;
        const body = document.getElementById('detailBody');
        body.innerHTML = \`
          <div class="modal-head">
            <h3>\${esc(s.name)}</h3>
            <button class="btn" id="closeDetail"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <p style="font-size:0.85rem;color:#64748b;margin-bottom:12px;">\${esc(act.name)} \${s.city ? '· ' + esc(s.city) : ''}</p>
          <div style="margin-bottom:12px;">
            <strong style="font-size:0.8rem;color:#64748b;">Emails</strong>
            \${(s.emails || []).filter(Boolean).map(e => \`<div style="padding:6px 0;border-bottom:1px solid #f1f5f9;">\${esc(e)}</div>\`).join('') || '<div>Aucun</div>'}
          </div>
          <div>
            <strong style="font-size:0.8rem;color:#64748b;">Téléphones</strong>
            \${(s.phones || []).filter(Boolean).map(p => \`<div class="mono" style="padding:6px 0;border-bottom:1px solid #f1f5f9;">\${esc(p)}</div>\`).join('') || '<div>Aucun</div>'}
          </div>
        \`;
        document.getElementById('detailModal').classList.add('show');
        document.getElementById('closeDetail').onclick = () => document.getElementById('detailModal').classList.remove('show');
      }

      // Boucle silencieuse toutes les 100 millisecondes (0.1 s) sans aucun indicateur ni scintillement
      setInterval(async () => {
        updateClock();
        if (!canUseServer || syncInFlight) return;
        syncInFlight = true;
        try {
          const res = await fetch('/api/sync?v=' + syncVersion, { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            if (data.changed && data.state) {
              syncVersion = data.state.version;
              activities = data.state.activities;
              store = data.state.store;
              saveLocal();
              renderGrid();
              updateStats();
              if (currentActId && document.getElementById('activityModal').classList.contains('show')) {
                renderActivityModal();
              }
            } else if (typeof data.version === 'number') {
              syncVersion = data.version;
            }
          }
        } catch (e) {
          // Silencieux si hors ligne
        } finally {
          syncInFlight = false;
        }
      }, 100);

      document.getElementById('closeActivityModal').onclick = () => {
        document.getElementById('activityModal').classList.remove('show');
        currentActId = null;
      };

      document.getElementById('globalSearch').addEventListener('input', (e) => {
        const q = e.target.value.trim().toLowerCase();
        const box = document.getElementById('searchResults');
        if (!q) { box.classList.remove('show'); box.innerHTML = ''; return; }
        const matches = [];
        activities.forEach(a => {
          (store[a.id] || []).forEach((s, idx) => {
            const hay = [s.name, s.city, ...(s.emails || []), ...(s.phones || [])].join(' ').toLowerCase();
            if (hay.includes(q)) matches.push({ act: a, sup: s, idx });
          });
        });
        box.innerHTML = matches.length === 0
          ? '<p style="color:#64748b;text-align:center;">Aucun résultat trouvé.</p>'
          : matches.map(m => \`
              <div class="search-item">
                <div><strong>\${esc(m.sup.name)}</strong> <span style="color:#64748b;font-size:0.82rem;">· \${esc(m.act.name)}</span></div>
                <button class="btn" data-open-act="\${esc(m.act.id)}" data-open-idx="\${m.idx}">Détails</button>
              </div>
            \`).join('');
        box.classList.add('show');
        box.querySelectorAll('[data-open-act]').forEach(b => {
          b.onclick = () => showDetail(b.dataset.openAct, parseInt(b.dataset.openIdx, 10));
        });
      });

      document.getElementById('btnAddActivity').onclick = async () => {
        const name = prompt('Nom de la nouvelle activité :');
        if (!name || !name.trim()) return;
        const newAct = { id: 'custom_' + Date.now(), name: name.trim(), icon: 'fa-star', custom: true };
        if (canUseServer) {
          try {
            const r = await fetch('/api/activities', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: newAct.name, icon: newAct.icon })
            });
            if (r.ok) {
              const d = await r.json();
              if (d.activity) newAct.id = d.activity.id;
            }
          } catch (e) {}
        }
        activities.push(newAct);
        store[newAct.id] = [];
        saveLocal();
        renderGrid();
        updateStats();
        toast('Activité ajoutée');
      };

      document.getElementById('btnMultiAddGlobal').onclick = () => {
        const modal = document.getElementById('multiModal');
        const listEl = document.getElementById('multiChecklist');
        listEl.innerHTML = activities.map(a => \`
          <label style="display:flex;align-items:center;gap:8px;padding:6px 4px;cursor:pointer;">
            <input type="checkbox" value="\${esc(a.id)}">
            <span>\${esc(a.name)}</span>
          </label>
        \`).join('');
        modal.classList.add('show');
        document.getElementById('multiClose').onclick = () => modal.classList.remove('show');
        document.getElementById('multiCancel').onclick = () => modal.classList.remove('show');
        document.getElementById('multiSave').onclick = async () => {
          const name = document.getElementById('mName').value.trim();
          if (!name) { toast('Nom requis'); return; }
          const ids = Array.from(listEl.querySelectorAll('input:checked')).map(c => c.value);
          if (!ids.length) { toast('Sélectionnez au moins une carte'); return; }
          const payload = {
            name,
            city: document.getElementById('mCity').value.trim(),
            emails: [document.getElementById('mE1').value.trim(), document.getElementById('mE2').value.trim(), document.getElementById('mE3').value.trim()],
            phones: [document.getElementById('mP1').value.trim(), document.getElementById('mP2').value.trim(), document.getElementById('mP3').value.trim()],
            activityIds: ids
          };
          if (canUseServer) {
            try {
              await fetch('/api/suppliers/multi-add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
              });
            } catch (e) {}
          }
          ids.forEach(id => {
            if (!store[id]) store[id] = [];
            if (!store[id].some(s => s.name.toLowerCase() === name.toLowerCase())) {
              store[id].push({ id: 'sup_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), ...payload });
            }
          });
          saveLocal();
          renderGrid();
          updateStats();
          modal.classList.remove('show');
          toast('Ajouté aux cartes sélectionnées');
        };
      };

      document.getElementById('btnPurgeAll').onclick = () => {
        verifyPassword('Suppression totale', 'Voulez-vous vraiment vider tous les fournisseurs ?', async (pwd) => {
          if (canUseServer) {
            await fetch('/api/purge-all', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ password: pwd })
            });
          }
          activities.forEach(a => { store[a.id] = []; });
          saveLocal();
          renderGrid();
          updateStats();
          toast('Données vidées');
        });
      };

      document.getElementById('btnPwdSettings').onclick = () => {
        verifyPassword('Vérification', 'Saisissez votre mot de passe actuel pour le modifier :', async (oldPwd) => {
          const nextPwd = prompt('Saisissez le nouveau mot de passe (minimum 4 caractères) :');
          if (!nextPwd || nextPwd.length < 4) { toast('Mot de passe trop court'); return; }
          if (canUseServer) {
            const res = await fetch('/api/auth/change', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ oldPassword: oldPwd, newPassword: nextPwd })
            });
            if (res.ok) { toast('Mot de passe mis à jour'); return; }
          }
          localStorage.setItem(PWD_HASH_KEY, await sha256(nextPwd));
          toast('Mot de passe mis à jour');
        });
      };

      updateClock();
      renderGrid();
      updateStats();
    })();
  <\/script>
</body>
</html>`;
}
