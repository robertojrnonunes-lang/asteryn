/* ΛSTΞRYN — contas, times e painel de ADM (Supabase). Só roda se config.js estiver preenchido. */
(() => {
  'use strict';
  const CFG = window.ASTERYN_CONFIG || {};
  if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) return;
  const BASE = String(CFG.supabaseUrl).replace(/\/+$/, '');
  const KEY = CFG.supabaseAnonKey;
  const SKEY = 'asteryn.session.v1';
  const $ = (s, c = document) => c.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let api = null, session = null, profile = null, team = null, members = [], teamRegs = [];
  let adminCache = { regs: [], challenges: [], joins: [] };
  try { session = JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { session = null; }

  const saveSession = (s) => {
    session = s;
    try { if (s) localStorage.setItem(SKEY, JSON.stringify(s)); else localStorage.removeItem(SKEY); } catch (e) { /* noop */ }
  };
  const toSession = (d) => (d && d.access_token ? {
    access_token: d.access_token, refresh_token: d.refresh_token,
    expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
    user: { id: d.user.id, email: d.user.email }
  } : null);

  async function call(url, opts) {
    const res = await fetch(url, opts);
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    if (!res.ok) throw Object.assign(new Error((data && (data.msg || data.error_description || data.message)) || 'erro'), { status: res.status, code: data && data.code });
    return data;
  }
  const authCall = (path, body, token) => call(`${BASE}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });

  async function freshToken() {
    if (!session) return null;
    if (session.expires_at * 1000 - Date.now() > 60000) return session.access_token;
    try {
      saveSession(toSession(await authCall('token?grant_type=refresh_token', { refresh_token: session.refresh_token })));
      return session ? session.access_token : null;
    } catch (e) { saveSession(null); return null; }
  }

  async function rest(path, { method = 'GET', body, prefer, anon = false } = {}) {
    const token = anon ? null : await freshToken();
    return call(`${BASE}/rest/v1/${path}`, {
      method,
      headers: {
        apikey: KEY,
        // chaves novas (sb_publishable_...) não são JWT: só enviam Authorization quando há login
        ...(token || KEY.startsWith('eyJ') ? { Authorization: `Bearer ${token || KEY}` } : {}),
        'Content-Type': 'application/json',
        ...(prefer ? { Prefer: prefer } : {})
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  }

  const friendly = (e) => {
    const m = String(e.message || '').toLowerCase();
    if (m.includes('invalid login')) return 'E-mail ou senha incorretos.';
    if (m.includes('already registered') || m.includes('already exists')) return 'Esse e-mail já tem conta. Use "Entrar".';
    if (m.includes('at least')) return 'A senha precisa ter pelo menos 6 caracteres.';
    if (m.includes('not confirmed')) return 'Confirme seu e-mail antes de entrar (veja sua caixa de entrada).';
    if (m.includes('already in team')) return 'Você já está em um time.';
    if (m.includes('invalid code')) return 'Código de convite inválido.';
    if (m.includes('confirmation email')) return 'O Supabase não conseguiu enviar o e-mail de confirmação. Desligue "Confirm email" em Authentication → Sign In / Providers → Email.';
    if (m.includes('database error')) return 'O banco não aceitou o cadastro. Rode o schema.sql de novo no SQL Editor do Supabase.';
    if (m.includes('signups not allowed') || m.includes('signup is disabled')) return 'Cadastros estão desligados no Supabase (Authentication → Sign In / Providers).';
    if (e.status === 429) return 'Muitas tentativas. Espere um pouco e tente de novo.';
    if (e.status === 409 || e.code === '23505') return 'Esse time já está inscrito neste X3.';
    return `Algo deu errado (${e.status || 'sem conexão'}: ${String(e.message || '').slice(0, 140)}).`;
  };

  async function refreshCounts() {
    try {
      const rows = await rest('registration_counts?select=*', { anon: true });
      const map = {};
      (rows || []).forEach((r) => { map[r.scrim_id] = r.total; });
      api.setCounts(map);
    } catch (e) { /* mantém contagem anterior */ }
  }

  async function loadUser() {
    profile = team = null; members = []; teamRegs = [];
    if (session) {
      try {
        const uid = session.user.id;
        profile = (await rest(`profiles?id=eq.${uid}&select=*`))[0] || null;
        const tm = (await rest(`team_members?user_id=eq.${uid}&select=team_id`))[0];
        if (tm) {
          const [t, ms, regs] = await Promise.all([
            rest(`teams?id=eq.${tm.team_id}&select=*`),
            rest(`team_members?team_id=eq.${tm.team_id}&select=user_id`),
            rest(`registrations?team_id=eq.${tm.team_id}&select=*&order=created_at.desc`)
          ]);
          team = t[0] || null; teamRegs = regs || [];
          const ids = ms.map((m) => m.user_id);
          members = ids.length ? await rest(`profiles?id=in.(${ids.join(',')})&select=id,nick,game_uid`) : [];
        }
      } catch (e) { if (e.status === 401) saveSession(null); }
    }
    document.body.classList.toggle('is-admin', !!(profile && profile.is_admin));
  }

  /* ---------- UI ---------- */
  const modalShell = (id, title, inner) => `
    <div class="modal" id="${id}" role="dialog" aria-modal="true" aria-hidden="true">
      <div class="modal-backdrop" data-close></div>
      <div class="modal-panel">
        <button class="modal-close" data-close aria-label="Fechar"><svg class="icon"><use href="#i-close"/></svg></button>
        <span class="kicker"><span class="kicker-line"></span>Conta</span>
        <h3>${title}</h3>${inner}
      </div>
    </div>`;
  const field = (id, label, attrs = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" ${attrs}></div>`;

  function injectUI() {
    document.body.insertAdjacentHTML('beforeend',
      modalShell('authModal', 'Entrar na ΛSTΞRYN', `
        <p class="modal-sub">Capitães e membros entram para gerenciar o time. ADMs entram para editar o site.</p>
        <div class="chips" role="group"><button class="chip is-active" type="button" data-auth-tab="login">Entrar</button><button class="chip" type="button" data-auth-tab="signup">Criar conta</button></div>
        <form id="loginForm" novalidate>
          ${field('lgEmail', 'E-mail', 'name="email" type="email" required maxlength="80" autocomplete="email"')}
          ${field('lgPass', 'Senha', 'name="password" type="password" required minlength="6" maxlength="72" autocomplete="current-password"')}
          <button class="btn btn-primary btn-block" type="submit">Entrar</button>
        </form>
        <form id="signupAcctForm" novalidate hidden>
          <div class="field-row">${field('suNick', 'Nick no jogo', 'name="nick" required maxlength="20"')}${field('suUid', 'UID do Free Fire', 'name="uid" maxlength="20" inputmode="numeric"')}</div>
          ${field('suEmail', 'E-mail', 'name="email" type="email" required maxlength="80" autocomplete="email"')}
          ${field('suPass', 'Senha (mín. 6 caracteres)', 'name="password" type="password" required minlength="6" maxlength="72" autocomplete="new-password"')}
          <button class="btn btn-primary btn-block" type="submit">Criar conta</button>
        </form>
        <p class="auth-msg" id="authMsg" role="status"></p>`) +
      modalShell('accountModal', 'Minha conta', '<div id="accountBody"></div>'));

    const actions = $('.header-actions');
    if (actions) actions.insertAdjacentHTML('afterbegin', '<button class="btn btn-ghost" type="button" id="authBtn">Entrar</button>');
    const publishTab = $('[data-editor-tab="publish"]'); if (publishTab) publishTab.remove();
    const publishPanel = $('#editorPanelPublish'); if (publishPanel) publishPanel.remove();
    bindUI();
  }

  function updateHeader() {
    const btn = $('#authBtn');
    if (!btn) return;
    btn.textContent = session ? (profile && profile.nick) || 'Minha conta' : 'Entrar';
    btn.dataset.open = session ? 'accountModal' : 'authModal';
  }

  const setMsg = (text, isError = false) => {
    const el = $('#authMsg');
    if (el) { el.textContent = text; el.classList.toggle('is-error', isError); }
  };

  function renderAccount() {
    const body = $('#accountBody');
    if (!body) return;
    if (!session) { body.innerHTML = ''; return; }
    const uid = session.user.id;
    const isCaptain = team && team.captain_id === uid;
    const admin = profile && profile.is_admin;

    const teamHtml = team ? `
      <p><strong>${esc(team.name)}</strong> ${team.tag ? `<span class="badge badge--internal">${esc(team.tag)}</span>` : ''}</p>
      <p class="field-hint">${isCaptain ? 'Você é o capitão.' : 'Você é membro.'} Código de convite: <b>${esc(team.invite_code)}</b>
        <button class="link-btn" type="button" data-copy="${esc(team.invite_code)}">copiar</button></p>
      <div class="organizer-list">${members.map((m) => `
        <div class="organizer-item"><div><strong>${esc(m.nick || 'Sem nick')}</strong>
        <small>UID ${esc(m.game_uid || '—')}${m.id === team.captain_id ? ' · Capitão' : ''}</small></div>${isCaptain && m.id !== team.captain_id ? `<button class="btn btn-sm btn-ghost" type="button" data-rm-member="${esc(m.id)}">Remover</button>` : ''}</div>`).join('')}</div>
      ${isCaptain ? `<form id="editTeamForm" novalidate style="margin-top:1rem"><div class="field-row">${field('etName', 'Nome do time', `name="name" required minlength="2" maxlength="30" value="${esc(team.name)}"`)}${field('etTag', 'Tag', `name="tag" maxlength="8" value="${esc(team.tag)}"`)}</div><button class="btn btn-outline btn-sm" type="submit">Salvar time</button></form>` : ''}
      <h4 class="mini-title" style="margin-top:1rem">Inscrições do time</h4>
      <div class="organizer-list">${teamRegs.length ? teamRegs.map((r) => `
        <div class="organizer-item"><div><strong>${esc(api.scrimTitle(r.scrim_id))}</strong>
        <small>${{ pending: 'Pendente', approved: 'Aprovado', rejected: 'Recusado' }[r.status] || esc(r.status)}</small></div></div>`).join('')
        : '<p class="organizer-empty">Nenhuma inscrição ainda.</p>'}</div>
      <div class="pub-actions" style="margin-top:.8rem">
        ${isCaptain ? '<button class="btn btn-primary btn-sm" type="button" id="teamSignupBtn">Inscrever time em um X3</button>'
          : '<button class="btn btn-ghost btn-sm" type="button" id="leaveTeamBtn">Sair do time</button>'}
      </div>` : `
      <p class="field-hint">Você ainda não está em um time. Crie o seu (você vira capitão) ou entre com o código de convite.</p>
      <form id="createTeamForm" novalidate>
        <div class="field-row">${field('ctName', 'Nome do time', 'name="name" required minlength="2" maxlength="30"')}${field('ctTag', 'Tag', 'name="tag" maxlength="8"')}</div>
        <button class="btn btn-primary btn-block" type="submit">Criar time</button>
      </form>
      <form id="joinTeamForm" novalidate style="margin-top:.8rem">
        ${field('jtCode', 'Código de convite', 'name="code" required maxlength="12" autocomplete="off"')}
        <button class="btn btn-outline btn-block" type="submit">Entrar no time</button>
      </form>`;

    body.innerHTML = `
      ${admin ? `<div class="acct-block"><h4 class="mini-title">Painel ADM</h4><div class="pub-actions">
        <button class="btn btn-primary btn-sm" type="button" data-open="organizerModal">Modo organizador</button>
        <button class="btn btn-outline btn-sm" type="button" data-open="editorModal" data-editor-tab-target="guild">Editar site</button></div></div>` : ''}
      <div class="acct-block"><h4 class="mini-title">Meu perfil</h4><p class="field-hint">${esc(session.user.email)}</p>
        <form id="profileForm" novalidate>
          <div class="field-row">${field('pfNick', 'Nick', `name="nick" required maxlength="20" value="${esc(profile && profile.nick)}"`)}${field('pfUid', 'UID do Free Fire', `name="uid" maxlength="20" inputmode="numeric" value="${esc(profile && profile.game_uid)}"`)}</div>
          <button class="btn btn-outline btn-sm" type="submit">Salvar perfil</button>
        </form></div>
      <div class="acct-block"><h4 class="mini-title">Meu time</h4>${teamHtml}</div>
      <button class="btn btn-ghost btn-block reset-btn" type="button" id="logoutBtn">Sair da conta</button>`;
  }

  async function afterSession(message) {
    await loadUser(); updateHeader(); renderAccount();
    api.closeModal('authModal');
    api.toast(message);
    if (profile && profile.is_admin) fetchAdmin();
  }

  function bindUI() {
    document.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-auth-tab]');
      if (!tab) return;
      const login = tab.dataset.authTab === 'login';
      $('#loginForm').hidden = !login; $('#signupAcctForm').hidden = login;
      document.querySelectorAll('[data-auth-tab]').forEach((c) => c.classList.toggle('is-active', c === tab));
      setMsg('');
    });

    $('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target; if (!f.reportValidity()) return;
      try {
        const d = await authCall('token?grant_type=password', { email: f.email.value.trim(), password: f.password.value });
        saveSession(toSession(d)); f.reset();
        await afterSession(`Bem-vindo de volta!`);
      } catch (err) { setMsg(friendly(err), true); }
    });

    $('#signupAcctForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target; if (!f.reportValidity()) return;
      try {
        const d = await authCall('signup', {
          email: f.email.value.trim(), password: f.password.value,
          data: { nick: f.nick.value.trim(), game_uid: f.uid.value.trim() }
        });
        const s = toSession(d);
        if (s) { saveSession(s); f.reset(); await afterSession('Conta criada! Bem-vindo.'); }
        else setMsg('Conta criada! Confirme seu e-mail para entrar.');
      } catch (err) { setMsg(friendly(err), true); }
    });

    const acct = $('#accountBody');
    acct.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target; if (!f.reportValidity()) return;
      try {
        if (f.id === 'profileForm') {
          await rest(`profiles?id=eq.${session.user.id}`, { method: 'PATCH', body: { nick: f.nick.value.trim(), game_uid: f.uid.value.trim() }, prefer: 'return=minimal' });
          api.toast('Perfil salvo.');
        } else if (f.id === 'editTeamForm') {
          await rest(`teams?id=eq.${team.id}`, { method: 'PATCH', body: { name: f.name.value.trim(), tag: f.tag.value.trim() }, prefer: 'return=minimal' });
          api.toast('Time atualizado.');
        } else if (f.id === 'createTeamForm') {
          await rest('rpc/create_team', { method: 'POST', body: { p_name: f.name.value, p_tag: f.tag.value } });
          api.toast('Time criado! Compartilhe o código de convite.'); api.celebrate();
        } else if (f.id === 'joinTeamForm') {
          await rest('rpc/join_team', { method: 'POST', body: { p_code: f.code.value } });
          api.toast('Você entrou no time!'); api.celebrate();
        }
        await loadUser(); updateHeader(); renderAccount();
      } catch (err) { api.toast(friendly(err), true); }
    });

    acct.addEventListener('click', async (e) => {
      const rm = e.target.closest('[data-rm-member]');
      if (rm) {
        const id = rm.dataset.rmMember;
        if (!/^[0-9a-f-]{36}$/i.test(id) || !window.confirm('Remover este membro do time?')) return;
        try {
          await rest(`team_members?team_id=eq.${team.id}&user_id=eq.${id}`, { method: 'DELETE', prefer: 'return=minimal' });
          await loadUser(); renderAccount(); api.toast('Membro removido.');
        } catch (err) { api.toast(friendly(err), true); }
      } else if (e.target.closest('#logoutBtn')) {
        try { await authCall('logout', null, session && session.access_token); } catch (err) { /* sai mesmo assim */ }
        saveSession(null); await loadUser(); updateHeader(); renderAccount();
        api.closeModal('accountModal'); api.toast('Você saiu da conta.');
      } else if (e.target.closest('#leaveTeamBtn')) {
        if (!window.confirm('Sair do time?')) return;
        try {
          await rest(`team_members?team_id=eq.${team.id}&user_id=eq.${session.user.id}`, { method: 'DELETE', prefer: 'return=minimal' });
          await loadUser(); renderAccount(); api.toast('Você saiu do time.');
        } catch (err) { api.toast(friendly(err), true); }
      } else if (e.target.closest('#teamSignupBtn')) {
        api.closeModal('accountModal');
        api.openSignup();
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
        const me = members.find((m) => m.id === session.user.id) || {};
        set('signupTeam', team.name); set('signupCaptain', me.nick || ''); set('signupUid', me.game_uid || '');
        set('signupLineup', members.map((m) => m.nick).filter(Boolean).join(', ').slice(0, 160));
      }
    });
  }

  /* ---------- Painel ADM ---------- */
  const STATUS = { pending: 'Pendente', approved: 'Aprovado', rejected: 'Recusado', done: 'Resolvido' };
  const admRow = (kind, r, title, sub) => `
    <div class="organizer-item"><div><strong>${esc(title)}</strong><small>${esc(sub)} · ${STATUS[r.status] || esc(r.status)}</small></div>
    <div class="adm-actions">${kind === 'challenges'
      ? (r.status === 'done' ? '' : `<button class="btn btn-sm btn-ghost" data-adm="challenges:done:${r.id}">Resolver</button>`)
      : `<button class="btn btn-sm btn-ghost" data-adm="${kind}:approved:${r.id}">Aprovar</button><button class="btn btn-sm btn-ghost" data-adm="${kind}:rejected:${r.id}">Recusar</button>`}
    <button class="icon-btn" data-adm="${kind}:delete:${r.id}" aria-label="Apagar"><svg class="icon"><use href="#i-close"/></svg></button></div></div>`;

  const teamRow = (t) => `
    <div class="organizer-item"><div><strong>${esc(t.name)}${t.tag ? ` [${esc(t.tag)}]` : ''}</strong>
    <small>Capitão ${esc(t.captain || '—')} · ${t.count} membro${t.count === 1 ? '' : 's'} · código ${esc(t.invite_code)}</small></div>
    <div class="adm-actions"><button class="icon-btn" data-adm="teams:delete:${t.id}" aria-label="Apagar time"><svg class="icon"><use href="#i-close"/></svg></button></div></div>`;

  function paintAdmin() {
    if (!(profile && profile.is_admin)) return;
    const reg = $('#regList'), ch = $('#challengeList');
    if (!reg || !ch) return;
    if (!$('#joinList')) {
      ch.closest('.organizer-block').insertAdjacentHTML('afterend',
        '<section class="organizer-block"><h4 class="mini-title"><svg class="icon"><use href="#i-users"/></svg> Candidaturas</h4><div id="joinList" class="organizer-list"></div></section>');
    }
    if (!$('#teamList')) {
      $('#joinList').closest('.organizer-block').insertAdjacentHTML('afterend',
        '<section class="organizer-block"><h4 class="mini-title"><svg class="icon"><use href="#i-shield"/></svg> Times cadastrados</h4><div id="teamList" class="organizer-list"></div></section>');
    }
    const list = (rows, fn, empty) => (rows.length ? rows.map(fn).join('') : `<p class="organizer-empty">${empty}</p>`);
    reg.innerHTML = list(adminCache.regs, (r) => admRow('registrations', r, r.team, `${r.captain} · ${api.scrimTitle(r.scrim_id)} · ${r.contact}`), 'Nenhuma inscrição recebida.');
    ch.innerHTML = list(adminCache.challenges, (r) => admRow('challenges', r, `${r.guild} [${r.tag}]`, `${r.format} · ${r.date} · ${r.contact}`), 'Nenhum desafio recebido.');
    $('#joinList').innerHTML = list(adminCache.joins, (r) => admRow('join_applications', r, `${r.nick} · ${r.role}`, `${r.rank} · ${r.discord} · ${r.avail}`), 'Nenhuma candidatura recebida.');
    $('#teamList').innerHTML = list(adminCache.teams || [], teamRow, 'Nenhum time cadastrado.');
  }

  async function fetchAdmin() {
    if (!(profile && profile.is_admin)) return;
    try {
      const q = (t) => rest(`${t}?select=*&order=created_at.desc&limit=100`);
      const [regs, challenges, joins, teams, tms, profs] = await Promise.all([
        q('registrations'), q('challenges'), q('join_applications'),
        rest('teams?select=*&order=created_at.desc&limit=200'),
        rest('team_members?select=team_id&limit=5000'),
        rest('profiles?select=id,nick&limit=2000')
      ]);
      const teamsView = teams.map((t) => ({
        ...t,
        count: tms.filter((m) => m.team_id === t.id).length,
        captain: (profs.find((p) => p.id === t.captain_id) || {}).nick
      }));
      adminCache = { regs, challenges, joins, teams: teamsView };
      paintAdmin();
    } catch (e) { api.toast('Não foi possível carregar o painel.', true); }
  }

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-adm]');
    if (!b) return;
    const [kind, action, id] = b.dataset.adm.split(':');
    if (!['registrations', 'challenges', 'join_applications', 'teams'].includes(kind) || !/^[0-9a-f-]{36}$/i.test(id)) return;
    if (action === 'delete' && !window.confirm('Apagar este item?')) return;
    try {
      if (action === 'delete') await rest(`${kind}?id=eq.${id}`, { method: 'DELETE', prefer: 'return=minimal' });
      else await rest(`${kind}?id=eq.${id}`, { method: 'PATCH', body: { status: action }, prefer: 'return=minimal' });
      await fetchAdmin(); await refreshCounts(); api.renderScrims(); api.toast('Atualizado.');
    } catch (err) { api.toast(friendly(err), true); }
  });
  window.addEventListener('asteryn:admin-lists', () => { paintAdmin(); fetchAdmin(); });

  /* ---------- Ganchos usados pelo app.js ---------- */
  let persistTimer = null;
  window.ASTERYN_HOOKS = {
    async beforeInit(a) {
      api = a;
      document.body.classList.add('cloud');
      try {
        const cfg = await rest('site_config?id=eq.main&select=data', { anon: true });
        if (cfg && cfg[0] && cfg[0].data) api.setRemote(cfg[0].data);
      } catch (e) { /* usa dados padrão */ }
      await refreshCounts();
      await loadUser();
      injectUI(); updateHeader(); renderAccount();
    },
    guard() {
      if (profile && profile.is_admin) { fetchAdmin(); return true; }
      if (!session) { api.toast('Entre com uma conta de ADM para editar o site.', true); api.openModal('authModal'); }
      else api.toast('Sua conta não é de ADM.', true);
      return false;
    },
    persist() {
      window.clearTimeout(persistTimer);
      persistTimer = window.setTimeout(async () => {
        if (!(profile && profile.is_admin)) return;
        try {
          await rest('site_config?on_conflict=id', { method: 'POST', body: { id: 'main', data: api.getRemote(), updated_at: new Date().toISOString() }, prefer: 'resolution=merge-duplicates,return=minimal' });
        } catch (e) { api.toast('Falha ao salvar na nuvem. Tente de novo.', true); }
      }, 400);
    },
    async submit(kind, row) {
      const table = { registrations: 'registrations', challenges: 'challenges', joins: 'join_applications' }[kind];
      const body = { ...row };
      if (kind === 'registrations' && team && String(row.team).trim().toLowerCase() === String(team.name).toLowerCase()) body.team_id = team.id;
      try {
        await rest(table, { method: 'POST', body, prefer: 'return=minimal' });
        if (kind === 'registrations') { await refreshCounts(); if (team) { await loadUser(); renderAccount(); } }
        return { ok: true };
      } catch (e) { return { ok: false, message: friendly(e) }; }
    }
  };
})();
