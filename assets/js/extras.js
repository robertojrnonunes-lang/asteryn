/* =========================================================
   ΛSTΞRYN — extras.js
   Melhorias adicionais, 100% independentes do app.js.
   Tudo é injetado em tempo de execução e protegido com
   verificações: se algum trecho do HTML não existir, aquele
   recurso simplesmente é ignorado (nada quebra).
   ========================================================= */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const safe = (fn) => { try { fn(); } catch (e) { /* recurso opcional */ } };
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignora */ } };
  const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* ignora */ } };
  const toast = (msg, isError) => {
    const stack = $('#toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast';
    if (isError) el.style.borderLeftColor = '#FF9AA2';
    el.innerHTML = '<svg class="icon"><use href="#' + (isError ? 'i-close' : 'i-check') + '"/></svg><span></span>';
    el.lastChild.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => { el.classList.add('is-out'); setTimeout(() => el.remove(), 320); }, 4200);
  };
  const siteName = 'ΛSTΞRYN';

  /* ---------- 1. Link "pular para o conteúdo" (acessibilidade) ---------- */
  function initSkipLink() {
    const main = $('main');
    if (!main || $('.x-skip')) return;
    if (!main.id) main.id = 'conteudo';
    main.setAttribute('tabindex', '-1');
    const a = document.createElement('a');
    a.className = 'x-skip';
    a.href = '#' + main.id;
    a.textContent = 'Pular para o conteúdo';
    document.body.prepend(a);
  }

  /* ---------- 2. Barra de ações fixa no celular ---------- */
  function initMobileBar() {
    if ($('.x-mbar')) return;
    const bar = document.createElement('div');
    bar.className = 'x-mbar';
    bar.innerHTML =
      '<button type="button" class="btn btn-outline btn-sm" data-open="challengeModal">Desafiar</button>' +
      '<a class="btn btn-primary btn-sm" href="#recrutamento">Entrar na guilda</a>';
    document.body.appendChild(bar);
    const update = () => {
      const show = window.scrollY > 520 && !document.body.classList.contains('no-scroll');
      bar.classList.toggle('is-on', show);
    };
    window.addEventListener('scroll', update, { passive: true });
    new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    update();
  }

  /* ---------- 3. Agenda: dia relativo, calendário e compartilhar ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const icsText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;

  function cardInfo(card) {
    const date = card.dataset.date || '';
    const time = card.dataset.time || '';
    const [y, m, d] = date.split('-').map(Number);
    if (!y || !m || !d) return null;
    const [hh, mm] = time.split(':').map(Number);
    const start = new Date(y, m - 1, d, hh || 0, mm || 0, 0);
    const metas = $$('.scrim-meta span', card).map((s) => s.textContent.trim());
    const format = metas[2] || '';
    const md = /MD(\d)/i.exec(format);
    const minutes = md ? { 1: 60, 3: 120, 5: 180, 7: 240 }[md[1]] || 120 : 120; // duração estimada
    return {
      id: card.dataset.id || String(start.getTime()),
      title: ($('h3', card) || {}).textContent || 'Evento',
      start,
      end: new Date(start.getTime() + minutes * 60000),
      date: `${pad(d)}/${pad(m)}`,
      time,
      map: metas[1] || '',
      format: metas[2] || '',
      done: !!$('.status-pill--done', card)
    };
  }

  function relativeLabel(start, done) {
    if (done) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const diff = Math.round((day - today) / 86400000);
    if (diff < 0) return null;
    if (diff === 0) return { text: 'Hoje', hot: true };
    if (diff === 1) return { text: 'Amanhã', hot: true };
    if (diff <= 6) return { text: 'Em ' + diff + ' dias', hot: false };
    return null;
  }

  function downloadIcs(info) {
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ASTERYN//Agenda//PT-BR', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:' + info.id + '@asteryn',
      'DTSTAMP:' + stamp(new Date()),
      'DTSTART:' + stamp(info.start),
      'DTEND:' + stamp(info.end),
      'SUMMARY:' + icsText(siteName + ' · ' + info.title),
      'LOCATION:' + icsText(info.map),
      'DESCRIPTION:' + icsText('Formato: ' + info.format + '\nOrganização: ' + siteName),
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Amanhã tem evento da ' + siteName, 'END:VALARM',
      'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Começa em 30 minutos', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'evento-asteryn.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('Evento baixado. Abra o arquivo para salvar no calendário, com avisos 1 dia e 30 min antes.');
  }

  function shareEvent(info) {
    const link = location.href.split('#')[0] + '#x3';
    const text = `🔥 ${info.title}\n📅 ${info.date} às ${info.time} · ${info.map} · ${info.format}\n${siteName}`;
    if (navigator.share) {
      navigator.share({ title: info.title, text, url: link }).catch(() => {});
      return;
    }
    window.open('https://wa.me/?text=' + encodeURIComponent(text + '\n' + link), '_blank', 'noopener');
  }


  /* ---------- Timer de cada evento ---------- */
  const fmtLong = (ms) => {
    const t = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(t / 86400), h = Math.floor((t % 86400) / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
    return { d, h, m, s: sec };
  };
  function paintTimer(el, now) {
    const start = Number(el.dataset.start), end = Number(el.dataset.end);
    const left = start - now;
    let state, html;
    if (el.dataset.done === '1' || now >= end) {
      state = 'ended';
      html = '<span class="x-t-label">Evento encerrado</span><strong>Terminou</strong>';
    } else if (now >= start) {
      const e = fmtLong(now - start);
      state = 'live';
      html = '<span class="x-t-label"><i class="x-live-dot"></i> Evento iniciado</span><strong>Rolando há ' +
        (e.h ? e.h + 'h ' : '') + pad(e.m) + 'min</strong>';
    } else if (left <= 86400000) {
      const t = fmtLong(left);
      state = 'soon';
      html = '<span class="x-t-label">Começa em</span><strong class="x-t-clock">' + pad(t.h) + ':' + pad(t.m) + ':' + pad(t.s) + '</strong>';
    } else {
      const t = fmtLong(left);
      state = 'far';
      html = '<span class="x-t-label">Começa em</span><strong>' + t.d + 'd ' + pad(t.h) + 'h ' + pad(t.m) + 'min</strong>';
    }
    if (el.dataset.state !== state) { el.dataset.state = state; el.className = 'x-timer is-' + state; }
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  function tickTimers() {
    const now = Date.now();
    $$('.x-timer').forEach((el) => paintTimer(el, now));
  }

  /* ---------- Lembretes (notificação com o site aberto) ---------- */
  const RKEY = 'asteryn.x.reminders';
  const LEADS = { 30: '30 min antes', 60: '1 hora antes', 1440: '24 horas antes' };
  const getRem = () => { try { return JSON.parse(lsGet(RKEY) || '{}') || {}; } catch (e) { return {}; } };
  const setRem = (v) => lsSet(RKEY, JSON.stringify(v));

  function fireReminder(id, r) {
    const left = Math.max(0, Math.round((r.start - Date.now()) / 60000));
    const when = left >= 90 ? 'em ' + Math.round(left / 60) + ' h' : left > 0 ? 'em ' + left + ' min' : 'agora';
    const msg = r.title + ' começa ' + when + '.';
    toast('🔔 ' + msg);
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(siteName + ' · lembrete', { body: msg, icon: 'assets/img/favicon.svg', tag: 'asteryn-' + id }); } catch (e) { /* ignora */ }
    }
  }
  function checkReminders() {
    const all = getRem();
    const now = Date.now();
    let changed = false;
    Object.keys(all).forEach((id) => {
      const r = all[id];
      if (now > r.end) { delete all[id]; changed = true; return; }
      if (!r.fired && now >= r.start - r.lead * 60000) {
        r.fired = true; changed = true;
        fireReminder(id, r);
      }
    });
    if (changed) { setRem(all); $$('#scrimGrid .scrim-card').forEach(paintRemind); }
  }
  function paintRemind(card) {
    const btn = $('[data-x="remind"]', card);
    if (!btn) return;
    const r = getRem()[card.dataset.id];
    btn.classList.toggle('is-on', !!r);
    btn.innerHTML = '<svg class="icon"><use href="#i-clock"/></svg> ' + (r ? 'Lembrete: ' + LEADS[r.lead].replace(' antes', '') : 'Lembrar-me');
  }
  function openRemindMenu(card, info) {
    let menu = $('.x-remind-menu', card);
    if (menu) { menu.remove(); return; }
    menu = document.createElement('div');
    menu.className = 'x-remind-menu';
    const cur = getRem()[info.id];
    menu.innerHTML = '<span>Avisar:</span>' +
      Object.keys(LEADS).map((k) => '<button type="button" class="x-tool' + (cur && String(cur.lead) === k ? ' is-on' : '') + '" data-lead="' + k + '">' + LEADS[k] + '</button>').join('') +
      (cur ? '<button type="button" class="x-tool" data-lead="off">Desativar</button>' : '') +
      '<small>Funciona com o site aberto. Para avisar com o site fechado, use “Calendário”.</small>';
    menu.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-lead]');
      if (!b) return;
      ev.stopPropagation();
      const all = getRem();
      if (b.dataset.lead === 'off') {
        delete all[info.id];
        setRem(all);
        toast('Lembrete desativado.');
      } else {
        const lead = Number(b.dataset.lead);
        if ('Notification' in window && Notification.permission === 'default') {
          try { await Notification.requestPermission(); } catch (e) { /* ignora */ }
        }
        all[info.id] = { title: info.title, start: info.start.getTime(), end: info.end.getTime(), lead, fired: false };
        setRem(all);
        const canNotify = 'Notification' in window && Notification.permission === 'granted';
        toast('Lembrete ativado: ' + LEADS[lead] + (canNotify ? '.' : ' (aviso dentro do site, pois as notificações do navegador estão desligadas).'));
        checkReminders();
      }
      menu.remove();
      paintRemind(card);
    });
    $('.x-card-tools', card).after(menu);
  }

  function decorateCards() {
    $$('#scrimGrid .scrim-card').forEach((card) => {
      if (card.dataset.xDone) return;
      card.dataset.xDone = '1';
      const info = cardInfo(card);
      if (!info) return;

      const rel = relativeLabel(info.start, info.done);
      const badges = $('.scrim-badges', card);
      if (rel && badges) {
        const tag = document.createElement('span');
        tag.className = 'x-rel' + (rel.hot ? ' is-hot' : '');
        tag.textContent = rel.text;
        badges.appendChild(tag);
      }

      const timer = document.createElement('div');
      timer.className = 'x-timer';
      timer.dataset.start = String(info.start.getTime());
      timer.dataset.end = String(info.end.getTime());
      timer.dataset.done = info.done ? '1' : '0';
      const meta = $('.scrim-meta', card);
      if (meta) meta.after(timer); else card.appendChild(timer);
      paintTimer(timer, Date.now());

      if (!info.done) {
        const tools = document.createElement('div');
        tools.className = 'x-card-tools';
        tools.innerHTML =
          '<button type="button" class="x-tool x-remind" data-x="remind" title="Ativar lembrete"></button>' +
          '<button type="button" class="x-tool" data-x="ics" title="Salvar no calendário">' +
          '<svg class="icon"><use href="#i-calendar"/></svg> Calendário</button>' +
          '<button type="button" class="x-tool" data-x="share" title="Compartilhar">' +
          '<svg class="icon"><use href="#i-external"/></svg> Compartilhar</button>';
        tools.addEventListener('click', (ev) => {
          const btn = ev.target.closest('[data-x]');
          if (!btn) return;
          ev.stopPropagation();
          if (btn.dataset.x === 'ics') downloadIcs(info);
          else if (btn.dataset.x === 'remind') openRemindMenu(card, info);
          else shareEvent(info);
        });
        const foot = $('.scrim-foot', card);
        if (foot) card.insertBefore(tools, foot);
        paintRemind(card);
      }
    });
    applyOpenOnly();
  }

  /* "Só com vagas abertas" na agenda */
  let openOnly = lsGet('asteryn.x.openOnly') === '1';
  function applyOpenOnly() {
    $$('#scrimGrid .scrim-card').forEach((card) => {
      const isOpen = !!$('.status-pill--open', card);
      card.classList.toggle('x-hidden', openOnly && !isOpen);
    });
    const empty = $('#scrimEmpty');
    const grid = $('#scrimGrid');
    if (empty && grid) {
      const visible = $$('.scrim-card', grid).some((c) => !c.classList.contains('x-hidden'));
      const total = $$('.scrim-card', grid).length;
      if (total > 0) empty.hidden = visible;
    }
  }

  function initAgenda() {
    const grid = $('#scrimGrid');
    if (!grid) return;
    const filters = $('#scrimFilters');
    if (filters && !$('#xOpenOnly')) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.id = 'xOpenOnly';
      chip.className = 'chip x-chip-toggle' + (openOnly ? ' is-active' : '');
      chip.setAttribute('aria-pressed', String(openOnly));
      chip.textContent = 'Só abertos';
      chip.addEventListener('click', () => {
        openOnly = !openOnly;
        lsSet('asteryn.x.openOnly', openOnly ? '1' : '0');
        chip.classList.toggle('is-active', openOnly);
        chip.setAttribute('aria-pressed', String(openOnly));
        applyOpenOnly();
      });
      filters.appendChild(chip);
    }
    let busy = false;
    const mo = new MutationObserver(() => {
      if (busy) return;
      busy = true;
      requestAnimationFrame(() => { decorateCards(); busy = false; });
    });
    mo.observe(grid, { childList: true });
    decorateCards();
  }

  /* ---------- 4. Elenco: busca por nick + ordenação ---------- */
  function initRosterTools() {
    const grid = $('#rosterGrid');
    const tools = $('.roster-tools');
    if (!grid || !tools || $('#xRosterSearch')) return;

    const wrap = document.createElement('div');
    wrap.className = 'x-roster-extra';
    wrap.innerHTML =
      '<label class="x-search"><span class="sr-only">Buscar jogador</span>' +
      '<input id="xRosterSearch" type="search" placeholder="Buscar jogador…" autocomplete="off" maxlength="30"></label>' +
      '<label class="x-sort"><span class="sr-only">Ordenar elenco</span>' +
      '<select id="xRosterSort"><option value="">Ordem padrão</option>' +
      '<option value="kd">Maior K/D</option><option value="win">Maior win rate</option>' +
      '<option value="mvp">Mais MVPs</option><option value="az">A → Z</option></select></label>';
    tools.insertBefore(wrap, tools.firstChild);

    const search = $('#xRosterSearch');
    const sort = $('#xRosterSort');
    let original = null;

    const num = (card, i) => {
      if (/^(adm|coach)$/.test(card.dataset.role || '')) return -1; // staff tem outras métricas: vai pro fim
      const el = $$('.member-stats strong', card)[i];
      return el ? parseFloat(String(el.textContent).replace(',', '.')) || 0 : 0;
    };
    const apply = () => {
      const q = search.value.trim().toLowerCase();
      const cards = $$('.member-card', grid);
      if (!original) original = cards.slice();
      cards.forEach((c) => {
        const name = (($('h3', c) || {}).textContent || '').toLowerCase();
        c.classList.toggle('x-hidden', Boolean(q) && !name.includes(q));
      });
      const mode = sort.value;
      let ordered = original.filter((c) => c.isConnected);
      if (mode === 'kd') ordered = ordered.slice().sort((a, b) => num(b, 0) - num(a, 0));
      if (mode === 'win') ordered = ordered.slice().sort((a, b) => num(b, 1) - num(a, 1));
      if (mode === 'mvp') ordered = ordered.slice().sort((a, b) => num(b, 2) - num(a, 2));
      if (mode === 'az') ordered = ordered.slice().sort((a, b) => (($('h3', a) || {}).textContent || '').localeCompare(($('h3', b) || {}).textContent || '', 'pt-BR'));
      ordered.forEach((c) => grid.appendChild(c));
    };
    search.addEventListener('input', apply);
    sort.addEventListener('change', apply);

    // se o app re-renderizar o elenco, reaplica
    let busy = false;
    new MutationObserver(() => {
      if (busy) return;
      const cards = $$('.member-card', grid);
      if (original && cards.length && !cards.every((c) => original.includes(c))) {
        busy = true;
        original = null;
        requestAnimationFrame(() => { apply(); busy = false; });
      }
    }).observe(grid, { childList: true });
  }

  /* ---------- 5. FAQ ---------- */
  const FAQ = [
    ['Como faço para entrar na guilda?',
      'Preencha a candidatura na seção Recrutamento com seu nick, ID, função e disponibilidade. A organização chama você no Discord para o teste.'],
    ['Como agendo um confronto contra a ΛSTΞRYN?',
      'Clique em “Desafiar” (no topo do site ou na agenda), escolha data, horário e formato. A organização responde confirmando mapa e detalhes.'],
    ['Como funciona a inscrição nos eventos internos?',
      'Na agenda, clique em “Inscrever” no evento desejado e preencha os dados do seu squad. A vaga é confirmada após o check-in no Discord oficial.'],
    ['Como funcionam o timer e o “Evento iniciado”?',
      'Cada evento tem um cronômetro. Nas últimas 24 horas ele vira uma contagem regressiva em horas, minutos e segundos. Quando o horário chega, o card mostra “Evento iniciado” e, quando a série termina, “Evento encerrado”. A duração é estimada pelo formato (MD1, MD3, MD5, MD7).'],
    ['Como ativo o lembrete de um evento?',
      'Clique em “Lembrar-me” no card e escolha 30 minutos, 1 hora ou 24 horas antes. O aviso chega como notificação do navegador, mas só com o site aberto. Para ser avisado com o site fechado, use o botão “Calendário”, que coloca o evento na agenda do celular com alertas de 1 dia e 30 minutos antes.'],
    ['Onde encontro o regulamento?',
      'Na seção Regras: clique em “Baixar regulamento” para salvar o arquivo completo. Para tirar uma dúvida rápida, use a seção “Pode ou não pode?”.'],
    ['Como compartilho um evento com meu time?',
      'Use o botão “Compartilhar” do card: ele abre o WhatsApp (ou o menu de compartilhamento do celular) com data, horário e mapa já preenchidos.']
  ];

  function initFaq() {
    if ($('#faq')) return;
    const anchor = $('#contato');
    if (!anchor || !anchor.parentNode) return;
    const sec = document.createElement('section');
    sec.className = 'section x-faq';
    sec.id = 'faq';
    sec.innerHTML =
      '<div class="container">' +
      '<header class="section-head reveal is-visible">' +
      '<span class="kicker"><span class="kicker-line"></span>Dúvidas</span>' +
      '<h2>Perguntas <span class="grad-text">frequentes.</span></h2>' +
      '<p>Respostas rápidas para quem está chegando agora.</p></header>' +
      '<div class="x-faq-list"></div></div>';
    const list = $('.x-faq-list', sec);
    FAQ.forEach(([q, a], i) => {
      const d = document.createElement('details');
      d.className = 'x-faq-item';
      if (i === 0) d.open = true;
      const s = document.createElement('summary');
      s.textContent = q;
      const p = document.createElement('p');
      p.textContent = a;
      d.append(s, p);
      list.appendChild(d);
    });
    // abre só um por vez
    list.addEventListener('toggle', (ev) => {
      if (!ev.target.open) return;
      $$('details', list).forEach((d) => { if (d !== ev.target) d.open = false; });
    }, true);
    anchor.parentNode.insertBefore(sec, anchor);
  }


  /* ---------- Consulta rápida de regras ---------- */
  // Mesma base do arquivo de regulamento. Se as regras mudarem, atualize aqui também.
  const RULES = [
    { cat: 'Armas', name: 'Desert', v: 'cond', note: 'Permitida apenas no 1º round.' },
    { cat: 'Armas', name: 'UMP', v: 'cond', note: 'Liberada a partir do 2º round.' },
    { cat: 'Armas', name: 'XM8', v: 'cond', note: 'Liberada a partir do 2º round.' },
    { cat: 'Armas', name: 'M1014', v: 'cond', note: 'Se o criador colocar: se valer peito, apenas 1 por time; se for só capa, está liberada.' },
    { cat: 'Personagens', name: 'Alok', v: 'ok', note: 'Personagem permitido para a equipe.' },
    { cat: 'Personagens', name: 'Moco', v: 'ok', note: 'Personagem permitido para a equipe.' },
    { cat: 'Personagens', name: 'Kelly', v: 'ok', note: 'Personagem permitido para a equipe.' },
    { cat: 'Personagens', name: 'Maxim', v: 'ok', note: 'Personagem permitido para a equipe.' },
    { cat: 'Personagens', name: 'Dboas', v: 'ok', note: 'Personagem permitido para a equipe.' },
    { cat: 'Personagens', name: 'Leon', v: 'ok', note: 'Personagem permitido para a equipe.' },
    { cat: 'Pets', name: 'Drakinho', v: 'no', note: 'É o único pet proibido.' },
    { cat: 'Pets', name: 'Outros pets', v: 'ok', note: 'Todos os pets são permitidos, exceto o Drakinho.' },
    { cat: 'Jogadas', name: 'Subir em casas ou telhados', v: 'no', note: 'Proibido.' },
    { cat: 'Jogadas', name: 'Segurar dedo de M1014', v: 'no', note: 'Proibido.' },
    { cat: 'Jogadas', name: 'Skipping de gelo', v: 'ok', note: 'Permitido.' },
    { cat: 'Jogadas', name: 'Subir em contenders', v: 'ok', note: 'Permitido.' },
    { cat: 'Jogadas', name: 'Pegar pé nas escadas', v: 'ok', note: 'Permitido (subir na ponta e pular).' }
  ];
  const VERDICT = { ok: ['Permitido', 'ok'], no: ['Proibido', 'no'], cond: ['Com condição', 'cond'] };
  const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  function initTools() {
    if ($('#ferramentas')) return;
    const anchor = $('#recrutamento') || $('#contato');
    if (!anchor || !anchor.parentNode) return;
    const sec = document.createElement('section');
    sec.className = 'section x-tools';
    sec.id = 'ferramentas';
    sec.innerHTML =
      '<div class="container">' +
      '<header class="section-head reveal is-visible"><span class="kicker"><span class="kicker-line"></span>Consulta rápida</span>' +
      '<h2>Pode ou <span class="grad-text">não pode?</span></h2>' +
      '<p>Tire dúvidas do regulamento na hora: busque uma arma, personagem, pet ou jogada.</p></header>' +
      '<div class="x-tools-grid">' +

      '<article class="x-tool-card x-tool-card--wide" id="xRules"><h3><svg class="icon"><use href="#i-shield"/></svg> Consulta de regras</h3>' +
      '<p class="x-tool-sub">Pode ou não pode? Busque uma arma, personagem, pet ou jogada.</p>' +
      '<div class="field"><label class="sr-only" for="xRuleQ">Buscar</label><input id="xRuleQ" type="search" placeholder="Ex.: desert, drakinho, telhado, alok…" autocomplete="off" maxlength="40"></div>' +
      '<div class="chips x-rule-cats" role="group" aria-label="Categoria"></div>' +
      '<ul class="x-rule-list"></ul></article>' +
      '</div></div>';
    anchor.parentNode.insertBefore(sec, anchor);

    /* regras */
    const rulesCard = $('#xRules', sec);
    const cats = ['Todas'].concat(Array.from(new Set(RULES.map((r) => r.cat))));
    let cat = 'Todas';
    const catBox = $('.x-rule-cats', rulesCard);
    const list = $('.x-rule-list', rulesCard);
    const q = $('#xRuleQ');
    cats.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (i === 0 ? ' is-active' : '');
      b.textContent = c;
      b.addEventListener('click', () => {
        cat = c;
        $$('.chip', catBox).forEach((x) => x.classList.toggle('is-active', x === b));
        paint();
      });
      catBox.appendChild(b);
    });
    function paint() {
      const term = norm(q.value.trim());
      const found = RULES.filter((r) => (cat === 'Todas' || r.cat === cat) && (!term || norm(r.name + ' ' + r.cat + ' ' + r.note).includes(term)));
      list.innerHTML = '';
      if (!found.length) {
        const li = document.createElement('li');
        li.className = 'x-rule-empty';
        li.textContent = term
          ? 'Não encontrei “' + q.value.trim() + '” nas regras. Na dúvida, pergunte à organização no Discord antes da partida.'
          : 'Nada nesta categoria.';
        list.appendChild(li);
        return;
      }
      found.forEach((r) => {
        const li = document.createElement('li');
        li.className = 'x-rule is-' + VERDICT[r.v][1];
        const badge = document.createElement('span'); badge.className = 'x-badge'; badge.textContent = VERDICT[r.v][0];
        const body = document.createElement('div');
        const n = document.createElement('strong'); n.textContent = r.name;
        const small = document.createElement('small'); small.textContent = r.cat + ' · ' + r.note;
        body.append(n, small);
        li.append(badge, body);
        list.appendChild(li);
      });
    }
    q.addEventListener('input', paint);
    paint();
  }

  /* ---------- 6. Candidatura: rascunho salvo automaticamente ---------- */
  function initJoinDraft() {
    const form = $('#joinForm');
    if (!form) return;
    const KEY = 'asteryn.x.joinDraft';
    const fields = ['joinNick', 'joinUid', 'joinRole', 'joinRank'].map((id) => document.getElementById(id)).filter(Boolean);
    if (!fields.length) return;
    let saved = {};
    try { saved = JSON.parse(lsGet(KEY) || '{}'); } catch (e) { saved = {}; }
    let restored = false;
    fields.forEach((f) => {
      if (saved[f.id] && !f.value) { f.value = saved[f.id]; restored = true; }
    });
    if (restored) {
      const note = document.createElement('p');
      note.className = 'x-draft-note';
      note.innerHTML = 'Recuperamos seu rascunho. <button type="button" class="link-btn">Limpar</button>';
      form.insertBefore(note, form.firstChild);
      $('button', note).addEventListener('click', () => {
        form.reset();
        lsDel(KEY);
        note.remove();
      });
    }
    const save = () => {
      const data = {};
      fields.forEach((f) => { if (f.value) data[f.id] = f.value; });
      if (Object.keys(data).length) lsSet(KEY, JSON.stringify(data)); else lsDel(KEY);
    };
    form.addEventListener('input', save);
    form.addEventListener('change', save);
    form.addEventListener('submit', () => {
      if (form.checkValidity()) setTimeout(() => lsDel(KEY), 300);
    });
  }

  /* ---------- 7. Easter egg: digite "booyah" ---------- */
  function initEasterEgg() {
    const word = 'booyah';
    let buf = '';
    document.addEventListener('keydown', (ev) => {
      const t = ev.target;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (ev.key.length !== 1) return;
      buf = (buf + ev.key.toLowerCase()).slice(-word.length);
      if (buf === word) {
        buf = '';
        window.dispatchEvent(new CustomEvent('asteryn:celebrate'));
        toast('BOOYAH! 🔥');
      }
    });
  }

  /* ---------- 8. SEO, redes sociais e app instalável ---------- */
  function initMeta() {
    const head = document.head;
    const addMeta = (attr, key, content) => {
      if ($(`meta[${attr}="${key}"]`)) return;
      const m = document.createElement('meta');
      m.setAttribute(attr, key);
      m.setAttribute('content', content);
      head.appendChild(m);
    };
    const title = document.title;
    const desc = ($('meta[name="description"]') || {}).content || '';
    addMeta('name', 'twitter:card', 'summary');
    addMeta('name', 'twitter:title', title);
    addMeta('name', 'twitter:description', desc);
    addMeta('property', 'og:site_name', siteName);
    addMeta('property', 'og:locale', 'pt_BR');
    addMeta('property', 'og:image', new URL('assets/img/logo.svg', location.href).href);

    if (!$('link[rel="manifest"]')) {
      const l = document.createElement('link');
      l.rel = 'manifest';
      l.href = 'assets/manifest.webmanifest';
      head.appendChild(l);
    }
    if (!$('script[type="application/ld+json"]')) {
      const s = document.createElement('script');
      s.type = 'application/ld+json';
      s.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SportsTeam',
        name: siteName,
        sport: 'Free Fire',
        description: desc,
        url: location.href.split('#')[0],
        logo: new URL('assets/img/logo.svg', location.href).href
      });
      head.appendChild(s);
    }
  }

  /* ---------- 9. Copiar link da seção ao clicar no título (Ctrl/⌘ + clique) ---------- */
  function initSectionLinks() {
    $$('main section[id] h2').forEach((h) => {
      h.addEventListener('click', (ev) => {
        if (!(ev.ctrlKey || ev.metaKey)) return;
        const id = h.closest('section').id;
        const url = location.href.split('#')[0] + '#' + id;
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('Link da seção copiado.')).catch(() => {});
      });
    });
  }

  function start() {
    safe(initMeta);
    safe(initSkipLink);
    safe(initMobileBar);
    safe(initAgenda);
    safe(initRosterTools);
    safe(initTools);
    safe(initFaq);
    safe(() => { tickTimers(); checkReminders(); setInterval(() => { tickTimers(); checkReminders(); }, 1000); });
    safe(initJoinDraft);
    safe(initEasterEgg);
    safe(initSectionLinks);
  }

  // roda depois do app.js (que inicia no DOMContentLoaded/complete)
  if (document.readyState === 'complete') setTimeout(start, 50);
  else window.addEventListener('load', () => setTimeout(start, 50), { once: true });
})();
