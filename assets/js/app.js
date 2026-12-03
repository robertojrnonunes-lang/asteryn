(() => {
  'use strict';

  /* =========================================================
     Helpers
     ========================================================= */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));

  const MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

  const parseDate = (value) => {
    const [year, month, day] = String(value || '').split('-').map(Number);
    if (!year || !month || !day) return new Date();
    return new Date(year, month - 1, day);
  };
  const dateParts = (value) => {
    const date = parseDate(value);
    return {
      day: String(date.getDate()).padStart(2, '0'),
      month: MONTHS[date.getMonth()]
    };
  };
  const longDate = (value) => {
    const date = parseDate(value);
    return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
  };

  const KEYS = {
    regs: 'asteryn.regs.v1',
    challenges: 'asteryn.challenges.v1',
    scrims: 'asteryn.scrims.v1',
    joins: 'asteryn.joins.v1',
    site: 'asteryn.site.v1',
    roster: 'asteryn.roster.v1',
    examples: 'asteryn.examples.v1',
    results: 'asteryn.results.v1'
  };

  /* Dados publicados (data/config.json) — base para todos os visitantes */
  let remote = {};
  const cloudMode = !!(window.ASTERYN_CONFIG && window.ASTERYN_CONFIG.supabaseUrl && window.ASTERYN_CONFIG.supabaseAnonKey);
  let cloudCounts = {};
  const hooks = () => window.ASTERYN_HOOKS || {};
  const CLOUD_FIELDS = {
    [KEYS.site]: 'site', [KEYS.roster]: 'roster', [KEYS.examples]: 'examples',
    [KEYS.scrims]: 'scrims', [KEYS.results]: 'results'
  };

  const store = {
    get(key, fallback) {
      if (cloudMode && CLOUD_FIELDS[key]) {
        const value = remote[CLOUD_FIELDS[key]];
        return value === undefined ? fallback : value;
      }
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (error) {
        return fallback;
      }
    },
    set(key, value) {
      if (cloudMode && CLOUD_FIELDS[key]) {
        remote[CLOUD_FIELDS[key]] = value;
        if (hooks().persist) hooks().persist();
        return true;
      }
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (error) {
        return false;
      }
    },
    remove(key) {
      if (cloudMode && CLOUD_FIELDS[key]) {
        delete remote[CLOUD_FIELDS[key]];
        if (hooks().persist) hooks().persist();
        return;
      }
      try { localStorage.removeItem(key); } catch (error) { /* noop */ }
    }
  };

  /* =========================================================
     Data
     ========================================================= */
  const DEFAULT_SCRIMS = [
    {
      id: 's1', type: 'internal', category: 'camp', title: 'Copa Interna · Quartas',
      date: '2026-12-04', time: '20:00', map: 'Bermuda', format: '4v4 · MD3',
      slots: 8, filled: 6, status: 'open', prize: '200 diamantes'
    },
    {
      id: 's2', type: 'external', category: 'v4', title: '4v4 vs NOVA Esports', opponent: 'NOVA',
      date: '2026-12-06', time: '21:00', map: 'Purgatório', format: '4v4 · MD5',
      slots: 2, filled: 2, status: 'confirmed', prize: 'Série oficial'
    },
    {
      id: 's7', type: 'internal', category: 'training', title: 'Treino Interno · Rotação',
      date: '2026-12-08', time: '20:00', map: 'Bermuda', format: '4v4 · Treino',
      slots: 8, filled: 4, status: 'open', prize: 'Treino livre'
    },
    {
      id: 's3', type: 'internal', category: 'v4', title: 'Scrim 4v4 · Grupo A',
      date: '2026-12-09', time: '22:00', map: 'Kalahari', format: '4v4 · MD3',
      slots: 8, filled: 3, status: 'open', prize: 'Treino oficial'
    },
    {
      id: 's8', type: 'external', category: 'training', title: 'Treino Externo · vs LUPUS', opponent: 'LUPUS',
      date: '2026-12-10', time: '21:00', map: 'Purgatório', format: '4v4 · Treino',
      slots: 2, filled: 1, status: 'open', prize: 'Treino fechado'
    },
    {
      id: 's4', type: 'external', category: 'v4', title: '4v4 vs VULCAN', opponent: 'VULCAN',
      date: '2026-12-12', time: '20:30', map: 'Bermuda', format: '4v4 · MD3',
      slots: 2, filled: 1, status: 'open', prize: 'A confirmar'
    },
    {
      id: 's5', type: 'internal', category: 'camp', title: 'Copa Interna · Semifinais',
      date: '2026-12-14', time: '20:00', map: 'Alcatraz', format: '4v4 · MD5',
      slots: 4, filled: 2, status: 'open', prize: '500 diamantes'
    },
    {
      id: 's6', type: 'external', category: 'v4', title: '4v4 vs PHANTOM', opponent: 'PHANTOM',
      date: '2026-12-18', time: '21:00', map: 'Nexterra', format: '4v4 · MD5',
      slots: 2, filled: 2, status: 'confirmed', prize: 'Scrim fechado'
    }
  ];

  const DEFAULT_SITE = {
    guildId: 'AST2026',
    founded: '2026',
    server: 'Brasil',
    members: '37',
    memberCap: '50',
    timezone: 'Brasília · GMT-3',
    trainingDays: 'Seg · Ter · Qua · Qui · Sex',
    trainingHours: 'Livre o dia todo',
    trainingTypes: 'Internos e externos',
    language: 'PT-BR',
    focus: '4v4 · X-Treino · Campeonatos',
    founder: 'Kael',
    founderRole: 'Fundador & Líder',
    wins: '312',
    winRate: '87',
    titles: '19',
    discord: 'discord.gg/asteryn',
    instagram: 'asteryn.ff',
    tiktok: 'asteryn.ff',
    email: 'contato@asteryn.gg'
  };

  const DEFAULT_ROSTER = [
    {
      id: 'p1', name: 'VØRTEX', tag: '#A1', role: 'rush', status: 'on', color: 1,
      stats: [{ value: '2.48', label: 'K/D' }, { value: '74%', label: 'Win' }, { value: '18', label: 'MVP' }]
    },
    {
      id: 'p2', name: 'Nyx', tag: '#A7', role: 'sniper', status: 'on', color: 2,
      stats: [{ value: '2.31', label: 'K/D' }, { value: '71%', label: 'Win' }, { value: '15', label: 'MVP' }]
    },
    {
      id: 'p3', name: 'Kael', tag: '#A0', role: 'suporte', status: 'on', color: 3,
      stats: [{ value: '1.92', label: 'K/D' }, { value: '78%', label: 'Win' }, { value: '22', label: 'MVP' }]
    },
    {
      id: 'p4', name: 'Raven', tag: '#A3', role: 'fugaz', status: 'on', color: 4,
      stats: [{ value: '1.74', label: 'K/D' }, { value: '69%', label: 'Win' }, { value: '11', label: 'MVP' }]
    },
    {
      id: 'p5', name: 'Zephyr', tag: '#A9', role: 'granadeiro', status: 'away', color: 5,
      stats: [{ value: '2.12', label: 'K/D' }, { value: '66%', label: 'Win' }, { value: '9', label: 'MVP' }]
    },
    {
      id: 'p6', name: 'Ghost', tag: '#A5', role: 'sniper', status: 'on', color: 6,
      stats: [{ value: '2.05', label: 'K/D' }, { value: '64%', label: 'Win' }, { value: '8', label: 'MVP' }]
    },
    {
      id: 'p7', name: 'Luna', tag: '#A6', role: 'cura', status: 'on', color: 7,
      stats: [{ value: '1.68', label: 'K/D' }, { value: '72%', label: 'Win' }, { value: '13', label: 'MVP' }]
    },
    {
      id: 'p8', name: 'Atlas', tag: '#C1', role: 'coach', status: 'staff', color: 8,
      stats: [{ value: '4', label: 'Títulos' }, { value: '6', label: 'Temp.' }, { value: '100%', label: 'Pres.' }]
    },
    {
      id: 'p9', name: 'Aster', tag: '#ADM', role: 'adm', status: 'staff', color: 1,
      stats: [{ value: '37', label: 'Membros' }, { value: '19', label: 'Títulos' }, { value: '100%', label: 'Pres.' }]
    }
  ];

  const DEFAULT_RESULTS = [
    { id: 'r1', date: '2026-11-29', a: 'ΛSTΞRYN', b: 'NOVA', sa: 3, sb: 1, mvp: 'VØRTEX' },
    { id: 'r2', date: '2026-11-27', a: 'ΛSTΞRYN', b: 'VULCAN', sa: 2, sb: 0, mvp: 'Nyx' },
    { id: 'r3', date: '2026-11-24', a: 'Team Alfa', b: 'Team Ômega', sa: 3, sb: 2, mvp: 'Raven' },
    { id: 'r4', date: '2026-11-21', a: 'ΛSTΞRYN', b: 'PHANTOM', sa: 3, sb: 2, mvp: 'Kael' }
  ];

  const MODES = { v4: '4v4', x1: 'X1', x3: 'X3', x4: 'X4', duo: '2v2', camp: 'Campeonato', training: 'X-Treino' };

  /* Jogadores (quem joga) e Staff (quem organiza e telar as partidas) */
  const PLAYER_ROLES = {
    rush: 'Rush', granadeiro: 'Granadeiro', suporte: 'Suporte', sniper: 'Sniper',
    cura: 'Cura', fugaz: 'Fugaz'
  };
  const STAFF_ROLE_LABELS = { adm: 'ADM', coach: 'Coach (tela as partidas)' };
  const ROLES = { ...PLAYER_ROLES, adm: 'ADM', coach: 'Coach' };
  const STAFF_ROLES = Object.keys(STAFF_ROLE_LABELS);
  const LEGACY_ROLES = { rusher: 'rush', igl: 'suporte' };
  const roleKey = (role) => (ROLES[role] ? role : (LEGACY_ROLES[role] || 'rush'));
  const STATUSES = { on: 'ON', away: 'AUS', staff: 'STAFF' };

  const objOr = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
  const getSite = () => ({ ...DEFAULT_SITE, ...objOr(remote.site), ...store.get(KEYS.site, {}) });
  const getRoster = () => {
    const stored = store.get(KEYS.roster, null);
    if (Array.isArray(stored)) return stored;
    return Array.isArray(remote.roster) ? remote.roster : DEFAULT_ROSTER;
  };

  const getCustomScrims = () => {
    const stored = store.get(KEYS.scrims, null);
    if (Array.isArray(stored)) return stored;
    return Array.isArray(remote.scrims) ? remote.scrims : [];
  };
  const getExamples = () => ({
    scrims: [], results: [], bracket: false,
    ...(store.get(KEYS.examples, null) || objOr(remote.examples))
  });
  const setExamples = (value) => store.set(KEYS.examples, value);
  const getScrims = () => {
    const hidden = getExamples().scrims;
    return [...DEFAULT_SCRIMS.filter((scrim) => !hidden.includes(scrim.id)), ...getCustomScrims()];
  };
  const getCustomResults = () => {
    const stored = store.get(KEYS.results, null);
    if (Array.isArray(stored)) return stored;
    return Array.isArray(remote.results) ? remote.results : [];
  };
  const getResults = () => {
    const hidden = getExamples().results;
    return [...DEFAULT_RESULTS.filter((item) => !hidden.includes(item.id)), ...getCustomResults()]
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  };

  /* Contatos: sempre monta URLs seguras (https) a partir do que foi digitado */
  const contactInfo = (site) => {
    const handle = (value) => String(value || '').trim()
      .replace(/^https?:\/\/(www\.)?(instagram\.com|tiktok\.com)\//i, '')
      .replace(/^@/, '').replace(/[^\w.]/g, '').slice(0, 30);
    const raw = String(site.discord || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    const discordPath = /[./]/.test(raw) ? raw : `discord.gg/${raw.replace(/[^\w-]/g, '')}`;
    const ig = handle(site.instagram) || handle(DEFAULT_SITE.instagram);
    const tt = handle(site.tiktok) || handle(DEFAULT_SITE.tiktok);
    const mail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(site.email || '').trim())
      ? String(site.email).trim() : DEFAULT_SITE.email;
    return {
      links: {
        discord: `https://${discordPath}`,
        instagram: `https://instagram.com/${ig}`,
        tiktok: `https://tiktok.com/@${tt}`,
        email: `mailto:${mail}`
      },
      labels: {
        discordLabel: discordPath,
        instagramLabel: `@${ig}`,
        tiktokLabel: `@${tt}`,
        emailLabel: mail
      }
    };
  };
  const getRegs = () => store.get(KEYS.regs, []);
  const getChallenges = () => store.get(KEYS.challenges, []);

  const regCount = (scrimId) => (cloudMode
    ? (cloudCounts[scrimId] || 0)
    : getRegs().filter((reg) => reg.scrimId === scrimId).length);
  const filledCount = (scrim) => Math.min(scrim.slots, (scrim.filled || 0) + regCount(scrim.id));

  const statusLabel = (scrim) => {
    if (scrim.status === 'open') return scrim.type === 'external' ? 'Aguardando' : 'Aberto';
    if (scrim.status === 'confirmed') return 'Confirmado';
    if (scrim.status === 'live') return 'Ao vivo';
    return 'Encerrado';
  };

  /* =========================================================
     Site content & roster
     ========================================================= */
  const cleanText = (value, fallback) => {
    const text = String(value ?? '').trim();
    return text || fallback;
  };

  const cleanNumber = (value, fallback, min = 0, max = 999999) => {
    const number = Number(String(value ?? '').replace(',', '.'));
    if (!Number.isFinite(number)) return String(fallback);
    return String(Math.min(max, Math.max(min, Math.round(number))));
  };

  const normalizeGuildId = (value) => {
    const id = String(value ?? '').replace(/^#/, '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 12);
    return id || DEFAULT_SITE.guildId;
  };

  const getInitials = (name) => {
    const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '??';
    if (words.length > 1) return `${words[0][0]}${words[1][0]}`.toUpperCase();
    return words[0].slice(0, 2).toUpperCase();
  };

  let rosterFilter = 'all';

  function memberCard(player, index) {
    const role = roleKey(player.role);
    const status = STATUSES[player.status] ? player.status : 'on';
    const color = Math.min(8, Math.max(1, Number(player.color) || ((index % 8) + 1)));
    const stats = Array.isArray(player.stats) ? player.stats : [];
    const onlineClass = status === 'away' ? ' online--away' : status === 'staff' ? ' online--staff' : '';

    return `
      <article class="member-card reveal" data-role="${role}" data-tilt style="--d:${(index % 8) * 0.03}s">
        <div class="member-top">
          <div class="avatar av-${color}">${esc(getInitials(player.name))}</div>
          <span class="online${onlineClass}"><i></i> ${STATUSES[status]}</span>
        </div>
        <h3>${esc(player.name || 'Jogador')} <span class="member-id">${esc(player.tag || '#A0')}</span></h3>
        <span class="role-chip role-chip--${role}">${ROLES[role]}</span>
        <div class="member-stats">
          ${[0, 1, 2].map((statIndex) => {
            const stat = stats[statIndex] || { value: '—', label: '—' };
            return `<div><strong>${esc(stat.value || '—')}</strong><span>${esc(stat.label || '—')}</span></div>`;
          }).join('')}
        </div>
      </article>`;
  }

  function updateRosterNote() {
    const note = $('#rosterNote');
    if (!note) return;
    const roster = getRoster();
    const site = getSite();
    const online = roster.filter((player) => player.status === 'on').length;
    note.innerHTML = `Mostrando <strong>${roster.length} de ${esc(site.members)}</strong> membros · ${online} online · Recrutamento aberto.`;
  }

  function applyRosterFilter() {
    $$('#rosterGrid .member-card').forEach((card) => {
      const matches = rosterFilter === 'all' || (rosterFilter === 'staff' ? STAFF_ROLES.includes(card.dataset.role) : card.dataset.role === rosterFilter);
      card.classList.toggle('is-hidden', !matches);
    });
  }

  function renderRoster() {
    const grid = $('#rosterGrid');
    if (!grid) return;
    const roster = getRoster();
    grid.innerHTML = roster.map(memberCard).join('');
    const empty = $('#rosterEmpty');
    if (empty) empty.hidden = roster.length > 0;
    updateRosterNote();
    applyRosterFilter();
    initReveal();
    initTilt();
    renderRanking();
  }

  const parseStat = (value) => {
    const number = Number(String(value ?? '').replace('%', '').replace(',', '.').replace(/[^\d.-]/g, ''));
    return Number.isFinite(number) ? number : 0;
  };

  const formatPoints = (value) => Number(value || 0).toLocaleString('pt-BR');

  function rankingPlayers() {
    return getRoster()
      .filter((player) => !STAFF_ROLES.includes(player.role) && String(player.name || '').trim())
      .map((player) => {
        const kd = parseStat(player.stats?.[0]?.value);
        const win = parseStat(player.stats?.[1]?.value);
        const mvp = parseStat(player.stats?.[2]?.value);
        const winRaw = String(player.stats?.[1]?.value || '0');
        return {
          ...player,
          kd,
          win,
          mvp,
          winLabel: winRaw.includes('%') ? winRaw : `${winRaw}%`,
          points: Math.round(kd * 600 + win * 8 + mvp * 20),
          wins: Math.round(win * 0.57)
        };
      })
      .sort((a, b) => b.points - a.points || b.mvp - a.mvp);
  }

  function renderRanking() {
    const podium = $('#podium');
    const body = $('#rankingBody');
    const empty = $('#rankingEmpty');
    if (!podium || !body) return;

    const list = rankingPlayers();

    if (!list.length) {
      podium.innerHTML = '';
      podium.hidden = true;
      body.innerHTML = '';
      if (empty) empty.hidden = false;
      return;
    }

    podium.hidden = false;
    if (empty) empty.hidden = true;

    const order = [1, 0, 2].filter((index) => list[index]);
    podium.innerHTML = order.map((index) => {
      const player = list[index];
      const rank = index + 1;
      const color = Math.min(8, Math.max(1, Number(player.color) || rank));
      const role = roleKey(player.role);
      const delay = rank === 1 ? '0s' : rank === 2 ? '.02s' : '.04s';
      return `
        <article class="podium-card podium-card--${rank} reveal" style="--d:${delay}">
          ${rank === 1 ? '<span class="podium-crown"><svg class="icon"><use href="#i-crown"/></svg></span>' : ''}
          <span class="podium-rank">${rank}º</span>
          <div class="avatar ${rank === 1 ? 'avatar--xl' : 'avatar--lg'} av-${color}">${esc(getInitials(player.name))}</div>
          <h3>${esc(player.name)}</h3>
          <span class="role-chip role-chip--${role}">${ROLES[role]}</span>
          <strong class="podium-points">${formatPoints(player.points)} <small>pts</small></strong>
          <span class="podium-meta">${esc(player.stats?.[2]?.value || '0')} MVP · ${esc(player.winLabel)} win</span>
        </article>`;
    }).join('');

    body.innerHTML = list.map((player, index) => {
      const rank = index + 1;
      const color = Math.min(8, Math.max(1, Number(player.color) || rank));
      const role = roleKey(player.role);
      return `
        <tr>
          <td><span class="rank-badge${rank <= 3 ? ` rank-badge--${rank}` : ''}">${rank}</span></td>
          <td><div class="table-player"><span class="avatar avatar--sm av-${color}">${esc(getInitials(player.name))}</span> ${esc(player.name)}</div></td>
          <td><span class="role-chip role-chip--${role}">${ROLES[role]}</span></td>
          <td><strong class="pts">${formatPoints(player.points)}</strong></td>
          <td>${player.wins || '—'}</td>
          <td>${esc(player.stats?.[0]?.value || '—')}</td>
          <td>${esc(player.stats?.[2]?.value || '—')}</td>
        </tr>`;
    }).join('');

    initReveal();
  }

  function applySiteSettings(animateStats = false) {
    const site = getSite();
    const guildId = String(site.guildId || DEFAULT_SITE.guildId).replace(/^#/, '');

    const contact = contactInfo(site);
    $$('[data-link]').forEach((element) => {
      const href = contact.links[element.dataset.link];
      if (href) element.setAttribute('href', href);
    });

    $$('[data-site]').forEach((element) => {
      const key = element.dataset.site;
      if (key in contact.labels) {
        element.textContent = contact.labels[key];
      } else if (key === 'guildId') {
        element.textContent = `#${guildId}`;
      } else if (key === 'members') {
        element.textContent = `${site.members} / ${site.memberCap}`;
      } else {
        element.textContent = site[key] ?? '';
      }
    });

    $$('[data-copy]').forEach((element) => {
      element.dataset.copy = guildId;
    });

    const stats = [
      ['statMembers', site.members, ''],
      ['statWins', site.wins, ''],
      ['statWinRate', site.winRate, '%'],
      ['statTitles', site.titles, '']
    ];

    stats.forEach(([id, value, suffix]) => {
      const element = document.getElementById(id);
      if (!element) return;
      const number = Number(value);
      const safe = Number.isFinite(number) ? String(Math.max(0, Math.round(number))) : '0';
      element.dataset.count = safe;
      if (suffix) element.dataset.suffix = suffix;
      else delete element.dataset.suffix;
      if (animateStats) {
        element.textContent = `${safe}${suffix}`;
        element.classList.remove('is-bumped');
        void element.offsetWidth;
        element.classList.add('is-bumped');
      }
    });

    updateRosterNote();
  }

  /* =========================================================
     Toast
     ========================================================= */
  function toast(message, isError = false) {
    const stack = $('#toastStack');
    if (!stack) return;
    const item = document.createElement('div');
    item.className = 'toast';
    if (isError) item.style.borderLeftColor = '#FF9AA2';
    item.innerHTML = `<svg class="icon"><use href="#${isError ? 'i-close' : 'i-check'}"/></svg><span>${esc(message)}</span>`;
    stack.appendChild(item);
    window.setTimeout(() => {
      item.classList.add('is-out');
      window.setTimeout(() => item.remove(), 320);
    }, 4200);
  }

  /* =========================================================
     Modals
     ========================================================= */
  let lastFocused = null;

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    closeMobileNav();
    $$('.modal.is-open').forEach((open) => {
      if (open === modal) return;
      open.classList.remove('is-open');
      open.setAttribute('aria-hidden', 'true');
    });
    const active = document.activeElement;
    lastFocused = active && !active.closest('.modal') ? active : null;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    window.setTimeout(() => {
      const target = modal.querySelector('.modal-panel input, .modal-panel select, .modal-panel textarea, .modal-close');
      if (target) target.focus({ preventScroll: true });
    }, 80);
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (!$('.modal.is-open')) document.body.classList.remove('no-scroll');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus({ preventScroll: true });
      lastFocused = null;
    }
  }

  function trapFocus(event, modal) {
    const focusables = $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', modal)
      .filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* =========================================================
     Scrims — agenda
     ========================================================= */
  let scrimFilter = 'all';

  function scrimCard(scrim, index = 0) {
    const isExternal = scrim.type === 'external';
    const isTraining = scrim.category === 'training';
    const mode = MODES[scrim.category] ? scrim.category : 'x3';
    const filled = filledCount(scrim);
    const remaining = Math.max(0, scrim.slots - filled);
    const percent = Math.min(100, Math.round((filled / scrim.slots) * 100));
    const { day, month } = dateParts(scrim.date);

    let action;
    if (scrim.status === 'open' && !isExternal) {
      action = `<button class="btn btn-sm btn-primary" data-signup="${scrim.id}">Inscrever</button>`;
    } else if (scrim.status === 'open' && isExternal) {
      action = `<button class="btn btn-sm btn-outline" data-open="challengeModal">Desafiar</button>`;
    } else if (scrim.status === 'live') {
      action = `<a class="btn btn-sm btn-outline" href="${esc(contactInfo(getSite()).links.discord)}" target="_blank" rel="noopener">Assistir</a>`;
    } else if (scrim.status === 'done') {
      action = `<button class="btn btn-sm btn-ghost" data-tab-link="results">Resultado</button>`;
    } else {
      action = `<a class="btn btn-sm btn-ghost" href="${esc(contactInfo(getSite()).links.discord)}" target="_blank" rel="noopener">Acompanhar</a>`;
    }

    return `
      <article class="scrim-card" data-id="${esc(scrim.id)}" data-date="${esc(scrim.date)}" data-time="${esc(scrim.time)}" data-type="${scrim.type}" data-category="${mode}" data-tilt style="--d:${Math.min(index, 8) * 0.04}s">
        <div class="scrim-top">
          <div class="scrim-badges">
            <span class="badge badge--${scrim.type}">${isExternal ? 'Externo' : 'Interno'}</span>
            <span class="badge ${mode === 'training' ? 'badge--training' : `badge--mode badge--${mode}`}">${MODES[mode]}</span>
          </div>
          <span class="status-pill status-pill--${scrim.status}">
            ${scrim.status === 'live' ? '<span class="pulse-dot"></span>' : ''}${statusLabel(scrim)}
          </span>
        </div>
        <div class="scrim-main">
          <div class="date-block"><strong>${day}</strong><span>${month}</span></div>
          <div>
            <h3>${esc(scrim.title)}</h3>
            <p class="scrim-opponent">
              ${isExternal
                ? `ΛSTΞRYN <span>vs</span> <strong>${esc(scrim.opponent || 'A definir')}</strong>`
                : `${filled}/${scrim.slots} times inscritos`}
            </p>
          </div>
        </div>
        <div class="scrim-meta">
          <span><svg class="icon"><use href="#i-calendar"/></svg>${longDate(scrim.date)} · ${esc(scrim.time)}</span>
          <span><svg class="icon"><use href="#i-pin"/></svg>${esc(scrim.map)}</span>
          <span><svg class="icon"><use href="#i-bolt"/></svg>${esc(scrim.format)}</span>
        </div>
        ${isExternal ? '' : `
          <div class="slots">
            <div class="slots-bar"><i style="width:${percent}%"></i></div>
            <span>${remaining > 0 ? `${remaining} vagas` : 'Lotado'}</span>
          </div>`}
        <div class="scrim-foot">
          <span class="scrim-prize"><svg class="icon"><use href="#i-trophy"/></svg>${esc(scrim.prize || 'Treino oficial')}</span>
          ${action}
        </div>
      </article>`;
  }

  function renderScrims() {
    const grid = $('#scrimGrid');
    if (!grid) return;
    const list = getScrims()
      .filter((scrim) => {
        if (scrimFilter === 'all') return true;
        if (scrimFilter === 'internal' || scrimFilter === 'external') return scrim.type === scrimFilter;
        return (MODES[scrim.category] ? scrim.category : 'x3') === scrimFilter;
      })
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

    grid.innerHTML = list.map((scrim, index) => scrimCard(scrim, index)).join('');
    const empty = $('#scrimEmpty');
    if (empty) empty.hidden = list.length > 0;
    initTilt();
    renderNextEvent();
  }

  function populateSignupSelect(preselectId) {
    const select = $('#signupScrim');
    if (!select) return;
    const current = preselectId || select.value;
    const options = getScrims()
      .filter((scrim) => scrim.type === 'internal' && scrim.status === 'open')
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

    select.innerHTML = '<option value="" selected disabled>Selecione uma agenda</option>' + options.map((scrim) => {
      const remaining = Math.max(0, scrim.slots - filledCount(scrim));
      return `<option value="${scrim.id}" ${remaining === 0 ? 'disabled' : ''}>${esc(scrim.title)} · ${longDate(scrim.date)} ${remaining === 0 ? '(lotado)' : `(${remaining} vagas)`}</option>`;
    }).join('');

    if (!options.length) {
      select.innerHTML = '<option value="" selected disabled>Nenhum evento interno aberto</option>';
    }
    if (current && options.some((scrim) => scrim.id === current)) select.value = current;
  }

  function openSignup(scrimId) {
    populateSignupSelect(scrimId);
    openModal('signupModal');
  }

  /* =========================================================
     Tabs
     ========================================================= */
  function activateTab(name) {
    $$('.tab').forEach((tab) => {
      const active = tab.dataset.tab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    $$('.tab-panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.id === `panel-${name}`);
    });
  }

  /* =========================================================
     Signup form
     ========================================================= */
  function initSignupForm() {
    const form = $('#signupForm');
    if (!form) return;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const data = Object.fromEntries(new FormData(form).entries());
      const scrim = getScrims().find((item) => item.id === data.scrim);
      if (!scrim) {
        toast('Selecione um X3 válido.', true);
        return;
      }

      if (filledCount(scrim) >= scrim.slots) {
        toast('Esse X3 já está lotado. Escolha outra agenda.', true);
        return;
      }

      const team = String(data.team || '').trim();
      const row = {
        team,
        captain: String(data.captain || '').trim(),
        uid: String(data.uid || '').trim(),
        contact: String(data.contact || '').trim(),
        lineup: String(data.lineup || '').trim()
      };
      if (cloudMode) {
        const result = hooks().submit ? await hooks().submit('registrations', { scrim_id: scrim.id, ...row }) : { ok: false, message: 'Serviço indisponível.' };
        if (!result.ok) {
          toast(result.message, true);
          return;
        }
      } else {
        const regs = getRegs();
        const duplicated = regs.some((reg) => reg.scrimId === scrim.id && reg.team.toLowerCase() === team.toLowerCase());
        if (duplicated) {
          toast('Esse time já está inscrito neste X3.', true);
          return;
        }
        regs.push({ id: `r${Date.now()}`, scrimId: scrim.id, ...row, createdAt: new Date().toISOString() });
        store.set(KEYS.regs, regs);
      }

      renderScrims();
      populateSignupSelect();
      renderOrganizer();
      form.reset();
      closeModal($('#signupModal'));
      toast(`Time "${team}" inscrito em ${scrim.title}. Confirme no Discord oficial.`);
      celebrate();
    });
  }

  /* =========================================================
     Challenge form
     ========================================================= */
  function initChallengeForm() {
    const form = $('#challengeForm');
    if (!form) return;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const data = Object.fromEntries(new FormData(form).entries());
      const row = {
        guild: String(data.guild || '').trim(),
        tag: String(data.tag || '').trim().toUpperCase(),
        captain: String(data.captain || '').trim(),
        contact: String(data.contact || '').trim(),
        date: data.date,
        format: data.format,
        message: String(data.message || '').trim()
      };
      if (cloudMode) {
        const result = hooks().submit ? await hooks().submit('challenges', row) : { ok: false, message: 'Serviço indisponível.' };
        if (!result.ok) {
          toast(result.message, true);
          return;
        }
      } else {
        const challenges = getChallenges();
        challenges.push({ id: `c${Date.now()}`, ...row, createdAt: new Date().toISOString() });
        store.set(KEYS.challenges, challenges);
      }

      renderOrganizer();
      form.reset();
      closeModal($('#challengeModal'));
      toast(`Desafio de ${data.guild} registrado. Vamos responder no Discord!`);
      celebrate();
    });
  }


  /* =========================================================
     Organizer
     ========================================================= */
  function toggleOrganizerFields() {
    const type = $('#orgType');
    if (!type) return;
    const isExternal = type.value === 'external';
    const opponentRow = $('#orgOpponentRow');
    const internalPrizeField = $('#orgPrizeInternal')?.closest('.field');
    if (opponentRow) opponentRow.hidden = !isExternal;
    if (internalPrizeField) internalPrizeField.hidden = isExternal;
  }

  function renderOrganizer() {
    const customList = $('#customScrimList');
    const regList = $('#regList');
    const challengeList = $('#challengeList');
    if (!customList || !regList || !challengeList) return;

    const scrims = getScrims();
    const custom = scrims.slice().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    const regs = getRegs();
    const challenges = getChallenges();

    customList.innerHTML = custom.length
      ? custom.map((scrim) => `
          <div class="organizer-item">
            <div>
              <strong>${esc(scrim.title)}</strong>
              <small>${MODES[scrim.category] || 'X3'} · ${scrim.type === 'external' ? 'Externo' : 'Interno'} · ${longDate(scrim.date)} · ${esc(scrim.time)}${scrim.custom ? '' : ' · exemplo'}</small>
            </div>
            <button class="icon-btn" data-del-scrim="${scrim.id}" aria-label="Remover ${esc(scrim.title)}">
              <svg class="icon"><use href="#i-close"/></svg>
            </button>
          </div>`).join('')
      : '<p class="organizer-empty">Nenhum evento na agenda.</p>';

    regList.innerHTML = regs.length
      ? regs.slice().reverse().map((reg) => {
          const scrim = scrims.find((item) => item.id === reg.scrimId);
          return `
            <div class="organizer-item">
              <div>
                <strong>${esc(reg.team)}</strong>
                <small>${esc(reg.captain)} · ${scrim ? esc(scrim.title) : 'X3 removido'} · ${esc(reg.contact)}</small>
              </div>
            </div>`;
        }).join('')
      : '<p class="organizer-empty">Nenhuma inscrição recebida.</p>';

    challengeList.innerHTML = challenges.length
      ? challenges.slice().reverse().map((challenge) => `
          <div class="organizer-item">
            <div>
              <strong>${esc(challenge.guild)} [${esc(challenge.tag)}]</strong>
              <small>${esc(challenge.format)} · ${longDate(challenge.date)} · ${esc(challenge.contact)}</small>
            </div>
          </div>`).join('')
      : '<p class="organizer-empty">Nenhum desafio recebido.</p>';

    const resultList = $('#resultAdminList');
    if (resultList) {
      const results = getResults();
      resultList.innerHTML = results.length
        ? results.map((item) => `
            <div class="organizer-item">
              <div>
                <strong>${esc(item.a)} ${Number(item.sa)} × ${Number(item.sb)} ${esc(item.b)}</strong>
                <small>${longDate(item.date)}${item.mvp ? ` · MVP ${esc(item.mvp)}` : ''}${item.custom ? '' : ' · exemplo'}</small>
              </div>
              <button class="icon-btn" data-del-result="${esc(item.id)}" aria-label="Remover resultado">
                <svg class="icon"><use href="#i-close"/></svg>
              </button>
            </div>`).join('')
        : '<p class="organizer-empty">Nenhum resultado registrado.</p>';
    }
    if (cloudMode) window.dispatchEvent(new CustomEvent('asteryn:admin-lists'));
  }

  function renderResults() {
    const list = $('#resultsList');
    if (!list) return;
    const results = getResults();
    list.innerHTML = results.map((item) => {
      const { day, month } = dateParts(item.date);
      const aWins = Number(item.sa) >= Number(item.sb);
      return `
        <div class="result-row">
          <span class="result-date">${day} ${month}</span>
          <div class="result-teams">
            <strong class="${aWins ? 'is-win' : ''}">${esc(item.a)}</strong>
            <span class="result-score">${Number(item.sa)} <i>×</i> ${Number(item.sb)}</span>
            <strong class="${aWins ? '' : 'is-win'}">${esc(item.b)}</strong>
          </div>
          <span class="result-mvp">${item.mvp ? `<svg class="icon"><use href="#i-crown"/></svg> MVP · ${esc(item.mvp)}` : ''}</span>
        </div>`;
    }).join('');
    const empty = $('#resultsEmpty');
    if (empty) empty.hidden = results.length > 0;
  }

  function renderBracket() {
    const hidden = getExamples().bracket;
    const content = $('#bracketContent');
    const empty = $('#bracketEmpty');
    if (content) content.hidden = hidden;
    if (empty) empty.hidden = !hidden;
  }

  /* Próximo evento com contagem regressiva */
  let countdownTimer = null;
  function renderNextEvent() {
    const box = $('#nextEvent');
    if (!box) return;
    window.clearInterval(countdownTimer);
    const now = Date.now();
    const next = getScrims()
      .filter((scrim) => scrim.status !== 'closed' && scrim.status !== 'done')
      .map((scrim) => {
        const [h, m] = String(scrim.time || '00:00').split(':').map(Number);
        const d = parseDate(scrim.date);
        d.setHours(h || 0, m || 0, 0, 0);
        return { scrim, at: d.getTime() };
      })
      .filter((item) => item.at > now)
      .sort((a, b) => a.at - b.at)[0];

    if (!next) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = `
      <div class="next-info">
        <span class="next-kicker"><span class="pulse-dot"></span> Próximo evento</span>
        <strong>${esc(next.scrim.title)}</strong>
        <small>${longDate(next.scrim.date)} · ${esc(next.scrim.time)} · ${esc(next.scrim.map)}</small>
      </div>
      <div class="next-clock" aria-hidden="true">
        <div><b data-cd="d">00</b><span>dias</span></div>
        <div><b data-cd="h">00</b><span>horas</span></div>
        <div><b data-cd="m">00</b><span>min</span></div>
        <div><b data-cd="s">00</b><span>seg</span></div>
      </div>`;
    const tick = () => {
      let diff = Math.max(0, Math.floor((next.at - Date.now()) / 1000));
      const parts = { d: Math.floor(diff / 86400) };
      diff %= 86400; parts.h = Math.floor(diff / 3600);
      diff %= 3600; parts.m = Math.floor(diff / 60); parts.s = diff % 60;
      Object.entries(parts).forEach(([key, value]) => {
        const el = box.querySelector(`[data-cd="${key}"]`);
        if (el) el.textContent = String(value).padStart(2, '0');
      });
      if (next.at <= Date.now()) renderNextEvent();
    };
    tick();
    countdownTimer = window.setInterval(tick, 1000);
  }

  const celebrate = () => window.dispatchEvent(new CustomEvent('asteryn:celebrate'));

  function refreshAll() {
    applySiteSettings(true);
    renderRoster();
    renderScrims();
    renderResults();
    renderBracket();
    populateSignupSelect();
    renderOrganizer();
  }

  function initOrganizer() {
    const form = $('#organizerForm');
    const type = $('#orgType');
    if (type) {
      type.addEventListener('change', toggleOrganizerFields);
      toggleOrganizerFields();
    }
    if (!form) return;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const data = Object.fromEntries(new FormData(form).entries());
      const isExternal = data.type === 'external';
      const custom = getCustomScrims();
      custom.push({
        id: `c${Date.now()}`,
        type: data.type,
        category: MODES[data.category] ? data.category : 'x3',
        title: String(data.title || '').trim(),
        opponent: isExternal ? String(data.opponent || '').trim() : '',
        date: data.date,
        time: data.time,
        map: data.map,
        format: data.format,
        slots: isExternal ? 2 : Math.max(2, Number(data.slots) || 8),
        filled: 0,
        status: 'open',
        prize: isExternal
          ? String(data.prize || 'A confirmar').trim()
          : String(data.prizeInternal || 'Treino oficial').trim(),
        custom: true
      });
      store.set(KEYS.scrims, custom);

      renderScrims();
      populateSignupSelect();
      renderOrganizer();
      form.reset();
      toggleOrganizerFields();
      toast('Novo evento adicionado à agenda.');
      celebrate();
    });

    const resultForm = $('#resultForm');
    if (resultForm) {
      resultForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!resultForm.reportValidity()) return;
        const data = Object.fromEntries(new FormData(resultForm).entries());
        const score = (value) => Math.min(99, Math.max(0, Math.round(Number(value) || 0)));
        const list = getCustomResults();
        list.push({
          id: `r${Date.now()}`,
          date: data.date,
          a: cleanText(data.a, 'ΛSTΞRYN'),
          b: cleanText(data.b, 'Adversário'),
          sa: score(data.sa),
          sb: score(data.sb),
          mvp: String(data.mvp || '').trim(),
          custom: true
        });
        store.set(KEYS.results, list);
        renderResults();
        renderOrganizer();
        resultForm.reset();
        toast('Resultado registrado.');
        celebrate();
      });
    }

    const clearEx = $('#clearExamples');
    if (clearEx) {
      clearEx.addEventListener('click', () => {
        if (!window.confirm('Remover todos os exemplos (eventos, resultados e chaveamento)? Seus próprios eventos continuam.')) return;
        setExamples({ scrims: DEFAULT_SCRIMS.map((s) => s.id), results: DEFAULT_RESULTS.map((r) => r.id), bracket: true });
        refreshAll();
        toast('Exemplos removidos.');
      });
    }
    const restoreEx = $('#restoreExamples');
    if (restoreEx) {
      restoreEx.addEventListener('click', () => {
        store.remove(KEYS.examples);
        refreshAll();
        toast('Exemplos restaurados.');
      });
    }

    const reset = $('#resetData');
    if (reset) {
      reset.addEventListener('click', () => {
        const confirmed = window.confirm('Apagar todas as inscrições, desafios e eventos criados neste navegador? As informações e o elenco personalizados serão mantidos.');
        if (!confirmed) return;
        [KEYS.regs, KEYS.challenges, KEYS.scrims, KEYS.joins, KEYS.results].forEach((key) => store.remove(key));
        renderResults();
        renderScrims();
        populateSignupSelect();
        renderOrganizer();
        toast('Dados operacionais apagados.');
      });
    }
  }

  /* =========================================================
     Site editor
     ========================================================= */
  let editorRoster = [];

  function activateEditorTab(name) {
    $$('.editor-tab').forEach((tab) => {
      const active = tab.dataset.editorTab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    $$('.editor-panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.dataset.editorPanel === name);
    });
  }

  function populateEditor() {
    const form = $('#editorForm');
    if (!form) return;
    const site = getSite();
    const fields = {
      editGuildId: site.guildId,
      editFounded: site.founded,
      editServer: site.server,
      editTimezone: site.timezone,
      editMembers: site.members,
      editMemberCap: site.memberCap,
      editFounder: site.founder,
      editFounderRole: site.founderRole,
      editLanguage: site.language,
      editFocus: site.focus,
      editTrainingDays: site.trainingDays,
      editTrainingHours: site.trainingHours,
      editTrainingTypes: site.trainingTypes,
      editWins: site.wins,
      editWinRate: site.winRate,
      editTitles: site.titles,
      editDiscord: site.discord,
      editInstagram: site.instagram,
      editTiktok: site.tiktok,
      editEmail: site.email
    };

    Object.entries(fields).forEach(([id, value]) => {
      const field = document.getElementById(id);
      if (field) field.value = value ?? '';
    });

    editorRoster = getRoster().map((player, index) => ({
      ...player,
      color: Number(player.color) || ((index % 8) + 1),
      stats: [0, 1, 2].map((statIndex) => ({
        value: player.stats?.[statIndex]?.value ?? '',
        label: player.stats?.[statIndex]?.label ?? ''
      }))
    }));

    renderRosterEditor();
  }

  function renderRosterEditor() {
    const list = $('#rosterEditorList');
    if (!list) return;
    const count = $('#editorRosterCount');
    if (count) count.textContent = `${editorRoster.length} jogador${editorRoster.length === 1 ? '' : 'es'}`;

    if (!editorRoster.length) {
      list.innerHTML = '<p class="editor-empty">Nenhum jogador no elenco. Adicione o primeiro abaixo.</p>';
      return;
    }

    list.innerHTML = editorRoster.map((player) => {
      const role = roleKey(player.role);
      const status = STATUSES[player.status] ? player.status : 'on';
      const color = Math.min(8, Math.max(1, Number(player.color) || 1));

      return `
        <div class="editor-player" data-player-id="${esc(player.id)}">
          <div class="editor-player-head">
            <span class="avatar avatar--editor av-${color}" data-player-avatar>${esc(getInitials(player.name))}</span>
            <div class="editor-player-title">
              <strong data-player-title>${esc(player.name || 'Novo jogador')}</strong>
              <small data-player-sub>${ROLES[role]} · ${STATUSES[status]}</small>
            </div>
            <button class="icon-btn" type="button" data-remove-player="${esc(player.id)}" aria-label="Remover ${esc(player.name || 'jogador')}">
              <svg class="icon"><use href="#i-close"/></svg>
            </button>
          </div>
          <div class="editor-player-grid">
            <div class="field">
              <label>Nome</label>
              <input type="text" data-field="name" maxlength="20" placeholder="Nome do jogador" value="${esc(player.name)}" autocomplete="off">
            </div>
            <div class="field">
              <label>Tag</label>
              <input type="text" data-field="tag" maxlength="8" placeholder="#A0" value="${esc(player.tag)}" autocomplete="off">
            </div>
            <div class="field">
              <label>Função</label>
              <select data-field="role">
                <optgroup label="Jogadores">
                  ${Object.entries(PLAYER_ROLES).map(([value, label]) => `<option value="${value}"${role === value ? ' selected' : ''}>${label}</option>`).join('')}
                </optgroup>
                <optgroup label="Staff (não joga)">
                  ${Object.entries(STAFF_ROLE_LABELS).map(([value, label]) => `<option value="${value}"${role === value ? ' selected' : ''}>${label}</option>`).join('')}
                </optgroup>
              </select>
            </div>
            <div class="field">
              <label>Status</label>
              <select data-field="status">
                ${Object.entries(STATUSES).map(([value, label]) => `<option value="${value}"${status === value ? ' selected' : ''}>${label}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="editor-stats">
            ${[0, 1, 2].map((statIndex) => {
              const stat = player.stats[statIndex] || { value: '', label: '' };
              return `
                <div class="editor-stat">
                  <span>Estatística ${statIndex + 1}</span>
                  <div class="editor-stat-row">
                    <input type="text" data-stat-index="${statIndex}" data-stat-field="value" maxlength="8" placeholder="2.48" value="${esc(stat.value)}" aria-label="Valor da estatística ${statIndex + 1}">
                    <input type="text" data-stat-index="${statIndex}" data-stat-field="label" maxlength="8" placeholder="K/D" value="${esc(stat.label)}" aria-label="Legenda da estatística ${statIndex + 1}">
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    }).join('');
  }

  function syncEditorPlayer(target) {
    const card = target.closest('.editor-player');
    if (!card) return;
    const player = editorRoster.find((item) => item.id === card.dataset.playerId);
    if (!player) return;

    const field = target.dataset.field;
    if (field) {
      player[field] = target.value;
      if (field === 'name') {
        const avatar = card.querySelector('[data-player-avatar]');
        const title = card.querySelector('[data-player-title]');
        if (avatar) avatar.textContent = getInitials(target.value);
        if (title) title.textContent = target.value.trim() || 'Novo jogador';
      }
      if (field === 'role' || field === 'status') {
        const sub = card.querySelector('[data-player-sub]');
        if (sub) sub.textContent = `${ROLES[roleKey(player.role)]} · ${STATUSES[player.status] || 'ON'}`;
      }
      return;
    }

    const statIndex = Number(target.dataset.statIndex);
    const statField = target.dataset.statField;
    if (Number.isInteger(statIndex) && (statField === 'value' || statField === 'label')) {
      if (!player.stats[statIndex]) player.stats[statIndex] = { value: '', label: '' };
      player.stats[statIndex][statField] = target.value;
    }
  }

  function openEditor(tab = 'guild') {
    populateEditor();
    activateEditorTab(tab);
    openModal('editorModal');
    window.setTimeout(() => {
      const panel = $('#editorModal .modal-panel');
      if (panel) panel.scrollTop = 0;
    }, 70);
  }

  function saveEditor(form) {
    const blankPlayer = editorRoster.find((player) => !String(player.name || '').trim());
    if (blankPlayer) {
      activateEditorTab('roster');
      toast('Dê um nome para todos os jogadores antes de salvar.', true);
      const firstEmpty = $('#rosterEditorList [data-field="name"]');
      if (firstEmpty) {
        firstEmpty.focus();
        firstEmpty.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());
    const memberCap = Number(cleanNumber(data.memberCap, DEFAULT_SITE.memberCap, 1, 9999));
    const members = Math.min(memberCap, Number(cleanNumber(data.members, DEFAULT_SITE.members, 0, 9999)));

    const site = {
      guildId: normalizeGuildId(data.guildId),
      founded: cleanText(data.founded, DEFAULT_SITE.founded),
      server: cleanText(data.server, DEFAULT_SITE.server),
      members: String(members),
      memberCap: String(memberCap),
      timezone: cleanText(data.timezone, DEFAULT_SITE.timezone),
      trainingDays: cleanText(data.trainingDays, DEFAULT_SITE.trainingDays),
      trainingHours: cleanText(data.trainingHours, DEFAULT_SITE.trainingHours),
      trainingTypes: cleanText(data.trainingTypes, DEFAULT_SITE.trainingTypes),
      language: cleanText(data.language, DEFAULT_SITE.language),
      focus: cleanText(data.focus, DEFAULT_SITE.focus),
      founder: cleanText(data.founder, DEFAULT_SITE.founder),
      founderRole: cleanText(data.founderRole, DEFAULT_SITE.founderRole),
      wins: cleanNumber(data.wins, DEFAULT_SITE.wins, 0, 999999),
      winRate: cleanNumber(data.winRate, DEFAULT_SITE.winRate, 0, 100),
      titles: cleanNumber(data.titles, DEFAULT_SITE.titles, 0, 9999),
      discord: cleanText(data.discord, DEFAULT_SITE.discord),
      instagram: cleanText(data.instagram, DEFAULT_SITE.instagram),
      tiktok: cleanText(data.tiktok, DEFAULT_SITE.tiktok),
      email: cleanText(data.email, DEFAULT_SITE.email)
    };

    const roster = editorRoster.map((player, index) => {
      const tag = String(player.tag || '').trim();
      return {
        id: player.id || `p${Date.now()}${index}`,
        name: String(player.name || '').trim(),
        tag: tag ? (tag.startsWith('#') ? tag : `#${tag}`) : '#A0',
        role: roleKey(player.role),
        status: STATUSES[player.status] ? player.status : 'on',
        color: Math.min(8, Math.max(1, Number(player.color) || ((index % 8) + 1))),
        stats: [0, 1, 2].map((statIndex) => ({
          value: String(player.stats?.[statIndex]?.value ?? '').trim(),
          label: String(player.stats?.[statIndex]?.label ?? '').trim()
        }))
      };
    });

    store.set(KEYS.site, site);
    store.set(KEYS.roster, roster);
    refreshAll();
    closeModal($('#editorModal'));
    toast('Site atualizado com as informações da guilda.');
    celebrate();
  }

  function resetEditor() {
    const confirmed = window.confirm('Voltar para as informações publicadas (ou o padrão, se nada foi publicado)? Suas alterações não publicadas serão apagadas.');
    if (!confirmed) return;
    store.remove(KEYS.site);
    store.remove(KEYS.roster);
    store.remove(KEYS.examples);
    store.remove(KEYS.results);
    populateEditor();
    refreshAll();
    toast('Informações padrão restauradas.');
  }

  /* =========================================================
     Publicar para todos (grava data/config.json no GitHub)
     ========================================================= */
  const TOKEN_KEY = 'asteryn.token.v1';

  const buildConfig = () => ({
    version: 1,
    updatedAt: new Date().toISOString(),
    site: getSite(),
    roster: getRoster(),
    examples: getExamples(),
    scrims: getCustomScrims(),
    results: getCustomResults()
  });

  const guessRepo = () => {
    const match = location.hostname.match(/^([^.]+)\.github\.io$/i);
    const repo = location.pathname.split('/').filter(Boolean)[0];
    if (match && repo && !repo.includes('.')) return `${match[1]}/${repo}`;
    return '';
  };

  const setPubStatus = (message, isError = false) => {
    const status = $('#pubStatus');
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  };

  async function publishConfig() {
    const repoField = $('#pubRepo');
    const tokenField = $('#pubToken');
    const button = $('#publishBtn');
    const repo = String(repoField.value || '').trim();
    const token = String(tokenField.value || '').trim();

    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
      setPubStatus('Informe o repositório no formato usuario/nome (ex.: robertojrnunes-lang/asteryn).', true);
      repoField.focus();
      return;
    }
    if (!token) {
      setPubStatus('Cole o token do GitHub. O passo a passo está logo abaixo.', true);
      tokenField.focus();
      return;
    }

    const remember = $('#pubRemember');
    if (remember && remember.checked) store.set(TOKEN_KEY, token); else store.remove(TOKEN_KEY);
    store.set(`${TOKEN_KEY}.repo`, repo);

    const api = `https://api.github.com/repos/${repo}/contents/data/config.json`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    };

    button.disabled = true;
    setPubStatus('Publicando…');
    try {
      let sha;
      const current = await fetch(api, { headers });
      if (current.ok) {
        sha = (await current.json()).sha;
      } else if (current.status !== 404) {
        throw Object.assign(new Error('read'), { status: current.status });
      }

      const bytes = new TextEncoder().encode(JSON.stringify(buildConfig(), null, 2));
      let binary = '';
      bytes.forEach((byte) => { binary += String.fromCharCode(byte); });

      const response = await fetch(api, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Atualizar dados do site', content: btoa(binary), ...(sha ? { sha } : {}) })
      });
      if (!response.ok) throw Object.assign(new Error('write'), { status: response.status });

      setPubStatus('Publicado! O site de todos atualiza em cerca de 1 minuto (pode precisar atualizar a página).');
      toast('Publicado para todos!');
      celebrate();
    } catch (error) {
      const status = error.status;
      let message = 'Não foi possível publicar. Verifique sua conexão e tente de novo.';
      if (status === 401) message = 'Token inválido ou expirado. Gere um novo token.';
      else if (status === 403 || status === 404) message = 'Sem permissão ou repositório errado. Confira o nome do repositório e se o token tem "Contents: Read and write" nele.';
      else if (status === 409 || status === 422) message = 'Conflito ao gravar. Tente publicar de novo.';
      setPubStatus(message, true);
      toast('Falha ao publicar.', true);
    } finally {
      button.disabled = false;
    }
  }

  function downloadConfig() {
    const blob = new Blob([JSON.stringify(buildConfig(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'config.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    setPubStatus('config.json baixado. Para publicar manualmente, envie-o para uma pasta chamada "data" no repositório.');
  }

  function initPublish() {
    const repoField = $('#pubRepo');
    const tokenField = $('#pubToken');
    if (!repoField || !tokenField) return;
    repoField.value = store.get(`${TOKEN_KEY}.repo`, '') || guessRepo();
    const saved = store.get(TOKEN_KEY, '');
    if (saved) {
      tokenField.value = saved;
      const remember = $('#pubRemember');
      if (remember) remember.checked = true;
    }
    $('#publishBtn').addEventListener('click', publishConfig);
    $('#downloadConfigBtn').addEventListener('click', downloadConfig);
    [repoField, tokenField].forEach((field) => {
      field.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') { event.preventDefault(); publishConfig(); }
      });
    });
  }

  async function loadRemoteConfig() {
    if (location.protocol === 'file:') return;
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 4000);
      const response = await fetch(`data/config.json?v=${Date.now()}`, { cache: 'no-store', signal: controller.signal });
      window.clearTimeout(timer);
      if (!response.ok) return;
      const data = await response.json();
      if (data && typeof data === 'object' && !Array.isArray(data)) remote = data;
    } catch (error) { /* sem config publicada: usa o padrão */ }
  }

  function startFromScratch() {
    const confirmed = window.confirm('Começar do zero? Isso remove o elenco de exemplo, zera os números (vitórias, títulos, membros) e esconde os eventos, resultados e chaveamento de exemplo. Depois é só preencher com os dados da sua guilda. "Restaurar padrão" desfaz.');
    if (!confirmed) return;
    store.set(KEYS.roster, []);
    store.set(KEYS.site, { ...getSite(), members: '0', wins: '0', winRate: '0', titles: '0' });
    setExamples({ scrims: DEFAULT_SCRIMS.map((s) => s.id), results: DEFAULT_RESULTS.map((r) => r.id), bracket: true });
    populateEditor();
    activateEditorTab('guild');
    refreshAll();
    toast('Pronto! Agora preencha os dados da sua guilda e adicione seus jogadores.');
  }

  function initEditor() {
    const form = $('#editorForm');
    if (!form) return;

    $$('.editor-tab').forEach((tab) => {
      tab.addEventListener('click', () => activateEditorTab(tab.dataset.editorTab));
    });

    const list = $('#rosterEditorList');
    if (list) {
      list.addEventListener('input', (event) => syncEditorPlayer(event.target));
      list.addEventListener('change', (event) => syncEditorPlayer(event.target));
      list.addEventListener('click', (event) => {
        const remove = event.target.closest('[data-remove-player]');
        if (!remove) return;
        editorRoster = editorRoster.filter((player) => player.id !== remove.dataset.removePlayer);
        renderRosterEditor();
      });
    }

    const addPlayer = $('#addPlayerBtn');
    if (addPlayer) {
      addPlayer.addEventListener('click', () => {
        editorRoster.push({
          id: `p${Date.now()}`,
          name: '',
          tag: '#A0',
          role: 'rush',
          status: 'on',
          color: (editorRoster.length % 8) + 1,
          stats: [
            { value: '', label: 'K/D' },
            { value: '', label: 'Win' },
            { value: '', label: 'MVP' }
          ]
        });
        renderRosterEditor();
        const cards = $$('#rosterEditorList .editor-player');
        const last = cards[cards.length - 1];
        if (!last) return;
        const nameField = last.querySelector('[data-field="name"]');
        if (nameField) nameField.focus();
        last.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      saveEditor(form);
    });

    const reset = $('#resetSiteBtn');
    if (reset) reset.addEventListener('click', resetEditor);
    const scratch = $('#scratchBtn');
    if (scratch) scratch.addEventListener('click', startFromScratch);
  }

  /* =========================================================
     Join form
     ========================================================= */
  function initJoinForm() {
    const form = $('#joinForm');
    if (!form) return;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const data = Object.fromEntries(new FormData(form).entries());
      const joins = store.get(KEYS.joins, []);
      const row = {
        nick: String(data.nick || '').trim(),
        uid: String(data.uid || '').trim(),
        role: data.role,
        rank: data.rank,
        discord: String(data.discord || '').trim(),
        avail: data.avail,
        why: String(data.why || '').trim()
      };
      if (cloudMode) {
        const result = hooks().submit ? await hooks().submit('joins', row) : { ok: false, message: 'Serviço indisponível.' };
        if (!result.ok) {
          toast(result.message, true);
          return;
        }
      } else {
        joins.push({ id: `j${Date.now()}`, ...row, createdAt: new Date().toISOString() });
        store.set(KEYS.joins, joins);
      }

      form.reset();
      toast('Candidatura enviada! Fique de olho no Discord em até 48h.');
      celebrate();
    });
  }

  /* =========================================================
     Copy guild ID
     ========================================================= */
  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      toast(`ID "${value}" copiado!`);
    } catch (error) {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        toast(`ID "${value}" copiado!`);
      } catch (fallbackError) {
        toast('Não foi possível copiar. Copie manualmente: ' + value, true);
      }
      textarea.remove();
    }
  }

  /* =========================================================
     Rules download
     ========================================================= */
  const buildRules = () => {
    const site = getSite();
    const c = contactInfo(site);
    return `ΛSTΞRYN — REGRAS OFICIAIS (v2026.1)
Atualizado em 03/12/2026

ARMAMENTO
- Desert: permitida apenas no 1º round
- UMP e XM8: liberadas a partir do 2º round
- M1014 (se o criador quiser colocar): se valer peito, apenas 1 por time; se for só capa, está liberada

PERSONAGENS (EQUIPE)
- Permitidos: Alok, Moco, Kelly, Maxim, Dboas e Leon

PETS
- Todos são permitidos, exceto o Drakinho

PROIBIDO
- Subir nas casas ou em telhados
- Segurar dedo de M1014

PERMITIDO
- Skipping de gelo
- Subir em contenders
- Pegar pé nas escadas (subir na ponta e pular)

CONTATO OFICIAL
Discord: ${c.labels.discordLabel}
Instagram: ${c.labels.instagramLabel}
E-mail: ${c.labels.emailLabel}
ID da guilda: #${String(site.guildId || DEFAULT_SITE.guildId).replace(/^#/, '')}
`;
  };

  function initRulesDownload() {
    const button = $('#downloadRules');
    if (!button) return;
    button.addEventListener('click', () => {
      const blob = new Blob([buildRules()], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'regulamento-asteryn.txt';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1200);
      toast('Regulamento baixado.');
    });
  }

  /* =========================================================
     Navigation, scroll & progress
     ========================================================= */
  const header = $('#siteHeader');
  const navToggle = $('#navToggle');

  function closeMobileNav() {
    if (!header || !header.classList.contains('is-open')) return;
    header.classList.remove('is-open');
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.innerHTML = '<svg class="icon"><use href="#i-menu"/></svg>';
    }
  }

  function initNavigation() {
    if (navToggle) {
      navToggle.addEventListener('click', () => {
        const open = header.classList.toggle('is-open');
        navToggle.setAttribute('aria-expanded', String(open));
        navToggle.innerHTML = `<svg class="icon"><use href="#${open ? 'i-close' : 'i-menu'}"/></svg>`;
      });
    }

    document.addEventListener('pointerdown', (event) => {
      if (header && header.classList.contains('is-open') && !event.target.closest('.site-header')) {
        closeMobileNav();
      }
    }, true);

    $$('.nav a').forEach((link) => link.addEventListener('click', closeMobileNav));

    const progress = $('#scrollProgress');
    const navLinks = $$('.nav a');
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    function onScroll() {
      const y = window.scrollY || document.documentElement.scrollTop;
      if (header) header.classList.toggle('is-scrolled', y > 12);
      if (progress) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.width = `${max > 0 ? Math.min(100, (y / max) * 100) : 0}%`;
      }
      let current = null;
      sections.forEach((section) => {
        const top = section.getBoundingClientRect().top + y;
        if (top <= y + 130) current = section;
      });
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', Boolean(current) && link.getAttribute('href') === `#${current.id}`);
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  /* =========================================================
     Tabs, filters & global click delegation
     ========================================================= */
  function initTabsAndFilters() {
    $$('.tab').forEach((tab) => {
      tab.addEventListener('click', () => activateTab(tab.dataset.tab));
    });

    $$('#scrimFilters .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        $$('#scrimFilters .chip').forEach((item) => item.classList.toggle('is-active', item === chip));
        scrimFilter = chip.dataset.filter;
        renderScrims();
      });
    });

    $$('[data-roster-filter]').forEach((button) => {
      button.addEventListener('click', () => {
        rosterFilter = button.dataset.rosterFilter;
        $$('[data-roster-filter]').forEach((item) => item.classList.toggle('is-active', item === button));
        applyRosterFilter();
      });
    });
  }

  function initGlobalClicks() {
    document.addEventListener('click', (event) => {
      const opener = event.target.closest('[data-open]');
      if (opener) {
        event.preventDefault();
        if ((opener.dataset.open === 'editorModal' || opener.dataset.open === 'organizerModal') && hooks().guard && !hooks().guard()) return;
        if (opener.dataset.open === 'editorModal') {
          openEditor(opener.dataset.editorTabTarget || 'guild');
        } else {
          openModal(opener.dataset.open);
        }
        return;
      }

      const filterLink = event.target.closest('[data-scrim-filter]');
      if (filterLink) {
        event.preventDefault();
        activateTab('agenda');
        scrimFilter = filterLink.dataset.scrimFilter;
        $$('#scrimFilters .chip').forEach((chip) => {
          chip.classList.toggle('is-active', chip.dataset.filter === scrimFilter);
        });
        renderScrims();
        const section = $('#x3');
        if (section) section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        return;
      }

      const closer = event.target.closest('[data-close]');
      if (closer) {
        event.preventDefault();
        closeModal(closer.closest('.modal'));
        return;
      }

      const signup = event.target.closest('[data-signup]');
      if (signup) {
        openSignup(signup.dataset.signup);
        return;
      }

      const tabLink = event.target.closest('[data-tab-link]');
      if (tabLink) {
        activateTab(tabLink.dataset.tabLink);
        const section = $('#x3');
        if (section) section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        return;
      }

      const del = event.target.closest('[data-del-scrim]');
      if (del) {
        const scrim = getScrims().find((item) => item.id === del.dataset.delScrim);
        if (!scrim) return;
        if (!window.confirm(`Remover "${scrim.title}" da agenda?`)) return;
        if (scrim.custom) {
          store.set(KEYS.scrims, getCustomScrims().filter((item) => item.id !== scrim.id));
        } else {
          const ex = getExamples();
          setExamples({ ...ex, scrims: [...new Set([...ex.scrims, scrim.id])] });
        }
        store.set(KEYS.regs, getRegs().filter((reg) => reg.scrimId !== scrim.id));
        renderScrims();
        populateSignupSelect();
        renderOrganizer();
        toast('Evento removido da agenda.');
        return;
      }

      const delResult = event.target.closest('[data-del-result]');
      if (delResult) {
        const id = delResult.dataset.delResult;
        if (!window.confirm('Remover este resultado?')) return;
        if (DEFAULT_RESULTS.some((item) => item.id === id)) {
          const ex = getExamples();
          setExamples({ ...ex, results: [...new Set([...ex.results, id])] });
        } else {
          store.set(KEYS.results, getCustomResults().filter((item) => item.id !== id));
        }
        renderResults();
        renderOrganizer();
        toast('Resultado removido.');
        return;
      }

      const copy = event.target.closest('[data-copy]');
      if (copy) {
        copyText(copy.dataset.copy);
        return;
      }

      if (event.target.classList.contains('modal')) {
        closeModal(event.target);
      }
    });

    document.addEventListener('keydown', (event) => {
      const open = $('.modal.is-open');
      if (event.key === 'Escape' && open) {
        closeModal(open);
        return;
      }
      if (event.key === 'Tab' && open) trapFocus(event, open);
    });
  }

  /* =========================================================
     Reveal & counters
     ========================================================= */
  function initReveal() {
    const items = $$('.reveal:not(.is-visible)');
    if (!items.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((item) => observer.observe(item));
  }

  function initCounters() {
    const items = $$('[data-count]');
    if (!items.length) return;

    const run = (element) => {
      const target = Number(element.dataset.count) || 0;
      const suffix = element.dataset.suffix || '';
      if (reduceMotion) {
        element.textContent = `${target}${suffix}`;
        return;
      }
      const duration = 1600;
      const start = performance.now();
      const frame = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        element.textContent = `${Math.round(target * eased)}${suffix}`;
        if (progress < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    };

    if (!('IntersectionObserver' in window)) {
      items.forEach(run);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        run(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.5 });
    items.forEach((item) => observer.observe(item));
  }

  /* =========================================================
     Hero particles
     ========================================================= */
  function initParticles() {
    const canvas = $('#particles');
    if (!canvas || reduceMotion) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const hero = $('#inicio') || canvas.parentElement;

    let width = 0;
    let height = 0;
    let particles = [];
    let running = true;
    const pointer = { x: -9999, y: -9999, on: false, power: 0 };
    const REACH = 170;

    const spawn = (x, y, burst) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = burst ? Math.random() * 3 + 1.2 : (Math.random() - 0.5) * 0.3;
      return {
        x: x ?? Math.random() * width,
        y: y ?? Math.random() * height,
        vx: burst ? Math.cos(angle) * speed : (Math.random() - 0.5) * 0.3,
        vy: burst ? Math.sin(angle) * speed : (Math.random() - 0.5) * 0.3,
        r: Math.random() * 1.6 + 0.6,
        a: Math.random() * 0.4 + 0.2,
        life: burst ? 1 : 0
      };
    };

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(90, Math.max(32, Math.floor((width * height) / 18000)));
      particles = Array.from({ length: count }, () => spawn());
    }

    function setPointer(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = clientX - rect.left;
      pointer.y = clientY - rect.top;
      pointer.on = true;
    }
    function leave() { pointer.on = false; }
    function burst(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      for (let i = 0; i < 14; i += 1) particles.push(spawn(x, y, true));
      /* onda de choque: empurra quem está perto */
      particles.forEach((q) => {
        const dx = q.x - x; const dy = q.y - y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 260) { const f = (1 - d / 260) * 5; q.vx += (dx / d) * f; q.vy += (dy / d) * f; }
      });
    }

    hero.addEventListener('pointermove', (e) => setPointer(e.clientX, e.clientY));
    hero.addEventListener('pointerleave', leave);
    hero.addEventListener('pointerdown', (e) => { setPointer(e.clientX, e.clientY); burst(e.clientX, e.clientY); });
    hero.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') window.setTimeout(leave, 600); });
    hero.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) setPointer(t.clientX, t.clientY); }, { passive: true });
    hero.addEventListener('touchend', () => window.setTimeout(leave, 600), { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        const visible = entries[0].isIntersecting;
        if (visible && !running) { running = true; draw(); }
        running = visible;
      }, { threshold: 0 }).observe(hero);
    }

    function draw() {
      if (!running) return;
      context.clearRect(0, 0, width, height);
      pointer.power += ((pointer.on ? 1 : 0) - pointer.power) * 0.08;

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const q = particles[i];
        if (q.life) { q.life -= 0.012; if (q.life <= 0) { particles.splice(i, 1); continue; } }

        /* o mouse/dedo atrai suavemente e faz as partículas girarem em volta */
        if (pointer.power > 0.02) {
          const dx = pointer.x - q.x;
          const dy = pointer.y - q.y;
          const d = Math.hypot(dx, dy);
          if (d < REACH && d > 1) {
            const k = (1 - d / REACH) * pointer.power;
            q.vx += (dx / d) * k * 0.06 + (-dy / d) * k * 0.09;
            q.vy += (dy / d) * k * 0.06 + (dx / d) * k * 0.09;
          }
        }
        q.vx *= 0.985; q.vy *= 0.985;
        const sp = Math.hypot(q.vx, q.vy);
        if (sp < 0.12) { q.vx += (Math.random() - 0.5) * 0.02; q.vy += (Math.random() - 0.5) * 0.02; }
        if (sp > 3.2) { q.vx *= 3.2 / sp; q.vy *= 3.2 / sp; }
        q.x += q.vx; q.y += q.vy;
        if (q.x < -12) q.x = width + 12;
        if (q.x > width + 12) q.x = -12;
        if (q.y < -12) q.y = height + 12;
        if (q.y > height + 12) q.y = -12;

        const near = pointer.power > 0.02 ? Math.max(0, 1 - Math.hypot(pointer.x - q.x, pointer.y - q.y) / REACH) * pointer.power : 0;
        context.beginPath();
        context.arc(q.x, q.y, q.r + near * 2.2, 0, Math.PI * 2);
        context.fillStyle = `rgba(${127 + near * 90}, 227, 255, ${Math.min(1, q.a + near * 0.6) * (q.life ? q.life : 1)})`;
        context.fill();
      }

      for (let i = 0; i < particles.length; i += 1) {
        for (let j = i + 1; j < particles.length; j += 1) {
          const a = particles[i];
          const b = particles[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance < 118) {
            context.beginPath();
            context.moveTo(a.x, a.y);
            context.lineTo(b.x, b.y);
            context.strokeStyle = `rgba(46, 139, 255, ${0.13 * (1 - distance / 118)})`;
            context.lineWidth = 1;
            context.stroke();
          }
        }
        if (pointer.power > 0.02) {
          const a = particles[i];
          const d = Math.hypot(a.x - pointer.x, a.y - pointer.y);
          if (d < REACH) {
            context.beginPath();
            context.moveTo(a.x, a.y);
            context.lineTo(pointer.x, pointer.y);
            context.strokeStyle = `rgba(127, 227, 255, ${0.5 * (1 - d / REACH) * pointer.power})`;
            context.lineWidth = 1;
            context.stroke();
          }
        }
      }

      requestAnimationFrame(draw);
    }

    resize();
    draw();
    window.addEventListener('resize', resize);
  }

  /* =========================================================
     Cursor glow
     ========================================================= */
  function initCursorGlow() {
    const glow = $('#cursorGlow');
    if (!glow || reduceMotion) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;

    document.addEventListener('mousemove', (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
    });

    function loop() {
      currentX += (targetX - currentX) * 0.11;
      currentY += (targetY - currentY) * 0.11;
      glow.style.transform = `translate(${currentX}px, ${currentY}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    }
    loop();
  }

  /* =========================================================
     Micro-interactions
     ========================================================= */
  function initTilt() {
    if (reduceMotion) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    $$('[data-tilt]').forEach((card) => {
      if (card.dataset.tiltReady) return;
      card.dataset.tiltReady = '1';
      const strength = Number(card.dataset.tilt) || 4;
      let frame = 0;

      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
        const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);

        if (frame) return;
        frame = requestAnimationFrame(() => {
          const rotateX = ((0.5 - py) * strength).toFixed(2);
          const rotateY = ((px - 0.5) * strength).toFixed(2);
          card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
          frame = 0;
        });
      });

      card.addEventListener('pointerleave', () => {
        if (frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        card.style.transform = '';
        card.style.removeProperty('--mx');
        card.style.removeProperty('--my');
      });
    });
  }

  function initRipple() {
    if (reduceMotion) return;
    document.addEventListener('pointerdown', (event) => {
      const button = event.target.closest('.btn');
      if (!button || button.disabled) return;
      const rect = button.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.25;
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
      button.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 700);
    });
  }

  function initHeroParallax() {
    if (reduceMotion) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const hero = $('#inicio');
    const visual = $('.hero-visual');
    if (!hero || !visual) return;

    let frame = 0;
    hero.addEventListener('pointermove', (event) => {
      const rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        visual.style.transform = `perspective(1000px) translate3d(${(x * 20).toFixed(1)}px, ${(y * 16).toFixed(1)}px, 0) rotateX(${(-y * 2).toFixed(2)}deg) rotateY(${(x * 2).toFixed(2)}deg)`;
        frame = 0;
      });
    });

    hero.addEventListener('pointerleave', () => {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      visual.style.transform = '';
    });
  }

  function initEmblemBurst() {
    const emblem = $('.emblem');
    if (!emblem || reduceMotion) return;
    emblem.addEventListener('click', () => {
      emblem.classList.remove('is-burst');
      void emblem.offsetWidth;
      emblem.classList.add('is-burst');
      window.setTimeout(() => emblem.classList.remove('is-burst'), 950);
    });
  }

  /* =========================================================
     Init
     ========================================================= */
  function initDates() {
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    ['#chDate', '#orgDate'].forEach((selector) => {
      const field = $(selector);
      if (field) field.min = iso;
    });
  }

  function init() {
    const year = $('#year');
    if (year) year.textContent = String(new Date().getFullYear());

    initDates();
    applySiteSettings();
    renderRoster();
    renderScrims();
    renderResults();
    renderBracket();
    populateSignupSelect();
    renderOrganizer();
    initSignupForm();
    initChallengeForm();
    initOrganizer();
    initEditor();
    initPublish();
    initJoinForm();
    initRulesDownload();
    initNavigation();
    initTabsAndFilters();
    initGlobalClicks();
    initReveal();
    initCounters();
    initParticles();
    initCursorGlow();
    initTilt();
    initRipple();
    initHeroParallax();
    initEmblemBurst();
  }

  const api = {
    toast,
    openModal,
    closeModal: (id) => closeModal(document.getElementById(id)),
    getRemote: () => remote,
    setRemote: (value) => { remote = objOr(value); },
    setCounts: (value) => { cloudCounts = objOr(value); },
    renderScrims: () => renderScrims(),
    openSignup: (id) => openSignup(id),
    scrimTitle: (id) => (getScrims().find((scrim) => scrim.id === id) || {}).title || 'Evento removido',
    celebrate
  };

  const start = async () => {
    await loadRemoteConfig();
    if (hooks().beforeInit) {
      try { await hooks().beforeInit(api); } catch (error) { /* segue sem a nuvem */ }
    }
    init();
  };
  if (document.readyState === 'complete') start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
