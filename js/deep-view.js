/* ============================================================
 * deep-view.js — 심층분석 화면
 * 오방색 도시락(기운의 비율) → 저울(강약) → 고민별 답 → 시간의 흐름
 * ============================================================ */
(function (global) {
  'use strict';

  const D = global.Deep, X = global.DeepText, S = global.Saju, Art = global.Art;
  const { tr, n: nm, gz, elem, dm, month, date, josa, lang, sp } = global.I18n;
  const PLAIN = { 목: tr('나무'), 화: tr('불'), 토: tr('흙'), 금: tr('쇠'), 수: tr('물') };
  const FOOD = { 목: tr('시금치'), 화: tr('방울토마토'), 토: tr('달걀말이'), 금: tr('흰밥'), 수: tr('검은콩') };
  const LINK_NAME = { 삼합: '반합' };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const md = (d) => date(0, d.getMonth() + 1, d.getDate());

  /* ---------- 오방색 반찬 무늬 ---------- */
  const TILE = {
    목: [46, 42, '#2c7a4b', '<g id="x"><path d="M10 26c2-6 4-8 6-10l4 1c0 4-2 7-6 11z" fill="#a9d98c"/><circle cx="12" cy="11" r="7" fill="#4bb071"/><circle cx="21" cy="9" r="7.500" fill="#64c587"/><circle cx="24" cy="17" r="6" fill="#4bb071"/><circle cx="16" cy="16" r="6.500" fill="#57bb7b"/><circle cx="19" cy="7" r="2" fill="#a5e3b4"/></g><use href="#x" x="23" y="21"/><use href="#x" x="-23" y="21"/><use href="#x" x="23" y="-21"/><use href="#x" x="-23" y="-21"/>'],
    화: [44, 40, '#a32616', '<g id="x"><circle cx="12" cy="12" r="10" fill="#ef4b35"/><path d="M12 10l-5-3 4.500.500L12 3l1 4.500 4.500-.500-4 3z" fill="#4bb071"/><path d="M5.500 14a7 7 0 0 0 4 5" fill="none" stroke="#ffc1b0" stroke-width="2" stroke-linecap="round"/></g><use href="#x" x="22" y="20"/><use href="#x" x="-22" y="20"/><use href="#x" x="22" y="-20"/><use href="#x" x="-22" y="-20"/>'],
    토: [48, 38, '#c9860f', '<g id="x"><rect x="2" y="3" width="21" height="15" rx="6" fill="#ffd860"/><path d="M7 11c0-5 11-5 11 0 0 4-8 4-8 .500 0-2 4-2 4 0" fill="none" stroke="#e39d14" stroke-width="2" stroke-linecap="round"/></g><use href="#x" x="24" y="19"/><use href="#x" x="-24" y="19"/>'],
    금: [30, 26, '#e6e1d4', '<g fill="#fff" stroke="#d3ccba" stroke-width=".8"><ellipse cx="7" cy="6" rx="5.500" ry="2.800" transform="rotate(20 7 6)"/><ellipse cx="20" cy="5" rx="5.500" ry="2.800" transform="rotate(-35 20 5)"/><ellipse cx="13" cy="13" rx="5.500" ry="2.800" transform="rotate(70 13 13)"/><ellipse cx="25" cy="15" rx="5.500" ry="2.800" transform="rotate(15 25 15)"/><ellipse cx="4" cy="19" rx="5.500" ry="2.800" transform="rotate(-20 4 19)"/><ellipse cx="17" cy="22" rx="5.500" ry="2.800" transform="rotate(-10 17 22)"/></g><ellipse cx="23" cy="9" rx="1.800" ry="1.100" fill="#2b2740" transform="rotate(40 23 9)"/>'],
    수: [38, 34, '#0f0e1d', '<g id="x"><ellipse cx="10" cy="9" rx="8.500" ry="7" fill="#37334f"/><path d="M5 7c1-2.500 3-3.500 5-3.500" fill="none" stroke="#a7a1c9" stroke-width="2" stroke-linecap="round"/></g><use href="#x" x="19" y="17"/><use href="#x" x="-19" y="17"/>'],
  };
  function food(e) {
    const [w, h, bg, body] = TILE[e], id = S.ELEMENTS.indexOf(e);
    return `<svg class="food" aria-hidden="true"><defs><pattern id="food-${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${body.replace(/"x"/g, `"bit-${id}"`).replace(/#x"/g, `#bit-${id}"`)}</pattern></defs><rect width="100%" height="100%" fill="${bg}"/><rect width="100%" height="100%" fill="url(#food-${id})"/></svg>`;
  }

  /* 넓이가 비율인 칸 나누기 (100 x 72 상자) */
  function boxes(list, x, y, w, h) {
    if (list.length === 1) return [Object.assign({}, list[0], { x, y, w, h })];
    const sum = list.reduce((a, b) => a + b.v, 0);
    let cut = 1, acc = list[0].v;
    while (cut < list.length - 1 && acc + list[cut].v <= sum * 0.56) acc += list[cut++].v;
    const r = acc / sum;
    return w >= h
      ? boxes(list.slice(0, cut), x, y, w * r, h).concat(boxes(list.slice(cut), x + w * r, y, w * (1 - r), h))
      : boxes(list.slice(0, cut), x, y, w, h * r).concat(boxes(list.slice(cut), x, y + h * r, w, h * (1 - r)));
  }

  function bento(a, fresh, name) {
    const list = S.ELEMENTS.filter(e => a.elems[e] >= 1).map(e => ({ e, v: Math.max(a.elems[e], 7) })).sort((p, q) => q.v - p.v);
    return `<div class="bento ${fresh ? 'fresh' : ''}"><div class="bento-in">
      ${boxes(list, 0, 0, 100, 72).map(b => `<button class="cell" data-e="${b.e}" aria-pressed="false" style="left:${b.x}%;top:${b.y / 0.72}%;width:${b.w}%;height:${b.h / 0.72}%"><i>${food(b.e)}<span><b>${nm(b.e)}</b> ${a.elems[b.e]}%</span></i></button>`).join('')}
    </div>${fresh ? `<div class="lid" aria-hidden="true"><b>${name}</b><span>${tr('심층분석 도시락')}</span></div>` : ''}</div>`;
  }

  function bentoNote(a, e, saju) {
    const g = D.GROUPS.find(x => a.groupElem[x] === e), w = D.where(saju, g);
    const t = X.GROUP[g], v = a.elems[e];
    const body = g === a.top ? t.top : (v < 10 || g === a.low) ? t.low : tr('{0} 알맞게 들어 있어요. 넘치지도 모자라지도 않아, 필요할 때 꺼내 쓸 수 있어요.', josa(t.what, '이', '가'));
    return `<h4>${tr('{0} {1}, {2}의 기운', josa(FOOD[e], '은', '는'), PLAIN[e], elem(e))}</h4><p>${tr('나에게는 <b>{0}</b>({1}), 곧 {2}. {3}', t.plain, nm(g), josa(t.what, '이에요', '예요'), body)}</p>
      ${why(w.length ? w.join(', ') : tr('겉으로 드러난 글자는 없고, 땅 글자 속에 조금 숨어 있어요'))}`;
  }
  const why = (t) => `<p class="why">${tr('<b>근거</b> {0}', t)}</p>`;

  /* ---------- 저울 ---------- */
  function scale(a) {
    const st = a.strength, tilt = Math.max(-15, Math.min(15, (46 - st.support) / 30 * 13));
    const pan = (cx, groups) => {
      const it = groups.filter(g => a.groups[g] > 0).map(g => ({ e: a.groupElem[g], r: 10 + Math.sqrt(a.groups[g]) * 2.7 }));
      const total = it.reduce((s, i) => s + i.r, 0);
      let x = cx - total / 2;
      return it.map(i => { const s = Art.element(i.e).replace('class="art"', `x="${x.toFixed(1)}" y="${(133 - i.r).toFixed(1)}" width="${i.r.toFixed(1)}" height="${i.r.toFixed(1)}"`); x += i.r; return s; }).join('');
    };
    const side = (cx, groups, cls) => `<g class="pan" style="transform-origin:${cx}px 46px"><path d="M${cx} 46L${cx - 42} 134M${cx} 46L${cx + 42} 134" stroke="#8f86bd" stroke-width="1.500"/>${pan(cx, groups)}<path d="M${cx - 48} 133h96c-4 14-20 18-48 18s-44-4-48-18z" fill="${cls}"/></g>`;
    return `<svg class="scale" viewBox="0 0 320 196" style="--tilt:${tilt.toFixed(1)}deg" role="img" aria-label="${tr('나를 돕는 기운 {0}, 내가 쓰는 기운 {1}', st.support, st.spend)}">
      <path d="M160 40v136" stroke="#37305a" stroke-width="7" stroke-linecap="round"/><path d="M118 188c4-14 20-18 42-18s38 4 42 18z" fill="#37305a"/>
      <g class="beam"><path d="M72 46h176" stroke="#5b3fc4" stroke-width="7" stroke-linecap="round"/>${side(72, ['비겁', '인성'], '#5b3fc4')}${side(248, ['식상', '재성', '관성'], '#ffc93c')}</g>
      <circle cx="160" cy="46" r="10" fill="#ffc93c" stroke="#37305a" stroke-width="4"/></svg>
      <div class="scale-num"><span>${tr('<b>{0}</b>나를 돕는 기운', st.support)}</span><span>${tr('<b>{0}</b>내가 쓰는 기운', st.spend)}</span></div>`;
  }

  /* ---------- 고민별 답 ---------- */
  function answer(a, topic, saju) {
    const side = a.strength.side, best = a.best[topic];
    let title, body, basis, avoid = '';
    if (topic === 'work') {
      const f = X.FRAME[a.frame.god];
      [title, body] = X.WORK_SIDE[side];
      body = `${f.work}</p><p>${body}`;
      basis = tr('태어난 달 {0}에서 나온 {1}, {2}', gz(S.BRANCH_HANJA[saju.month.branch], S.BRANCHES[saju.month.branch]), nm(a.frame.name), nm(a.strength.name));
    } else if (topic === 'money') {
      [title, body, avoid] = X.MONEY[a.money];
      const w = D.where(saju, '재성');
      basis = tr('재성 {0}%, 식상 {1}%, {2}{3}', a.groups.재성, a.groups.식상, nm(a.strength.name), w.length ? tr('. 재성이 있는 자리는 {0}', w.join(', ')) : '');
    } else if (topic === 'love') {
      [title, body] = X.LOVE[a.seatGod];
      const l = a.links.find(k => k.kind === 'branch' && (k.a === 'day' || k.b === 'day'));
      if (l) body += `</p><p>${X.LOVE_SEAT[l.tone]}`;
      const star = { M: '재성', F: '관성' }[saju.gender];
      if (star) body += `</p><p>${X.STAR[saju.gender][a.groups[star] < 6 ? 'none' : a.groups[star] >= 28 ? 'many' : 'some']}`;
      basis = tr('배우자 자리(일지) {0}의 {1}{2}', gz(S.BRANCH_HANJA[saju.day.branch], S.BRANCHES[saju.day.branch]), nm(a.seatGod), l ? tr(', {0}와 {1}의 {2}', nm(D.POS_NAME[l.a] + '지'), nm(D.POS_NAME[l.b] + '지'), nm(LINK_NAME[l.name] || l.name)) : '');
    } else if (topic === 'people') {
      [title, body] = X.PEOPLE[a.top];
      const noble = saju.sinsal.includes('천을귀인');
      if (noble) body += `</p><p>${X.NOBLE}`;
      basis = tr('가장 큰 기운이 {0} {1}%{2}', nm(a.top), a.groups[a.top], noble ? tr(', 천을귀인') : '');
    } else {
      [title, body] = X.MIND[side];
      basis = tr('{0}, 필요한 기운은 {1}', nm(a.strength.name), lang === 'ko' ? `${PLAIN[a.need.main]}(${a.need.main})` : PLAIN[a.need.main]);
    }
    const mm = (m) => month(m.m);
    return `<h3>${title}</h3><p>${body}</p>
      <dl><dt>${tr('{0}년', a.focus.year)}</dt><dd>${X.NOW[topic][a.focus.group]}</dd>
      <dt>${tr('좋은 달')}</dt><dd>${best.good.map(mm).join(', ')}</dd><dt>${tr('쉬어 갈 달')}</dt><dd>${mm(best.hard)}</dd>
      ${avoid ? `<dt>${tr('조심할 것')}</dt><dd>${avoid}</dd>` : ''}</dl>${why(basis)}`;
  }

  /* ---------- 시간 ---------- */
  const turns = (p) => [
    D.TONE[p.toDay] === 'join' && X.TURN.dayJoin, p.toDay === '충' && X.TURN.dayClash, p.toMonth === '충' && X.TURN.monthClash,
  ].filter(Boolean).join(sp);
  // '해亥'. 다른 언어에는 한자만 보인다
  const han = (c) => lang === 'ko' ? c : c.slice(-1);
  const ganji = (p) => gz(p.hanja, p.name);
  const windTag = (l) => `<span class="wind w${l}">${X.LEVEL[l].name}</span>`;

  function decadeNote(p) {
    const t = turns(p);
    return `<h4>${tr('{0}~{1}세 {2}', p.from, p.to, windTag(p.level))}</h4><p>${X.DECADE[p.group][p.phase]}${sp}${p.level <= 1 ? tr('다만') + sp : ''}${X.LEVEL[p.level].year}${t ? sp + t : ''}</p>${why(tr('{0} 대운, {1}', ganji(p), nm(p.god)))}`;
  }
  const advice = (l, good, hard) => l >= 3 ? good : l <= 1 ? hard : tr('{0} 대신 {1}', good, hard);
  function yearNote(p) {
    const [t, good, hard] = X.TIME[p.god], tn = turns(p);
    return `<h4>${tr('{0}년은 {1} 해 {2}', p.year, t, windTag(p.level))}</h4><p>${advice(p.level, good, hard)}${sp}${X.LEVEL[p.level].year}${tn ? sp + tn : ''}</p>${why(tr('{0}년, {1}. 입춘(2월 4일 무렵)부터 다음 입춘 전까지예요', ganji(p), nm(p.god)))}`;
  }
  function monthNote(p) {
    const [t, good, hard] = X.TIME[p.god], tn = turns(p);
    return `<h4>${tr('{0}은 {1} 달 {2}', month(p.m), t, windTag(p.level))}</h4><p>${advice(p.level, good, hard)}${tn ? sp + tn : ''}${p.noble ? sp + tr('도와주는 사람을 만나기 쉬운 달이기도 해요.') : ''}</p>${why(tr('{0}월, {1}. {2}부터 {3}까지예요', ganji(p), nm(p.god), md(p.from), md(p.to)))}`;
  }

  function hill(list) {
    const pt = list.map((d, i) => [i * 40 + 20, 74 - d.value * 27]);
    let line = `M0 ${pt[0][1].toFixed(1)}L${pt[0][0]} ${pt[0][1].toFixed(1)}`;
    for (let i = 1; i < pt.length; i++) {
      const mx = (pt[i - 1][0] + pt[i][0]) / 2;
      line += `C${mx} ${pt[i - 1][1].toFixed(1)} ${mx} ${pt[i][1].toFixed(1)} ${pt[i][0]} ${pt[i][1].toFixed(1)}`;
    }
    line += `L320 ${pt[pt.length - 1][1].toFixed(1)}`;
    return `<div class="hill" data-pick="decade"><svg viewBox="0 0 320 150" preserveAspectRatio="none" aria-hidden="true"><path d="${line}V150H0z" fill="#ece7fb"/><path d="${line}" fill="none" stroke="#5b3fc4" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>
      ${list.map((d, i) => `<button data-i="${i}" aria-pressed="false" aria-label="${tr('{0}세부터 {1}세, {2}', d.from, d.to, X.LEVEL[d.level].name)}"><i style="top:calc((100% - 34px) * ${(pt[i][1] / 150).toFixed(3)})"></i>${d.now ? `<em>${tr('지금')}</em>` : ''}<span>${d.from}</span></button>`).join('')}</div>`;
  }
  const bar = (l) => `<i class="bar b${l}" aria-hidden="true"><i></i></i>`;

  function linkList(a) {
    // 같은 두 자리의 같은 성격은 한 줄로 묶는다
    const map = new Map();
    a.links.forEach(l => {
      const k = l.pair + l.tone;
      if (!map.has(k)) map.set(k, Object.assign({}, l, { names: [] }));
      map.get(k).names.push([LINK_NAME[l.name] || l.name, l.chars, l.kind === 'stem' ? '간' : '지']);
    });
    return Array.from(map.values()).slice(0, 4);
  }

  /* ---------- 화면 전체 ---------- */
  function render(root, opt) {
    const { saju, name, fresh, term, onBack, onGender } = opt;
    const a = D.analyze(saju, new Date(), opt.age);
    const st = a.strength, n = a.need, season = X.SEASON[saju.dayMasterName][n.season];
    const ll = linkList(a);
    const nowD = a.decades ? Math.max(0, a.decades.findIndex(d => d.now)) : 0;
    const focusI = a.years.indexOf(a.focus);

    root.innerHTML = `
      <div class="deep">
      <button class="deep-back" type="button"><svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>${tr('내 사주로')}</button>
      <header class="deep-head">
        <h2>${X.HEAD[st.side][a.top]}</h2>
        <p>${season}</p>
      </header>
      <nav class="deep-nav" aria-label="${tr('심층분석 차례')}"><a href="#dp-make">${tr('짜임')}</a><a href="#dp-ask">${tr('고민별 답')}</a><a href="#dp-life">${tr('인생 흐름')}</a><a href="#dp-soon">${tr('가까운 앞날')}</a></nav>

      <div id="dp-make" class="dp-part">
      <section class="dp-first">
        <h3 class="dp-h">${tr('나를 이루는 다섯 가지')}</h3>
        <p class="dp-lead">${tr('나 자신인 {0} 빼고, 나를 둘러싼 글자들의 무게를 달아 담았어요. 칸이 넓을수록 큰 기운이에요. 눌러 보세요.', josa(dm(saju), '을', '를'))}</p>
        ${bento(a, fresh, name)}
        <div class="dp-note" id="note-bento" aria-live="polite"></div>
        ${S.ELEMENTS.filter(e => a.elems[e] < 1).map(e => { const g = D.GROUPS.find(x => a.groupElem[x] === e); return `<p class="dp-empty">${tr('<b>{0}</b> 나에게는 {1}의 자리예요. {2}', g === '비겁' ? tr('{0} 나 하나뿐이에요.', josa(PLAIN[e], '은', '는')) : tr('{0} 들어 있지 않아요.', josa(PLAIN[e], '은', '는')), X.GROUP[g].plain, X.GROUP[g].low)}</p>`; }).join('')}
      </section>

      <section class="card">
        <h3 class="dp-h">${tr('힘의 저울은 {0}', term(st.level >= 3 ? '신강' : st.level <= 1 ? '신약' : '중화', nm(st.name)))}</h3>
        ${scale(a)}
        <p>${X.STRENGTH[st.level]}</p>
        <ul class="checks">
          <li class="${st.season ? 'y' : 'n'}">${st.season ? tr('태어난 달이 나를 도와요') : tr('태어난 달이 나를 돕지 않아요')}</li>
          <li class="${st.seat ? 'y' : 'n'}">${st.seat ? tr('앉은 자리(일지)가 나를 도와요') : tr('앉은 자리(일지)가 나를 돕지 않아요')}</li>
          <li class="${st.friends * 2 >= st.friendsOf ? 'y' : 'n'}">${st.friends ? tr('나머지 {0}글자 가운데 {1}글자가 내 편이에요', st.friendsOf, st.friends) : tr('나머지 {0}글자 가운데 내 편은 없어요', st.friendsOf)}</li>
        </ul>
        <p class="why">${tr('다섯 묶음 가운데 둘이 돕는 쪽, 셋이 쓰는 쪽이라 돕는 기운이 40대 중반이면 균형으로 봐요.')}</p>
      </section>

      <section class="card">
        <h3 class="dp-h">${tr('나에게 필요한 건 {0}의 기운', PLAIN[n.main])}</h3>
        <div class="need"><div>${Art.element(n.main)}<b>${PLAIN[n.main]}</b><span>${tr('가장 반가워요')}</span></div><div>${Art.element(n.sub)}<b>${PLAIN[n.sub]}</b><span>${tr('그다음')}</span></div><div class="heavy">${Art.element(n.heavy)}<b>${PLAIN[n.heavy]}</b><span>${tr('많으면 버거워요')}</span></div></div>
        <p>${X.NEED_WHY[n.why]}${n.urgent ? sp + X.CLIMATE[n.climate] : ''}</p>
        <h4>${tr('생활에서 채우는 법')}</h4>
        <ul class="dots">${X.NEED_DO[n.main].map(t => `<li>${t}</li>`).join('')}</ul>
        ${n.extreme ? `<p class="why">${tr('기운이 한쪽으로 아주 크게 모인 사주예요. 이런 사주는 큰 흐름을 따르는 쪽(종격)이 낫다고 보고 필요한 기운을 반대로 읽는 풀이도 있어요.')}</p>` : ''}
        <p class="why">${tr('{0}이라고 부르는 풀이예요. 유파에 따라 다르게 고르기도 해요.', term('용신', lang === 'ko' ? tr('용신(用神)') : nm('용신')))}</p>
      </section>

      ${ll.length ? `<section class="card">
        <h3 class="dp-h">${tr('여덟 글자끼리의 사이')}</h3>
        <ul class="ties">${ll.map(l => { const p = X.PAIR[l.pair]; return `<li class="${l.tone}"><div class="tie">${l.names.map(([link, c, k]) => `<span><small>${nm(D.POS_NAME[l.a] + k)}</small><b>${han(c[0])}</b><i></i>${term(link)}<i></i><b>${han(c[1])}</b><small>${nm(D.POS_NAME[l.b] + k)}</small></span>`).join('')}</div><p><b>${p[0]}</b> ${p[1][l.tone]}</p></li>`; }).join('')}</ul>
      </section>` : ''}

      </div>

      <section id="dp-ask" class="ask">
        <h3 class="dp-h">${tr('지금 뭐가 제일 궁금하세요?')}</h3>
        <div class="ask-tabs" role="group" aria-label="${tr('고민 고르기')}">${X.TOPICS.map(([k, t]) => `<button data-t="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
        <div class="ask-paper" id="note-ask" aria-live="polite"></div>
      </section>

      <section id="dp-life" class="card">
        <h3 class="dp-h">${tr('10년씩 보는 인생 흐름')}</h3>
        ${a.decades ? `<p class="dp-lead">${tr('높을수록 나에게 필요한 기운이 많이 들어오는 때예요. 아래 숫자는 시작하는 나이예요.')}</p>${hill(a.decades)}<div class="dp-note" id="note-decade" aria-live="polite"></div>`
          : `<p>${tr('10년 흐름(대운)은 태어난 해와 성별로 방향이 정해져요. 성별을 고르면 볼 수 있어요.')}</p><button class="btn-ghost" id="dp-gender">${tr('성별 고르기')}</button>`}
      </section>

      <section id="dp-soon" class="card">
        <h3 class="dp-h">${tr('앞으로 5년')}</h3>
        <div class="times years" data-pick="year">${a.years.map((p, i) => `<button data-i="${i}" aria-pressed="false"><b>${p.year}</b>${bar(p.level)}<span>${lang === 'ko' ? p.name : p.hanja}</span></button>`).join('')}</div>
        <div class="dp-note" id="note-year" aria-live="polite"></div>
        <h3 class="dp-h dp-h2">${tr('앞으로 열두 달')}</h3>
        <div class="times" data-pick="month">${a.months.map((p, i) => `<button data-i="${i}" aria-pressed="false">${bar(p.level)}<b>${month(p.m)}</b><span>${X.LEVEL[p.level].name}</span></button>`).join('')}</div>
        <div class="dp-note" id="note-month" aria-live="polite"></div>
      </section>

      <section class="deep-foot">
        <p>${tr('{0}같은 사주라도 유파와 풀이하는 사람에 따라 답이 달라요. 재미로 보고, 마음에 와닿는 한 줄만 가져가세요.', saju.hour ? '' : tr('태어난 시간을 몰라 여섯 글자로만 풀었어요. 시간을 알면 비율과 저울이 달라질 수 있어요.') + sp)}</p>
        <button class="btn-ghost deep-back2" type="button">${tr('내 사주로 돌아가기')}</button>
      </section>
      </div>`;

    const $ = (q) => root.querySelector(q), $$ = (q) => Array.from(root.querySelectorAll(q));
    const pick = (btns, btn, note, html) => {
      btns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      note.innerHTML = html;
    };
    const wire = (btns, note, make, first) => {
      btns.forEach(b => b.addEventListener('click', () => {
        pick(btns, b, note, make(b));
        // 풀이가 화면 아래에 있으면 보이는 데까지만 내려간다
        if (note.id !== 'note-ask') note.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' });
      }));
      pick(btns, first, note, make(first));
    };

    const cells = $$('.cell');
    wire(cells, $('#note-bento'), b => bentoNote(a, b.dataset.e, saju), cells[0]);
    const ask = $$('.ask-tabs button');
    wire(ask, $('#note-ask'), b => answer(a, b.dataset.t, saju), ask[0]);
    if (a.decades) { const b = $$('.hill button'); wire(b, $('#note-decade'), x => decadeNote(a.decades[+x.dataset.i]), b[nowD]); }
    const yb = $$('[data-pick="year"] button'); wire(yb, $('#note-year'), x => yearNote(a.years[+x.dataset.i]), yb[focusI]);
    const mb = $$('[data-pick="month"] button'); wire(mb, $('#note-month'), x => monthNote(a.months[+x.dataset.i]), mb[0]);

    $$('.deep-back, .deep-back2').forEach(b => b.addEventListener('click', onBack));
    if ($('#dp-gender')) $('#dp-gender').addEventListener('click', onGender);

    const links = $$('.deep-nav a');
    links.forEach(l => l.addEventListener('click', (e) => {
      e.preventDefault();
      $(l.getAttribute('href')).scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });
    }));

    // 저울은 눈에 들어올 때 기울고, 차례는 지금 보는 곳을 가리킨다
    if ('IntersectionObserver' in global) {
      const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('on'); io.disconnect(); } }), { threshold: 0.5 });
      io.observe($('.scale'));
      if (root._spy) root._spy.disconnect();
      const seen = new Set();
      root._spy = new IntersectionObserver(es => {
        es.forEach(x => seen[x.isIntersecting ? 'add' : 'delete'](x.target.id));
        const cur = links.map(l => l.getAttribute('href').slice(1)).filter(id => seen.has(id)).pop();
        if (cur) links.forEach(l => l.getAttribute('href') === '#' + cur ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'));
      }, { rootMargin: '-35% 0px -60% 0px' });
      links.forEach(l => root._spy.observe($(l.getAttribute('href'))));
    } else $('.scale').classList.add('on');
  }

  function teaser(saju, date, age) {
    const a = D.analyze(saju, date, age);
    return { head: X.HEAD[a.strength.side][a.top], season: X.SEASON[saju.dayMasterName][a.need.season] };
  }

  global.DeepView = { render, teaser, answer, bentoNote, decadeNote, yearNote, monthNote, linkList };
})(typeof window !== 'undefined' ? window : globalThis);
