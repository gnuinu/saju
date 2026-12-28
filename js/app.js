/* ============================================================
 * app.js — 운세 편의점 UI 로직
 * ============================================================ */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  let profile = null;   // 사용자 프로필
  let saju = null;      // 계산된 사주

  const { tr, chip, n, gz, read, elem, dm, zodiac, day, month, date, guest, sir } = I18n;
  const todayKey = () => Fortune.dateKey(new Date());
  const profileSig = (p) => [p.name, p.year, p.month, p.day, p.hourUnknown ? 'x' : p.hour + ':' + p.minute].join('|');
  // 심층분석은 이름, 시간, 성별을 나중에 고쳐도 다시 사지 않게 생일만 본다
  const deepSig = (p) => [p.year, p.month, p.day].join('|');
  // 비웠거나 화면이 부르던 이름 그대로면 한국어로 저장해 두고, 보여 줄 때 언어에 맞춘다
  const named = (sel, none) => { const v = $(sel).value.trim(); return !v || v === tr(none) ? none : v; };
  const lang = I18n.lang;
  const pts = (v) => tr('{0}<small>점</small>', v);
  // 일간 상징("보석과 칼날 ")에서 이름만
  const symName = (dm) => dm.symbol.split(' ').slice(0, -1).join(' ');
  // 만 나이
  function ageOf(p) {
    const t = new Date();
    let a = t.getFullYear() - p.year;
    const bd = new Date(t.getFullYear(), p.month - 1, p.day);
    if (t < bd) a--;
    return a;
  }

  /* ==================== 초기화 ==================== */
  function init() {
    $$('[data-art]').forEach(el => { el.outerHTML = Art[el.dataset.art] ? Art[el.dataset.art]() : Art.icon(el.dataset.art); });
    $('#storefront').innerHTML = Art.storefront();
    populateFormSelects();
    bindGlobalEvents();

    profile = Store.getProfile();
    if (profile) {
      startApp();
    } else {
      $('#onboarding').classList.remove('hidden');
    }
  }

  function populateFormSelects() {
    const yearSel = $('#in-year'), monthSel = $('#in-month'), daySel = $('#in-day');
    const hourSel = $('#in-hour'), minSel = $('#in-minute'), mbtiSel = $('#in-mbti');
    const nowY = new Date().getFullYear();
    for (let y = nowY; y >= 1930; y--) yearSel.add(new Option(tr('{0}년', y), y));
    yearSel.value = 1995;
    for (let m = 1; m <= 12; m++) monthSel.add(new Option(month(m), m));
    rebuildDayOptions(31);
    for (let h = 0; h < 24; h++) hourSel.add(new Option(tr('{0}시', String(h).padStart(2, '0')), h));
    hourSel.value = 12;
    for (let mi = 0; mi < 60; mi += 5) minSel.add(new Option(tr('{0}분', String(mi).padStart(2, '0')), mi));
    Mbti.TYPES.forEach(t => mbtiSel.add(new Option(t + ': ' + Mbti.TYPE_DESC[t].nick, t)));
  }

  /* ---------- 양력/음력 입력 ---------- */
  function rebuildDayOptions(n) {
    const sel = $('#in-day');
    const keep = +sel.value || 1;
    sel.innerHTML = '';
    for (let d = 1; d <= n; d++) sel.add(new Option(tr('{0}일', d), d));
    sel.value = Math.min(keep, n);
  }

  function calType() { return $('#in-caltype .seg-btn.active').dataset.v; }

  // 음력 선택 시: 윤달 표시 여부, 그 달의 일수(29/30), 양력 환산 미리보기를 갱신
  function updateCalendarUI() {
    const preview = $('#cal-preview');
    const leapLine = $('#leap-line');
    const y = +$('#in-year').value, m = +$('#in-month').value;

    if (calType() === 'solar') {
      leapLine.classList.add('hidden');
      $('#in-leap').checked = false;
      rebuildDayOptions(new Date(y, m, 0).getDate());
      preview.textContent = '';
      return;
    }

    const leapM = Lunar.leapMonthOf(y);
    if (leapM === m) {
      leapLine.classList.remove('hidden');
      $('#leap-hint').innerHTML = `<span class="muted">${tr('— {0}년에는 윤{1}월이 있어요', y, leapM)}</span>`;
    } else {
      leapLine.classList.add('hidden');
      $('#in-leap').checked = false;
    }

    const isLeap = $('#in-leap').checked;
    const days = Lunar.daysInLunarMonth(y, m, isLeap);
    rebuildDayOptions(days || 30);

    const s = Lunar.lunarToSolar(y, m, isLeap, +$('#in-day').value);
    preview.innerHTML = s
      ? `${tr('양력으로는 <b>{0}</b>이에요', date(s.year, s.month, s.day))}`
      : '';
  }

  function bindGlobalEvents() {
    // 양력/음력 전환
    $('#in-caltype').addEventListener('click', (e) => {
      if (!e.target.classList.contains('seg-btn')) return;
      $$('#in-caltype .seg-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      updateCalendarUI();
    });
    ['#in-year', '#in-month', '#in-day', '#in-leap'].forEach(sel => {
      $(sel).addEventListener('change', updateCalendarUI);
    });

    // 성별 세그먼트
    $('#in-gender').addEventListener('click', (e) => {
      if (!e.target.classList.contains('seg-btn')) return;
      $$('#in-gender .seg-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
    });

    // 시간 모름 체크
    $('#in-hour-unknown').addEventListener('change', (e) => {
      $('#in-hour').disabled = e.target.checked;
      $('#in-minute').disabled = e.target.checked;
    });

    // 프로필 저장
    $('#profile-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const inY = +$('#in-year').value, inM = +$('#in-month').value, inD = +$('#in-day').value;
      const isLunar = calType() === 'lunar';
      const isLeap = isLunar && $('#in-leap').checked;

      // 음력이면 양력으로 환산해서 저장합니다 (사주 계산은 전부 양력 기준)
      let sy = inY, sm = inM, sd = inD;
      if (isLunar) {
        const s = Lunar.lunarToSolar(inY, inM, isLeap, inD);
        if (!s) {
          toast(tr('음력 {0}. {1}{2}. {3}.은 없는 날짜예요', inY, isLeap ? tr('윤') : '', inM, inD));
          return;
        }
        sy = s.year; sm = s.month; sd = s.day;
      }

      const p = {
        name: named('#in-name', '손님'),
        year: sy, month: sm, day: sd,
        calendar: isLunar ? 'lunar' : 'solar',
        lunarInput: isLunar ? { year: inY, month: inM, day: inD, isLeap: isLeap } : null,
        hour: +$('#in-hour').value,
        minute: +$('#in-minute').value,
        hourUnknown: $('#in-hour-unknown').checked,
        solarCorrection: $('#in-solar-corr').checked,
        gender: $('#in-gender .seg-btn.active').dataset.v,
        mbti: $('#in-mbti').value,
      };
      // 양력 날짜 유효성 (음력은 위 변환에서 이미 검증됨)
      const dt = new Date(p.year, p.month - 1, p.day);
      if (dt.getMonth() + 1 !== p.month || dt.getDate() !== p.day) {
        toast(`${tr('존재하지 않는 날짜예요. 다시 확인해 주세요')} `);
        return;
      }
      Store.saveProfile(p);
      profile = p;
      const first = Store.initCoins();
      // 문이 열리고 들어간다
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      $('#storefront').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
      $('#storefront').classList.add('open');
      setTimeout(() => {
        $('#storefront').classList.remove('open');
        startApp(true);
        window.scrollTo(0, 0);
        if (first) toast(tr('첫 방문 선물로 엽전 {0}냥을 드렸어요', Store.REWARDS.signup));
      }, still ? 0 : 900);
    });

    // 탭
    $('#bottom-nav').addEventListener('click', (e) => {
      const btn = e.target.closest('.nav-btn');
      if (!btn) return;
      switchTab(btn.dataset.tab);
    });

    $('#coin-badge').addEventListener('click', () => switchTab('shop'));
    $('#btn-settings').addEventListener('click', openProfileEditor);
  }

  function startApp(printing) {
    saju = Saju.computeSaju(profile);
    Store.initCoins();
    $('#onboarding').classList.add('hidden');
    $('#main').classList.remove('hidden');
    $('#bottom-nav').classList.remove('hidden');
    $('#coin-badge').classList.remove('hidden');
    $('#btn-settings').classList.remove('hidden');
    switchTab('home');
    renderCoins();
    renderHome(printing);
    renderSaju();
    renderTarot();
    renderMatch();
    renderMbti();
    renderShop();
  }

  function switchTab(name) {
    $$('.tab').forEach(t => t.classList.remove('active'));
    $('#tab-' + name).classList.add('active');
    const on = name === 'deep' ? 'saju' : name;
    $$('.nav-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === on);
      b.dataset.tab === on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    });
    window.scrollTo({ top: 0 });
  }

  function renderCoins(bump) {
    if (bump) {
      const badge = $('#coin-badge');
      badge.classList.remove('bump');
      void badge.offsetWidth;
      badge.classList.add('bump');
    }
    const c = Store.getCoins() || 0;
    $('#coin-amount').textContent = c;
    const el = $('#shop-balance-num');
    if (el) el.textContent = c;
  }

  /* ==================== 홈 (오늘의 운세) ==================== */
  function renderHome(printing) {
    const today = new Date();
    const f = Fortune.dailyFortune(saju, today);
    const dateStr = today.getFullYear() + '. ' + (today.getMonth() + 1) + '. ' + today.getDate() + ' (' + day(today.getDay()) + ')';
    const line = (k, v) => `<div class="r-line"><span>${k}</span><i></i><b>${v}</b></div>`;
    const cats = [[tr('재물운'), 'money'], [tr('애정운'), 'love'], [tr('직장·학업운'), 'work'], [tr('건강운'), 'health']];

    $('#tab-home').innerHTML = `
      <div class="home-layout">
        <div class="printer ${printing ? 'printing' : ''}">
          <div class="printer-slot"></div>
          <div class="paper-window">
            <article class="paper">
              <div class="r-shop">${tr('운세 편의점')}</div>
              <div class="r-meta"><span>${dateStr}</span><span>${term('일진')} ${gz(f.day.hanja, f.day.name)}</span></div>
              <div class="r-meta"><span>${tr('받는 분')}</span><b>${esc(sir(profile.name))}</b></div>
              <hr class="double"/>
              <h1 class="r-head">${f.headline}</h1>
              <div class="r-total"><span>${tr('오늘의 총운')}</span><b>${pts(f.scores.total)}</b></div>
              <p>${f.total}</p>
              ${f.relComment ? `<p class="r-extra">${f.relComment}</p>` : ''}
              <hr/>
              ${cats.map(([name, key]) => `<div class="r-item">${line(name, tr('{0}점', f.scores[key]))}<p>${f[key]}</p></div>`).join('')}
              <hr/>
              <div class="r-sub">${tr('오늘 드리는 덤')}</div>
              ${line(tr('행운의 색'), f.lucky.color)}${line(tr('행운의 숫자'), f.lucky.number)}${line(tr('행운의 방향'), f.lucky.direction)}${line(tr('행운의 물건'), f.lucky.item)}${line(tr('행운의 음식'), f.lucky.food)}
              <p class="r-foot">${tr('내 사주에 부족한 {0} 기운을 채워 주는 것들로 골랐어요.', n(f.lucky.elem))}</p>
              <div class="barcode" aria-hidden="true"></div>
              <p class="r-foot">${tr('재미로 보는 참고 자료입니다')}</p>
            </article>
          </div>
          <button class="btn-gold" id="btn-receipt">${Art.icon('share')} ${tr('영수증 이미지로 저장하기')}</button>
        </div>

        <div class="home-side">
          <div class="card" id="attend-card"></div>
          <div id="weekly-section"></div>
          <div id="month-section"></div>
          <div class="card work-card">
            <div class="work-goods">${Art.goods('milk')}${Art.goods('snack')}${Art.goods('can')}</div>
            <div><div class="card-title">${tr('진열 알바 구해요')}</div>
            <p class="muted">${tr('넘어진 상품을 세워 주시면 엽전 {0}냥을 드려요. 하루 세 번까지예요.', Store.REWARDS.work)}</p></div>
            <button class="btn-ghost" data-work>${tr('알바하기')}</button>
          </div>
        </div>
      </div>
    `;

    $('#btn-receipt').addEventListener('click', () => openReceipt(f));
    renderAttend();
    renderWeekly();
    renderMonth();
  }

  /* ---------- 출석 도장 카드 ---------- */
  function renderAttend(justStamped) {
    const box = $('#attend-card');
    const done = !Store.canAttend(todayKey());
    const total = Store.stampCount();
    // 막 열 개를 채운 날은 꽉 찬 카드를 보여 준다
    const filled = done && total && total % Store.STAMPS === 0 ? Store.STAMPS : total % Store.STAMPS;
    box.innerHTML = `
      <div class="card-title">${tr('출석 도장')}<span class="spacer"></span><span class="muted">${tr('하루 {0}냥', Store.REWARDS.attendance)}</span></div>
      <div class="stamps">${Array.from({ length: Store.STAMPS }, (_, i) =>
        `<span class="${i < filled ? 'on' : ''}${justStamped && i === filled - 1 ? ' new' : ''}">${i < filled ? Art.icon('match') : i === Store.STAMPS - 1 ? '+' + Store.REWARDS.stampCard : i + 1}</span>`).join('')}</div>
      <button class="btn-gold" ${done ? 'disabled' : ''}>${done ? tr('오늘 도장은 찍었어요') : tr('도장 찍고 엽전 받기')}</button>`;
    box.querySelector('button').addEventListener('click', stamp);
  }

  function stamp() {
    if (!Store.attend(todayKey())) return;
    const full = Store.stampCount() % Store.STAMPS === 0;
    toast(full ? tr('도장 열 개를 채웠어요. 엽전 {0}냥', Store.REWARDS.attendance + Store.REWARDS.stampCard) : tr('엽전 {0}냥을 받았어요', Store.REWARDS.attendance));
    renderCoins(true);
    renderAttend(true);
    renderShop();
  }

  /* ---------- 영수증 공유 카드 ---------- */
  function openReceipt(fortune) {
    // 오늘 뽑은 타로가 있으면 영수증에 함께 인쇄
    const draws = Store.tarotDrawsToday(todayKey());
    const tarot = draws > 0 ? drawTarotCard(draws) : null;
    const lun = profile.lunarInput;

    const canvas = Receipt.render({
      profile, saju, fortune, tarot,
      lunar: lun ? tr('음력 {0}. {1}{2}. {3}. (양력 {4}. {5}. {6}.)', lun.year, lun.isLeap ? tr('윤') : '', lun.month, lun.day, profile.year, profile.month, profile.day) : null,
      seed: todayKey() + '-' + profileSig(profile),
    });

    showReceiptModal(canvas, Receipt.fileName({ fortune }), tr('오늘의 영수증'));
  }

  /* 궁합 영수증 — 공유가 목적이라 결제 없이 누구나 뽑을 수 있습니다.
   * 다만 조언 문구는 상세 풀이를 연 분에게만 인쇄됩니다. */
  function openMatchReceipt(match, unlocked) {
    const canvas = Receipt.render({
      type: 'match',
      me: profile, you: partner,
      meSaju: saju, youSaju: partnerSaju,
      match, unlocked,
      date: new Date(),
      seed: profileSig(profile) + '::' + partnerSig(partner),
    });
    showReceiptModal(canvas, Receipt.fileName({ type: 'match', date: new Date() }), tr('궁합 영수증'));
  }

  function showReceiptModal(canvas, name, title) {
    $('#modal-content').innerHTML = `
      <div class="modal-title">${title}</div>
      <div class="receipt-wrap" id="receipt-wrap"></div>
      <div class="modal-actions" style="margin-top:14px;">
        ${Receipt.canShareFiles() ? `<button class="btn-gold" id="btn-receipt-share">${tr('공유하기')}</button>` : ''}
        <button class="${Receipt.canShareFiles() ? 'btn-ghost' : 'btn-gold'}" id="btn-receipt-save">${tr('저장하기')}</button>
        <button class="btn-ghost" id="btn-receipt-close">${tr('닫기')}</button>
      </div>`;
    canvas.style.width = '100%';
    canvas.style.display = 'block';
    $('#receipt-wrap').appendChild(canvas);
    openModal();

    const run = (job) => job(canvas, name).then(r => {
      if (r === 'downloaded') toast(tr('영수증을 저장했어요'));
      else if (r === 'shared') toast(tr('영수증을 공유했어요'));
    }).catch(() => toast(tr('저장하지 못했어요. 잠시 뒤 다시 눌러 주세요')));
    if (Receipt.canShareFiles()) $('#btn-receipt-share').addEventListener('click', () => run(Receipt.share));
    $('#btn-receipt-save').addEventListener('click', () => run(Receipt.download));
    $('#btn-receipt-close').addEventListener('click', closeModal);
  }

  /* ---------- 주간 운세 (유료 상품) ---------- */
  function renderWeekly() {
    const wk = Fortune.weekKey(new Date());
    const unlocked = Store.isWeeklyUnlocked(wk);
    const wrap = $('#weekly-section');

    if (!unlocked) {
      wrap.innerHTML = `
        <div class="card product">
          <div class="product-pic">${Art.goods('milk')}</div>
          <div class="product-info">
            <h3>${tr('이번 주 운세')}</h3>
            <ul><li>${tr('7일 동안의 점수와 한 줄 풀이')}</li><li>${tr('가장 좋은 날과 조심할 날')}</li><li>${tr('한 번 사면 이번 주 내내')}</li></ul>
          </div>
          <button class="btn-gold" id="btn-unlock-weekly">${Art.coin()} ${tr('{0}냥으로 사기', Store.PRICES.weekly)}</button>
        </div>`;
      $('#btn-unlock-weekly').addEventListener('click', () => {
        if (Store.unlockWeekly(wk)) {
          renderCoins(true);
          renderWeekly();
        } else {
          needCoins(tr('주간 운세는 {0}냥이 필요해요.', Store.PRICES.weekly));
        }
      });
      return;
    }

    const w = Fortune.weeklyFortune(saju, new Date());
    wrap.innerHTML = `
      <div class="card">
        <div class="card-title">${tr('주간 운세')}<span class="spacer"></span><span class="muted">${tr('평균 {0}점', w.avg)}</span></div>
        <p class="fortune-text" style="margin-bottom:12px;">${w.summary}</p>
        ${w.days.map(d => {
          const dt = d.date;
          const isBest = d === w.best, isWorst = d === w.worst;
          return `
          <div class="week-row">
            <div class="week-day">${dt.getMonth() + 1}/${dt.getDate()} (${day(dt.getDay())})<small>${read(d.day.hanja, d.day.name) || d.day.hanja}</small></div>
            <div class="week-head">${d.headline}${isBest ? `<span class="badge best">${tr('가장 좋은 날')}</span>` : ''}${isWorst ? `<span class="badge worst">${tr('조심할 날')}</span>` : ''}</div>
            <div class="week-score">${d.scores.total}</div>
          </div>`;
        }).join('')}
        <p class="muted" style="margin-top:10px;">${tr('가장 좋은 날에 중요한 약속·결정을 배치해 보세요.')}</p>
      </div>`;
  }

  /* ---------- 좋은 날 달력 (유료 상품) ---------- */
  const DAY_KINDS = [['total', tr('무엇이든')], ['love', tr('만남')], ['money', tr('돈')], ['work', tr('일·시험')], ['health', tr('쉬는 날')]];
  const cal = { next: false, kind: 'total', pick: null };

  function renderMonth() {
    const wrap = $('#month-section'), now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth() + (cal.next ? 1 : 0), 1);
    const y = first.getFullYear(), m = first.getMonth() + 1, key = Fortune.monthKey(y, m);
    const seg = `
      <div class="seg cal-months">${[0, 1].map(i => {
        const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
        return `<button type="button" class="seg-btn${cal.next === !!i ? ' active' : ''}" data-next="${i}" aria-pressed="${cal.next === !!i}">${i ? tr('다음 달') : tr('이번 달')} <small>${month(d.getMonth() + 1)}</small></button>`;
      }).join('')}</div>`;
    const bindMonths = () => wrap.querySelectorAll('[data-next]').forEach(b => b.addEventListener('click', () => {
      cal.next = b.dataset.next === '1'; cal.pick = null; renderMonth();
      wrap.querySelector(`[data-next="${b.dataset.next}"]`).focus({ preventScroll: true });
    }));

    if (!Store.isMonthUnlocked(key)) {
      wrap.innerHTML = `
        <div class="card">
          ${seg}
          <div class="product">
            <div class="product-pic">${Art.goods('calendar')}</div>
            <div class="product-info">
              <h3>${tr('좋은 날 달력')}</h3>
              <ul><li>${tr('만남, 돈, 일, 쉬는 날에 맞는 날')}</li><li>${tr('{0} 한 달의 날마다 점수와 풀이', month(m))}</li><li>${tr('한 번 사면 그 달 내내')}</li></ul>
            </div>
            <button class="btn-gold" id="btn-unlock-month">${Art.coin()} ${tr('{0}냥으로 사기', Store.PRICES.goodDays)}</button>
          </div>
        </div>`;
      bindMonths();
      $('#btn-unlock-month').addEventListener('click', () => {
        if (!Store.unlockMonth(key)) return needCoins(tr('좋은 날 달력은 {0}냥이 필요해요.', Store.PRICES.goodDays));
        renderCoins(true);
        renderMonth();
      });
      return;
    }

    const r = Fortune.monthFortune(saju, y, m, cal.kind, now);
    const today = todayKey(), at = (d) => Fortune.dateKey(d.date);
    const sel = r.days.find(d => at(d) === cal.pick) || r.best[0] || r.days[r.days.length - 1];
    const tone = (s) => s >= 80 ? 4 : s >= 70 ? 3 : s >= 58 ? 2 : 1;
    wrap.innerHTML = `
      <div class="card">
        <div class="card-title">${tr('좋은 날 달력')}</div>
        ${seg}
        <div class="cal-kinds" role="group" aria-label="${tr('무엇을 할 날인가요')}">${DAY_KINDS.map(([k, name]) => `<button type="button" data-kind="${k}" aria-pressed="${k === cal.kind}">${name}</button>`).join('')}</div>
        <div class="cal-grid">
          ${[0, 1, 2, 3, 4, 5, 6].map(i => `<span class="cal-dow" aria-hidden="true">${day(i)}</span>`).join('')}
          ${r.days.map((d, i) => {
            const s = d.scores[cal.kind], best = r.best.includes(d);
            const cls = ['cal-day', 't' + tone(s), best && 'best', at(d) < today && 'past', at(d) === today && 'today'].filter(Boolean).join(' ');
            return `<button type="button" class="${cls}" data-day="${at(d)}" aria-pressed="${d === sel}"${i ? '' : ` style="grid-column-start:${r.lead + 1}"`} aria-label="${date(0, m, i + 1)}, ${tr('{0}점', s)}${best ? ', ' + tr('좋은 날') : ''}"><b>${i + 1}</b><small>${s}</small></button>`;
          }).join('')}
        </div>
        <p class="muted cal-key"><i></i>${tr('남은 날 가운데 점수가 높은 세 날')}</p>
        <div class="cal-pick" aria-live="polite">
          <div class="cal-pick-head"><b>${date(0, m, sel.date.getDate())} (${day(sel.date.getDay())})</b><span class="muted">${tr('일진 {0}', read(sel.day.hanja, sel.day.name) || sel.day.hanja)}</span><span class="spacer"></span><b>${pts(sel.scores[cal.kind])}</b></div>
          <p>${cal.kind === 'total' ? sel.headline : sel[cal.kind]}</p>
          ${sel.relComment ? `<p class="muted">${sel.relComment}</p>` : ''}
        </div>
      </div>`;
    bindMonths();
    const again = (attr, v) => { renderMonth(); wrap.querySelector(`[data-${attr}="${v}"]`).focus({ preventScroll: true }); };
    wrap.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => { cal.kind = b.dataset.kind; cal.pick = null; again('kind', b.dataset.kind); }));
    wrap.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => { cal.pick = b.dataset.day; again('day', b.dataset.day); }));
  }

  /* ==================== 내 사주 ==================== */
  function renderSaju() {
    const D = SajuData.DAY_MASTER[saju.dayMasterName];
    const g = saju.tenGods;
    const timeStr = profile.hourUnknown ? tr('(시간 모름)') : String(profile.hour).padStart(2, '0') + ':' + String(profile.minute).padStart(2, '0');
    const lun = profile.lunarInput || Lunar.solarToLunar(profile.year, profile.month, profile.day);
    const lunStr = lun ? tr('음력 {0}. {1}{2}. {3}.', lun.year, lun.isLeap ? tr('윤') : '', lun.month, lun.day) : '';
    const birthStr = profile.calendar === 'lunar'
      ? tr('{0} · 양력 {1}. {2}. {3}. {4}', lunStr, profile.year, profile.month, profile.day, timeStr)
      : tr('양력 {0}. {1}. {2}. {3} · {4}', profile.year, profile.month, profile.day, timeStr, lunStr);

    const pillarCol = (label, p, gods) => p ? `
      <div class="pillar">
        <div class="p-label">${term(label)}</div>
        <div class="p-hanja">${p.hanja[0]}<br/>${p.hanja[1]}</div>
        <div class="p-han">${read(p.hanja, p.name)}</div>
        <span class="elem-chip" style="background:${Saju.ELEM_COLOR[p.stemElem]}">${chip(p.stemElem)}</span><span class="elem-chip" style="background:${Saju.ELEM_COLOR[p.branchElem]}">${chip(p.branchElem)}</span>
        ${gods ? `<div class="p-god">${term(gods.stem)}<br/>${term(gods.branch)}</div>` : ''}
      </div>` : `
      <div class="pillar">
        <div class="p-label">${term(label)}</div>
        <div class="p-hanja" style="color:var(--sub)">?<br/>?</div>
        <div class="p-han muted">${tr('시간 모름')}</div>
      </div>`;

    const maxCnt = Math.max(...Saju.ELEMENTS.map(e => saju.elemCount[e]), 1);

    $('#tab-saju').innerHTML = `
      <div class="section-head">
        <h2>${tr('{0}의 사주팔자', esc(sir(profile.name)))}</h2>
        <p>${tr('{0} · {1}년생 {2}', birthStr, saju.sajuYear, zodiac(saju))}</p>
      </div>

      <div class="card">
        <div class="card-title">${term('사주팔자', tr('四柱 나의 네 기둥'))}</div>
        <div class="term-hint">${tr('점선이 그어진 낱말을 누르면 뜻풀이가 나와요')}</div>
        <div class="pillars">
          ${pillarCol('시주', saju.hour, g.hour)}
          ${pillarCol('일주', saju.day, g.day)}
          ${pillarCol('월주', saju.month, g.month)}
          ${pillarCol('년주', saju.year, g.year)}
        </div>
        <p class="muted" style="margin-top:10px;">${tr('{0}({1}의 {2}) <b>{3}</b>이 사주의 주인공, 바로 "나"입니다.', term('일간'), term('일주'), term('천간'), gz(saju.dayMasterHanja, saju.dayMasterName))}</p>
      </div>

      <div class="card">
        <div class="dm-hero">
          <div class="dm-symbol">${Art.nature(saju.dayMasterName)}</div>
          <div class="dm-name">${tr('{0} 일간: {1}', dm(saju), symName(D))}</div>
          <div class="dm-title">"${D.title}"</div>
          <div class="dm-core">${D.core}</div>
        </div>
        <p class="fortune-text">${D.desc}</p>
        <div class="divider"></div>
        <div class="info-line"><span class="ik">${tr('강점')}</span><span>${D.strength}</span></div>
        <div class="info-line"><span class="ik">${tr('주의점')}</span><span>${D.caution}</span></div>
      </div>

      <div id="deep-section"></div>

      <div class="card">
        <div class="card-title">${tr('{0} 밸런스', term('오행'))}</div>
        ${Saju.ELEMENTS.map(e => `
          <div class="elem-bar-row">
            <div class="elem-name">${Art.element(e)}${elem(e)}</div>
            <div class="elem-track"><div class="elem-fill" style="width:${(saju.elemCount[e] / maxCnt) * 100}%;background:${Saju.ELEM_COLOR[e]}"></div></div>
            <div class="elem-cnt">${saju.elemCount[e]}</div>
          </div>`).join('')}
        <div class="divider"></div>
        <p class="fortune-text">${tr('가장 강한 기운은 <b>{0}</b>, {1}.', elem(saju.dominant), SajuData.ELEMENT_DESC[saju.dominant].keyword)}</p>
        <p class="muted" style="margin-top:6px;">${SajuData.ELEMENT_DESC[saju.lacking].lack}</p>
      </div>

      ${renderLuckCard()}
      ${renderLifeStageCard()}
      ${renderVoidCard()}
      ${renderSinsalCard()}

      ${saju.boundaryUncertain ? `
      <div class="card" >
        <div class="card-title">${tr('확인이 필요해요')}</div>
        <p class="fortune-text">${tr('태어나신 날이 {0}가 바뀌는 바로 그날입니다. 절기는 <b>시각</b>까지 따지기 때문에, 태어난 시간에 따라 {1} 또는 {2}가 달라질 수 있어요.', term('절기'), term('년주'), term('월주'))}</p>
        <p class="muted" style="margin-top:8px;">${tr('현재는 정오(12시)에 태어난 것으로 계산했습니다. 정확한 시간을 아신다면 오른쪽 위 내 정보에서 고쳐 주세요.')}</p>
      </div>` : ''}

      <div class="card">
        <div class="card-title">${tr('이 앱은 이렇게 계산합니다')}</div>
        <div class="info-line"><span class="ik">${term('절기')}</span><span>${tr('태양의 위치(황경)를 직접 계산해 절기 <b>시각까지</b> 구합니다. 근사식을 쓰지 않아 입춘 등 경계일 출생도 정확합니다.')}</span></div>
        <div class="info-line"><span class="ik">${term('태양시')}</span><span>${profile.solarCorrection === false ? tr('보정하지 않음 (해외 출생)') : `${tr('시계 시각에서 <b>{0}분</b>을 빼서 계산했습니다.', saju.solarShiftMin)}`}</span></div>
        ${profile.solarCorrection !== false && saju.solarShiftMin !== 30 ? `<p class="muted" style="margin-top:6px;">${tr('{0}년 당시 한국의 표준시가 지금과 달랐습니다{1}. 그래서 보정값이 요즘(30분)과 다릅니다.', profile.year, saju.solarShiftMin === 90 ? ` ${tr('(서머타임 시행 중)')}` : saju.solarShiftMin === 0 ? ` ${tr('(동경 127.5도 기준)')}` : '')}</p>` : ''}
        <div class="info-line"><span class="ik">${tr('한계')}</span><span>${tr('1930년 이후 출생만 계산합니다. 절기가 바뀌는 시각에서 10분 안쪽에 태어났다면 결과가 달라질 수 있어요. 해석은 재미로 보는 참고 자료예요.')}</span></div>
      </div>

      <div class="card">
        <div class="card-title">${tr('용어 사전')}</div>
        <p class="muted" style="margin-bottom:10px;">${tr('어려운 말이 나오면 언제든 여기서 찾아보세요.')}</p>
        <div class="glossary-grid">
          ${Object.keys(SajuData.GLOSSARY).map(w => `<button class="term-chip" data-term="${w}">${n(w)}</button>`).join('')}
        </div>
      </div>
    `;

    const genderBtn = $('#btn-set-gender');
    if (genderBtn) genderBtn.addEventListener('click', openProfileEditor);

    renderDeepCard();
  }

  /* ---------- 대운 (성별 기반) ---------- */
  function renderLuckCard() {
    if (!saju.luck) {
      return `
        <div class="card">
          <div class="card-title">${tr('{0} (10년 주기 운의 흐름)', term('대운'))}</div>
          <p class="fortune-text">${tr('대운은 <b>태어난 해의 음양과 성별</b>이 맞물려 방향이 정해집니다. (양남음녀는 순행, 음남양녀는 역행) 성별을 선택하지 않으셔서 계산할 수 없어요.')}</p>
          <button class="btn-ghost btn-sm" id="btn-set-gender" style="margin-top:10px;">${tr('성별 선택하고 대운 보기')}</button>
        </div>`;
    }
    const L = saju.luck;
    const age = ageOf(profile);
    return `
      <div class="card">
        <div class="card-title">${tr('{0} (10년 주기 운의 흐름)', term('대운'))}<span class="spacer"></span><span class="muted">${term(L.direction)} · ${term('대운수')} ${L.startAge}</span></div>
        <p class="fortune-text" style="margin-bottom:12px;">${SajuData.LUCK_INTRO[L.direction]}</p>
        ${L.list.map(d => {
          const now = age >= d.from && age <= d.to;
          const god = Saju.tenGod(saju.dayMaster, d.stem);
          return `
          <div class="week-row${now ? ' now' : ''}">
            <div class="week-day">${tr('{0}~{1}세{2}', d.from, d.to, now ? `<small>${tr('지금')}</small>` : '')}</div>
            <div class="week-head"><b style="color:var(--text)">${d.hanja} ${read(d.hanja, d.name)}</b> · ${term(god)}</div>
            <div class="week-score">${n(d.stemElem)}${lang === 'en' ? ', ' : ''}${n(d.branchElem)}</div>
          </div>`;
        }).join('')}
        <p class="muted" style="margin-top:10px;">${tr('대운은 10년마다 인생의 배경 음악이 바뀌는 것과 같아요. 지금 대운의 십신이 요즘 나에게 강하게 작동하는 에너지입니다.')}</p>
      </div>`;
  }

  /* ---------- 12운성 ---------- */
  function renderLifeStageCard() {
    const L = saju.lifeStages;
    const D = SajuData.LIFE_STAGE_DESC;
    const cols = [
      { label: '시주', stage: L.hour },
      { label: '일주', stage: L.day },
      { label: '월주', stage: L.month },
      { label: '년주', stage: L.year },
    ];
    const mine = D[L.day];
    const strong = ['건록', '제왕', '관대', '장생'];
    const monthStrong = strong.indexOf(L.month) !== -1;

    return `
      <div class="card">
        <div class="card-title">${tr('{0} — 기둥마다 달라지는 나의 기세', term('12운성'))}</div>
        <div class="pillars">
          ${cols.map(c => c.stage ? `
            <div class="pillar ${c.label === '일주' ? 'pillar-hl' : ''}">
              <div class="p-label">${n(c.label)}</div>
              ${Art.stageRing(c.stage)}
              <div class="stage-name">${n(c.stage)}</div>
              <div class="p-han">${D[c.stage].hanja}</div>
            </div>` : `
            <div class="pillar">
              <div class="p-label">${n(c.label)}</div>
              <div class="stage-none">?</div>
              <div class="p-han muted">${tr('시간 모름')}</div>
            </div>`).join('')}
        </div>
        <div class="divider"></div>
        <p class="fortune-text">${tr('<b>나 자신(일주)은 {0}</b>. {1}. {2}', term(L.day, lang === 'ko' ? L.day + '(' + mine.hanja + ')' : n(L.day)), mine.short, mine.desc)}</p>
        <p class="muted" style="margin-top:8px;">${monthStrong
          ? `${tr('월주가 <b>{0}</b>이라 사회 활동에서 기운이 강하게 드러납니다. 밖에서 인정받는 힘이 있어요.', n(L.month))}`
          : `${tr('월주가 <b>{0}</b>이라 밖으로 뻗기보다 안을 다지는 흐름입니다. 조급해하지 않아도 됩니다.', n(L.month))}`}</p>
      </div>`;
  }

  /* ---------- 공망 ---------- */
  function renderVoidCard() {
    const V = SajuData.VOID_DESC;
    const names = saju.voids.map(b => gz(Saju.BRANCH_HANJA[b], Saju.BRANCHES[b])).join(' · ');
    const hit = saju.voidPillars;
    return `
      <div class="card">
        <div class="card-title">${term('공망')}<span class="spacer"></span><span class="muted">${names}</span></div>
        <p class="muted" style="margin-bottom:10px;">${V.intro}</p>
        ${hit.length
          ? hit.map(p => `<div class="rel-comment" style="margin-bottom:8px;">${V.byPillar[p]}</div>`).join('')
          : `<p class="fortune-text">${V.none}</p>`}
        <div class="tarot-advice" style="margin-top:10px;">${V.tip}</div>
      </div>`;
  }

  /* ---------- 신살 ---------- */
  function renderSinsalCard() {
    if (!saju.sinsal.length) return '';
    return `
      <div class="card">
        <div class="card-title">${tr('내 사주의 {0}', term('신살', tr('신살(神煞)')))}</div>
        ${saju.sinsal.map(n => {
          const s = SajuData.SINSAL_DESC[n];
          return `
          <div style="margin-bottom:14px;">
            <div style="font-weight:800;">${s.title}</div>
            <p class="fortune-text" style="margin-top:4px;">${s.desc}</p>
            <div class="tarot-advice" style="margin-top:8px;">${s.tip}</div>
          </div>`;
        }).join('')}
      </div>`;
  }

  /* ---------- 심층분석 (유료 상품) ----------
   * 첫 줄은 누구나 보고, 나머지는 따로 여는 화면에서 봅니다. */
  function renderDeepCard() {
    if (typeof DeepView === 'undefined') return;
    const unlocked = Store.isDeepUnlocked(deepSig(profile), profileSig(profile));
    const t = DeepView.teaser(saju, new Date(), ageOf(profile));
    const wrap = $('#deep-section');
    wrap.innerHTML = `
      <div class="card product deep-card">
        <div class="product-pic">${Art.goods('bento')}</div>
        <div class="product-info"><p>${tr('심층분석이 본 {0}은', esc(sir(profile.name)))}</p><h3>${t.head}</h3></div>
        <ul><li>${tr('다섯 기운의 비율과 힘의 저울')}</li><li>${tr('일, 돈, 사랑, 사람, 마음에 대한 답')}</li><li>${tr('10년 흐름, 앞으로 5년과 열두 달')}</li></ul>
        <button class="btn-gold" id="btn-deep">${unlocked ? tr('심층분석 열기') : tr('{0} {1}냥으로 심층분석 보기', Art.coin(), Store.PRICES.deepReport)}</button>
      </div>`;
    $('#btn-deep').addEventListener('click', () => {
      if (unlocked) return openDeep(false);
      if (!Store.unlockDeep(deepSig(profile))) return needCoins(tr('심층분석은 {0}냥이 필요해요.', Store.PRICES.deepReport));
      renderCoins(true);
      renderDeepCard();
      openDeep(true);
    });
  }

  function openDeep(fresh) {
    DeepView.render($('#tab-deep'), {
      saju, fresh, term, age: ageOf(profile),
      name: esc(sir(profile.name)),
      onBack: () => history.back(),
      onGender: openProfileEditor,
    });
    history.pushState({ deep: 1 }, '');
    switchTab('deep');
  }
  // 휴대폰의 뒤로 가기로도 내 사주에 돌아온다
  window.addEventListener('popstate', () => {
    if (!$('#tab-deep').classList.contains('active') || $('#main').classList.contains('hidden')) return;
    closeModal();
    switchTab('saju');
    $('#deep-section').scrollIntoView({ block: 'center' });
  });

  /* ==================== 타로 ==================== */
  function renderTarot() {
    const draws = Store.tarotDrawsToday(todayKey());
    const wrap = $('#tab-tarot');

    wrap.innerHTML = `
      <div class="section-head">
        <h2>${tr('오늘의 타로')}</h2>
        <p>${tr('하루 한 장은 무료, 더 뽑으면 한 장에 {0}냥이에요.', Store.PRICES.tarotExtra)}</p>
      </div>
      <div class="tarot-stage" id="tarot-stage"></div>
    `;

    const stage = $('#tarot-stage');
    if (draws === 0) renderSpread(stage, false);
    else showTarotResult(stage, drawTarotCard(draws), draws);
  }

  // n번째 카드. 오늘 이미 나온 카드는 다시 나오지 않는다
  function drawTarotCard(n) {
    const seed = 'tarot-' + todayKey() + '-' + profileSig(profile) + '-';
    const seen = new Set();
    let result = null;
    for (let i = 1; i <= n; i++) {
      let salt = 0;
      do { result = Tarot.drawCard(seed + i + (salt ? '/' + salt : '')); salt++; }
      while (seen.has(result.card.id) && seen.size < Tarot.CARDS.length);
      seen.add(result.card.id);
    }
    return result;
  }

  /* 부채꼴로 펼친 카드 가운데 한 장을 고른다 */
  function renderSpread(stage, paid) {
    const N = 9;
    stage.innerHTML = `
      <div class="spread">${Array.from({ length: N }, (_, i) =>
        `<button class="t-card" style="--i:${i - (N - 1) / 2};--n:${i}" aria-label="${tr('{0}번째 카드', i + 1)}">${Art.tarotBack()}</button>`).join('')}</div>
      <p class="spread-msg">${tr('마음이 가는 카드를 한 장 고르세요')}</p>
      ${paid ? `<button class="btn-ghost" id="btn-spread-back">${tr('그만 뽑기')}</button>` : ''}`;
    if (paid) $('#btn-spread-back').addEventListener('click', renderTarot);
    stage.querySelectorAll('.t-card').forEach(btn => btn.addEventListener('click', () => {
      if (stage.dataset.busy) return;
      if (paid && !Store.payTarotExtra()) return needCoins(tr('한 장 더 뽑으려면 {0}냥이 필요해요.', Store.PRICES.tarotExtra));
      if (paid) renderCoins(true);
      const n = Store.recordTarotDraw(todayKey());
      stage.dataset.busy = '1';
      btn.classList.add('picked');
      stage.querySelector('.spread').classList.add('gone');
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(() => {
        delete stage.dataset.busy;
        showTarotResult(stage, drawTarotCard(n), n, true);
      }, still ? 0 : 650);
    }));
  }

  function showTarotResult(stage, result, drawCount, fresh) {
    const { card, reversed } = result;
    stage.innerHTML = `
      <div class="tarot-result">
        <div class="flip ${fresh ? 'fresh' : ''}">
          <div class="flip-in">
            <div class="flip-back">${Art.tarotBack()}</div>
            <div class="flip-front">
              <div class="t-face ${reversed ? 'rev' : ''}"><span>${Art.ROMAN[card.id]}</span>${Art.tarot(card.id)}<b>${card.name}</b></div>
            </div>
          </div>
        </div>
        <div class="tarot-text">
          <h3>${card.name}${reversed ? ` <small>${tr('거꾸로 나왔어요')}</small>` : ''}</h3>
          <div class="tarot-keywords">${card.keywords.map(k => `<span>${k}</span>`).join('')}</div>
          <p>${reversed ? card.reversed : card.upright}</p>
          <p class="tip">${tr('<b>오늘의 조언</b>{0}', card.advice)}</p>
          <p class="muted">${tr('오늘 {0}번째 카드예요. 자정이 지나면 무료 카드가 새로 들어와요.', drawCount)}</p>
          <button class="btn-gold" id="btn-tarot-extra" ${drawCount >= Tarot.CARDS.length ? 'disabled' : ''}>${Art.coin()} ${tr('{0}냥 내고 한 장 더', Store.PRICES.tarotExtra)}</button>
        </div>
      </div>`;
    $('#btn-tarot-extra').addEventListener('click', () => {
      if ((Store.getCoins() || 0) < Store.PRICES.tarotExtra) needCoins(tr('한 장 더 뽑으려면 {0}냥이 필요해요.', Store.PRICES.tarotExtra));
      else renderSpread(stage, true);
    });
  }

  /* ==================== 궁합 ==================== */
  let partner = null;       // 상대방 프로필
  let partnerSaju = null;

  const partnerSig = (p) => ['M', p.year, p.month, p.day, p.hourUnknown ? 'x' : p.hour + ':' + p.minute, p.gender].join('|');

  function renderMatch() {
    partner = Store.getLastPartner();
    partnerSaju = partner ? Saju.computeSaju(partner) : null;

    const nowY = new Date().getFullYear();
    const years = [];
    for (let y = nowY; y >= 1930; y--) years.push(y);

    $('#tab-match').innerHTML = `
      <div class="section-head">
        <h2>${tr('궁합 보기')}</h2>
        <p>${tr('상대방의 생년월일을 넣으면 두 사주를 견주어 봐 드려요.')}</p>
      </div>

      <div class="card">
        <div class="card-title">${tr('상대방 정보')}</div>
        <label class="field">
          <span>${tr('이름 (또는 별명)')}</span>
          <input type="text" id="p-name" maxlength="12" placeholder="${tr('예: 그 사람')}" value="${partner ? esc(guest(partner.name)) : ''}" />
        </label>
        <div class="field" role="group">
          <span>${tr('생년월일')}</span>
          <div class="seg" id="p-caltype">
            <button type="button" data-v="solar" class="seg-btn ${partner && partner.calendar === 'lunar' ? '' : 'active'}">${tr('양력')}</button>
            <button type="button" data-v="lunar" class="seg-btn ${partner && partner.calendar === 'lunar' ? 'active' : ''}">${tr('음력')}</button>
          </div>
          <div class="row3" style="margin-top:8px;">
            <select id="p-year">${years.map(y => `<option value="${y}">${tr('{0}년', y)}</option>`).join('')}</select>
            <select id="p-month">${[...Array(12)].map((_, i) => `<option value="${i + 1}">${month(i + 1)}</option>`).join('')}</select>
            <select id="p-day"></select>
          </div>
          <label class="check-line hidden" id="p-leap-line">
            <input type="checkbox" id="p-leap" /> ${tr('윤달이에요')} <span id="p-leap-hint"></span>
          </label>
          <p class="cal-preview" id="p-preview"></p>
        </div>
        <div class="field" role="group">
          <span>${tr('태어난 시간 <small>(모르면 넘어가도 돼요)</small>')}</span>
          <div class="row2">
            <select id="p-hour">${[...Array(24)].map((_, i) => `<option value="${i}">${tr('{0}시', String(i).padStart(2, '0'))}</option>`).join('')}</select>
            <select id="p-minute">${[...Array(12)].map((_, i) => `<option value="${i * 5}">${tr('{0}분', String(i * 5).padStart(2, '0'))}</option>`).join('')}</select>
          </div>
          <label class="check-line"><input type="checkbox" id="p-hour-unknown" /> ${tr('태어난 시간을 몰라요')}</label>
        </div>
        <div class="field" role="group">
          <span>${tr('성별')}</span>
          <div class="seg" id="p-gender">
            <button type="button" data-v="F" class="seg-btn active">${tr('여성')}</button>
            <button type="button" data-v="M" class="seg-btn">${tr('남성')}</button>
            <button type="button" data-v="X" class="seg-btn">${tr('선택 안 함')}</button>
          </div>
        </div>
        <button class="btn-primary" id="btn-match-go">${tr('궁합 보기')}</button>
      </div>

      <div id="match-result"></div>
    `;

    // 저장된 상대 값 되살리기
    if (partner) {
      const lu = partner.calendar === 'lunar' && partner.lunarInput;
      $('#p-year').value = lu ? partner.lunarInput.year : partner.year;
      $('#p-month').value = lu ? partner.lunarInput.month : partner.month;
      $('#p-leap').checked = lu ? !!partner.lunarInput.isLeap : false;
      updatePartnerCalendar();
      $('#p-day').value = lu ? partner.lunarInput.day : partner.day;
      $('#p-hour').value = partner.hour;
      $('#p-minute').value = partner.minute;
      $('#p-hour-unknown').checked = partner.hourUnknown;
      $('#p-hour').disabled = partner.hourUnknown;
      $('#p-minute').disabled = partner.hourUnknown;
      $$('#p-gender .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.v === partner.gender));
    }
    if (!partner) {
      $('#p-year').value = 1995;
      $('#p-hour').value = 12;
    }
    updatePartnerCalendar();

    $('#p-caltype').addEventListener('click', (e) => {
      if (!e.target.classList.contains('seg-btn')) return;
      $$('#p-caltype .seg-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      updatePartnerCalendar();
    });
    $('#p-gender').addEventListener('click', (e) => {
      if (!e.target.classList.contains('seg-btn')) return;
      $$('#p-gender .seg-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
    });
    ['#p-year', '#p-month', '#p-day', '#p-leap'].forEach(s => $(s).addEventListener('change', updatePartnerCalendar));
    $('#p-hour-unknown').addEventListener('change', (e) => {
      $('#p-hour').disabled = e.target.checked;
      $('#p-minute').disabled = e.target.checked;
    });
    $('#btn-match-go').addEventListener('click', runMatch);

    if (partner) renderMatchResult();
  }

  function partnerCalType() { return $('#p-caltype .seg-btn.active').dataset.v; }

  function updatePartnerCalendar() {
    const sel = $('#p-day'), keep = +sel.value || 1;
    const y = +$('#p-year').value, m = +$('#p-month').value;
    const leapLine = $('#p-leap-line'), preview = $('#p-preview');

    if (partnerCalType() === 'solar') {
      leapLine.classList.add('hidden');
      $('#p-leap').checked = false;
      sel.innerHTML = '';
      const last = new Date(y, m, 0).getDate();
      for (let d = 1; d <= last; d++) sel.add(new Option(tr('{0}일', d), d));
      sel.value = Math.min(keep, last);
      preview.textContent = '';
      return;
    }
    const leapM = Lunar.leapMonthOf(y);
    if (leapM === m) {
      leapLine.classList.remove('hidden');
      $('#p-leap-hint').innerHTML = `<span class="muted">${tr('— {0}년에는 윤{1}월이 있어요', y, leapM)}</span>`;
    } else {
      leapLine.classList.add('hidden');
      $('#p-leap').checked = false;
    }
    const isLeap = $('#p-leap').checked;
    const days = Lunar.daysInLunarMonth(y, m, isLeap) || 30;
    sel.innerHTML = '';
    for (let d = 1; d <= days; d++) sel.add(new Option(tr('{0}일', d), d));
    sel.value = Math.min(keep, days);
    const s = Lunar.lunarToSolar(y, m, isLeap, +sel.value);
    preview.innerHTML = s ? `${tr('양력으로는 <b>{0}</b>이에요', date(s.year, s.month, s.day))}` : '';
  }

  function runMatch() {
    const inY = +$('#p-year').value, inM = +$('#p-month').value, inD = +$('#p-day').value;
    const isLunar = partnerCalType() === 'lunar';
    const isLeap = isLunar && $('#p-leap').checked;

    let sy = inY, sm = inM, sd = inD;
    if (isLunar) {
      const s = Lunar.lunarToSolar(inY, inM, isLeap, inD);
      if (!s) { toast(tr('음력 {0}. {1}{2}. {3}.은 없는 날짜예요', inY, isLeap ? tr('윤') : '', inM, inD)); return; }
      sy = s.year; sm = s.month; sd = s.day;
    }
    const dt = new Date(sy, sm - 1, sd);
    if (dt.getMonth() + 1 !== sm || dt.getDate() !== sd) { toast(`${tr('존재하지 않는 날짜예요')} `); return; }

    partner = {
      name: named('#p-name', '상대방'),
      year: sy, month: sm, day: sd,
      calendar: isLunar ? 'lunar' : 'solar',
      lunarInput: isLunar ? { year: inY, month: inM, day: inD, isLeap: isLeap } : null,
      hour: +$('#p-hour').value,
      minute: +$('#p-minute').value,
      hourUnknown: $('#p-hour-unknown').checked,
      solarCorrection: true,
      gender: $('#p-gender .seg-btn.active').dataset.v,
    };
    Store.saveLastPartner(partner);
    partnerSaju = Saju.computeSaju(partner);
    renderMatchResult();
    setTimeout(() => $('#match-result').scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  function renderMatchResult() {
    const r = Match.compat(saju, partnerSaju);
    const sig = partnerSig(partner);
    const unlocked = Store.isMatchUnlocked(sig);

    $('#match-result').innerHTML = `
      <div class="card">
        <div class="match-head">
          <div class="match-person">
            <div class="mp-emoji">${Art.nature(saju.dayMasterName)}</div>
            <div class="mp-name">${esc(guest(profile.name))}</div>
            <div class="mp-sub">${dm(saju)} · ${zodiac(saju)}</div>
          </div>
          <div class="match-heart">${Art.icon('match')}</div>
          <div class="match-person">
            <div class="mp-emoji">${Art.nature(partnerSaju.dayMasterName)}</div>
            <div class="mp-name">${esc(guest(partner.name))}</div>
            <div class="mp-sub">${dm(partnerSaju)} · ${zodiac(partnerSaju)}</div>
          </div>
        </div>
        <div class="score-hero" style="padding-top:4px;">
          <div class="score-num">${pts(r.total)}</div>
          <div class="headline">${I18n.quote(r.verdict)}</div>
        </div>
        ${r.categories.map(c => `
          <div class="cat-row">
            <div class="cat-name">${c.name}</div>
            <div class="cat-bar-wrap"><div class="cat-bar" style="width:${(c.score / c.max) * 100}%"></div></div>
            <div class="cat-score">${c.score}/${c.max}</div>
          </div>`).join('')}
        <div style="height:6px;"></div>
        <button class="btn-gold" id="btn-match-receipt">${tr('궁합 영수증 뽑아서 공유하기')}</button>
        <p class="muted" style="margin-top:8px;text-align:center;">${tr('상대에게 보내면 그 사람도 자기 궁합을 볼 수 있어요')}</p>
      </div>

      ${unlocked ? `
      <div class="card">
        <div class="card-title">${tr('항목별 자세히 보기')}</div>
        ${r.categories.map(c => `
          <div style="margin-bottom:16px;">
            <div style="font-weight:800;">${c.name} <span class="muted">${tr('{0}/{1}점', c.score, c.max)}</span></div>
            <div style="color:var(--gold);font-weight:700;margin:3px 0 5px;">${c.label}</div>
            <p class="fortune-text">${c.desc}</p>
          </div>`).join('')}
        <div class="divider"></div>
        <div class="card-title">${tr('두 분께 드리는 조언')}</div>
        <p class="fortune-text">${r.advice}</p>
        <div class="tarot-advice" style="margin-top:10px;">
          ${tr('일지 <b>{0}</b> · 일간 <b>{1}</b> · 띠 <b>{2}</b>', term(r.branchPair), term(r.stemPair), term(r.zodiacPair))}
        </div>
      </div>` : `
        <div class="card product">
          <div class="product-pic">${Art.goods('snack')}</div>
          <div class="product-info">
            <h3>${tr('항목별 궁합 풀이')}</h3>
            <ul><li>${tr('네 항목이 왜 이 점수인지')}</li><li>${tr('두 분께 드리는 조언')}</li><li>${tr('한 번 사면 이 상대는 계속')}</li></ul>
          </div>
          <button class="btn-gold" id="btn-unlock-match">${Art.coin()} ${tr('{0}냥으로 사기', Store.PRICES.match)}</button>
        </div>`}

      <div class="notice-box">${tr('궁합은 두 사람의 타고난 기질이 어떻게 만나는지를 보는 참고 자료예요. 점수가 낮다고 안 될 인연은 없고, 높다고 저절로 되는 인연도 없습니다.')}</div>
    `;

    $('#btn-match-receipt').addEventListener('click', () => openMatchReceipt(r, unlocked));

    if (!unlocked) {
      $('#btn-unlock-match').addEventListener('click', () => {
        if (Store.unlockMatch(sig)) {
          renderCoins(true);
          renderMatchResult();
        } else {
          needCoins(tr('궁합 상세 풀이는 {0}냥이 필요해요.', Store.PRICES.match));
        }
      });
    }
  }

  /* ==================== MBTI × 사주 ==================== */
  function renderMbti() {
    const wrap = $('#tab-mbti');
    wrap.innerHTML = `
      <div class="section-head">
        <h2>${tr('MBTI × 사주 궁합')}</h2>
        <p>${tr('서양의 성격 유형과 동양의 사주가 만나면?')}</p>
      </div>
      <div class="card">
        <div class="card-title">${tr('내 MBTI 선택')}</div>
        <div class="mbti-grid" id="mbti-grid">
          ${Mbti.TYPES.map(t => `<button class="mbti-btn ${profile.mbti === t ? 'active' : ''}" data-t="${t}">${t}</button>`).join('')}
        </div>
      </div>
      <div id="mbti-result"></div>
    `;

    $('#mbti-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('.mbti-btn');
      if (!btn) return;
      $$('#mbti-grid .mbti-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      profile.mbti = btn.dataset.t;
      Store.saveProfile(profile);
      renderMbtiResult(btn.dataset.t);
    });

    if (profile.mbti) renderMbtiResult(profile.mbti);
    else $('#mbti-result').innerHTML = `<div class="notice-box">${tr('MBTI를 선택하면 사주와 결합한 해석을 보여드려요.')}</div>`;
  }

  function renderMbtiResult(type) {
    const r = Mbti.combine(type, saju);
    $('#mbti-result').innerHTML = `
      <div class="card">
        <div class="score-ring">
          <div class="muted">${tr('{0} × {1} 일간 시너지', type, dm(saju))}</div>
          <div class="big">${pts(r.score)}</div>
        </div>
        <div class="info-line"><span class="ik">MBTI</span><span><b>${type}: ${r.typeInfo.nick}</b><br/><span class="muted">${r.typeInfo.desc}</span></span></div>
        <div class="info-line"><span class="ik">${tr('사주')}</span><span>${tr('<b>{0} 일간: {1}</b><br/>', dm(saju), r.dmInfo.title)}<span class="muted">${r.dmInfo.core}</span></span></div>
        <div class="divider"></div>
        <p class="fortune-text">${r.synergy}</p>
        <div class="rel-comment" style="margin-top:12px;">${r.domAxisLabel}</div>
        <div class="tarot-advice" style="margin-top:10px;">${tr('<b>성장 팁</b> {0}', r.tip)}</div>
      </div>`;
  }

  /* ==================== 상점 ==================== */
  function renderShop() {
    const today = todayKey();
    const left = Store.WORK_DAILY_LIMIT - Store.workCountToday(today);
    const items = [
      ['milk', tr('이번 주 운세'), tr('7일 동안의 흐름'), Store.PRICES.weekly, 'home', '#weekly-section'],
      ['calendar', tr('좋은 날 달력'), tr('할 일에 맞는 날 고르기'), Store.PRICES.goodDays, 'home', '#month-section'],
      ['bento', tr('심층분석'), tr('고민별 답과 앞날의 흐름'), Store.PRICES.deepReport, 'saju', '#deep-section'],
      ['can', tr('타로 한 장 더'), tr('하루 한 장은 무료'), Store.PRICES.tarotExtra, 'tarot', null],
      ['snack', tr('항목별 궁합 풀이'), tr('상대 한 명마다 한 번'), Store.PRICES.match, 'match', '#match-result'],
    ];

    $('#tab-shop').innerHTML = `
      <div class="section-head"><h2>${tr('계산대')}</h2><p>${tr('이 가게는 돈 대신 엽전만 받아요. 도장을 찍거나 진열을 도와주시면 드려요.')}</p></div>
      <div class="shop-layout">
        <div class="card till">
          <div class="till-screen"><span>${tr('내 엽전')}</span><b><span id="shop-balance-num">${Store.getCoins() || 0}</span>${tr('냥')}</b></div>
          <button class="btn-gold" id="btn-shop-attend" ${Store.canAttend(today) ? '' : 'disabled'}>${Store.canAttend(today) ? tr('출석 도장 찍고 {0}냥 받기', Store.REWARDS.attendance) : tr('오늘 도장은 찍었어요')}</button>
          <button class="btn-ghost" data-work ${left > 0 ? '' : 'disabled'}>${left > 0 ? tr('진열 알바하고 {0}냥 받기 ({1}번 남음)', Store.REWARDS.work, left) : tr('오늘 알바는 끝났어요')}</button>
        </div>
        <div class="shelf-unit">
          ${items.map(([g, name, desc, price, tab, sel]) => `
            <button class="shelf-item" data-go="${tab}" data-sel="${sel || ''}">
              ${Art.goods(g)}<b>${name}</b><span>${desc}</span><em>${tr('{0}냥', price)}</em>
            </button>`).join('')}
        </div>
      </div>`;

    $('#btn-shop-attend').addEventListener('click', stamp);
    $$('#tab-shop [data-go]').forEach(b => b.addEventListener('click', () => {
      switchTab(b.dataset.go);
      const target = b.dataset.sel && $(b.dataset.sel);
      if (target && target.innerHTML) target.scrollIntoView({ block: 'center' });
    }));
  }

  function needCoins(msg) {
    const today = todayKey();
    const actions = [];
    if (Store.canWork(today)) actions.push({ label: tr('진열 알바하기 ({0}냥)', Store.REWARDS.work), gold: true, fn: openWork });
    if (Store.canAttend(today)) actions.push({ label: tr('출석 도장 찍기 ({0}냥)', Store.REWARDS.attendance), gold: !actions.length, fn: stamp });
    actions.push({ label: tr('닫기'), fn: () => {} });
    confirmModal(tr('엽전이 모자라요'), tr('{0} 지금은 {1}냥 있어요.{2}', msg, Store.getCoins() || 0, actions.length === 1 ? ` ${tr('내일 도장을 찍고 다시 들러 주세요.')}` : ''), actions);
  }

  /* ==================== 진열 알바 ====================
   * 선반에서 넘어진 상품을 눌러 세우면 끝. 멀쩡한 상품은 눌러도 흔들리기만 합니다. */
  function openWork() {
    if (!Store.canWork(todayKey())) return toast(tr('오늘 알바는 끝났어요. 내일 또 도와주세요'));
    const N = 12, FALLEN = 5;
    const order = Array.from({ length: N }, (_, i) => i).sort(() => Math.random() - 0.5);
    const fallen = new Set(order.slice(0, FALLEN));
    $('#modal-content').innerHTML = `
      <div class="modal-title">${tr('넘어진 상품을 세워 주세요')}</div>
      <div class="work-shelf">${Array.from({ length: N }, (_, i) => {
        const g = Art.GOODS_NAMES[Math.floor(Math.random() * Art.GOODS_NAMES.length)];
        const down = fallen.has(i);
        return `<button class="${down ? 'down' : ''}" style="--r:${Math.random() < 0.5 ? -86 : 86}deg" aria-label="${down ? tr('넘어진 상품') : tr('상품')}">${Art.goods(g)}</button>`;
      }).join('')}</div>
      <p class="work-left">${tr('{0}개 남았어요', FALLEN)}</p>
      <button class="btn-ghost" id="btn-work-quit">${tr('그만하기')}</button>`;
    openModal();
    $('#btn-work-quit').addEventListener('click', closeModal);
    let left = FALLEN;
    $('#modal-content .work-shelf').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || !left) return;
      if (!b.classList.contains('down')) {
        b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
        return;
      }
      b.classList.remove('down');
      b.setAttribute('aria-label', tr('상품'));
      left--;
      $('#modal-content .work-left').textContent = left ? tr('{0}개 남았어요', left) : tr('깔끔해졌어요. 고맙습니다!');
      if (left) return;
      Store.recordWork(todayKey());
      renderCoins(true);
      renderShop();
      $('#btn-work-quit').textContent = tr('엽전 {0}냥 받기', Store.REWARDS.work);
      $('#btn-work-quit').className = 'btn-gold';
      $('#btn-work-quit').focus();
    });
  }

  /* ==================== 프로필 수정 ==================== */
  function openProfileEditor() {
    confirmModal(tr('내 정보를 고칠까요?'), `${tr('생년월일 등 정보를 다시 입력하면 사주가 새로 계산됩니다.<br/>')}<span class="muted">${tr('엽전은 그대로예요. 생일이 바뀌지 않으면 심층분석도 다시 사지 않아도 돼요.')}</span>`, [
      { label: tr('수정하기'), gold: true, fn: () => {
        // 기존 값 채워 넣기
        $('#in-name').value = guest(profile.name);
        // 음력으로 입력했던 분은 음력 값 그대로 되살립니다
        const lunar = profile.calendar === 'lunar' && profile.lunarInput;
        $$('#in-caltype .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.v === (lunar ? 'lunar' : 'solar')));
        $('#in-year').value = lunar ? profile.lunarInput.year : profile.year;
        $('#in-month').value = lunar ? profile.lunarInput.month : profile.month;
        $('#in-leap').checked = lunar ? !!profile.lunarInput.isLeap : false;
        updateCalendarUI();
        $('#in-day').value = lunar ? profile.lunarInput.day : profile.day;
        updateCalendarUI();
        $('#in-hour').value = profile.hour;
        $('#in-minute').value = profile.minute;
        $('#in-hour-unknown').checked = profile.hourUnknown;
        $('#in-hour').disabled = profile.hourUnknown;
        $('#in-minute').disabled = profile.hourUnknown;
        $('#in-solar-corr').checked = profile.solarCorrection !== false;
        $('#in-mbti').value = profile.mbti || '';
        $$('#in-gender .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.v === profile.gender));
        $('#main').classList.add('hidden');
        $('#bottom-nav').classList.add('hidden');
        $('#coin-badge').classList.add('hidden');
        $('#btn-settings').classList.add('hidden');
        $('#onboarding').classList.remove('hidden');
        window.scrollTo({ top: 0 });
      } },
      { label: tr('취소'), fn: () => {} },
    ]);
  }

  /* ==================== 용어 사전 ====================
   * term('일간') → 점선 밑줄이 그어진 칩. 누르면 뜻풀이 모달이 열립니다. */
  function term(word, label) {
    const g = SajuData.GLOSSARY[word];
    if (!g) return esc(label || n(word));
    return `<button class="term" data-term="${esc(word)}">${esc(label || n(word))}<span class="term-q">?</span></button>`;
  }

  function openGlossary(word) {
    const g = SajuData.GLOSSARY[word];
    if (!g) return;
    confirmModal(
      `${n(word)}${n(word) === g.read ? '' : ` <span class="term-read">${g.read}</span>`}`,
      `<div class="term-plain">${g.plain}</div><p style="margin-top:10px;">${g.full}</p>`,
      [{ label: tr('알겠어요'), gold: true, fn: () => {} }]
    );
  }

  // 본문 칩(.term)과 사전 목록 칩(.term-chip) 모두 문서 전체에 위임
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-term]');
    if (btn) openGlossary(btn.dataset.term);
    if (e.target.closest('[data-work]')) openWork();
  });

  /* ==================== 공용 UI ==================== */
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.add('hidden'), 2400);
  }

  function confirmModal(title, bodyHtml, actions) {
    const content = $('#modal-content');
    content.innerHTML = `
      <div class="modal-title">${title}</div>
      <div class="modal-body">${bodyHtml}</div>
      <div class="modal-actions">
        ${actions.map((a, i) => `<button class="${a.gold ? 'btn-gold' : 'btn-ghost'}" data-i="${i}">${a.label}</button>`).join('')}
      </div>`;
    openModal();
    content.querySelectorAll('[data-i]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeModal();
        actions[+btn.dataset.i].fn();
      });
    });
  }

  let modalOpener = null;
  function openModal() {
    const modal = $('#modal');
    if (modal.classList.contains('hidden')) modalOpener = document.activeElement;
    modal.classList.remove('hidden');
    modal.onclick = (e) => { if (e.target === modal) closeModal(); };
    $('#modal-content').scrollTop = 0;
    $('#modal-content').focus();
  }
  function closeModal() {
    $('#modal').classList.add('hidden');
    if (modalOpener && modalOpener.isConnected) modalOpener.focus();
    modalOpener = null;
  }
  document.addEventListener('keydown', (e) => {
    const modal = $('#modal');
    if (modal.classList.contains('hidden')) return;
    if (e.key === 'Escape') closeModal();
    if (e.key !== 'Tab') return;
    // 창 밖으로 초점이 나가지 않게
    const list = Array.from(modal.querySelectorAll('button:not([disabled])'));
    const first = list[0], last = list[list.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === $('#modal-content'))) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  });

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ==================== 시작 ==================== */
  document.addEventListener('DOMContentLoaded', init);
})();
