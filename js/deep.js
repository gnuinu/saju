/* ============================================================
 * deep.js — 사주 심층분석 계산
 *
 * 여덟 글자를 하나씩 뜻풀이하는 대신, 글자들이 이루는 짜임을 읽습니다.
 *   1) 기운의 비율  — 지지 속 지장간까지 무게를 나눠 셈
 *   2) 강약        — 나를 돕는 기운과 내가 쓰는 기운의 저울
 *   3) 격국        — 태어난 달이 정해 주는 일하는 방식
 *   4) 필요한 기운  — 억부(강약)와 조후(계절)를 함께 봄
 *   5) 글자 사이    — 원국 안의 합, 충, 형, 원진, 해
 *   6) 시간        — 대운, 앞으로 5년, 앞으로 열두 달
 * 무작위 값은 쓰지 않습니다. 같은 사주와 같은 날이면 결과가 늘 같습니다.
 * ============================================================ */
(function (global) {
  'use strict';

  const S = () => global.Saju;
  const I = () => global.I18n;
  const M = () => global.Match;

  /* 지장간과 날수(월률분야). 마지막이 본기 */
  const HIDDEN = [
    [[8, 10], [9, 20]],          // 자: 임 계
    [[9, 9], [7, 3], [5, 18]],   // 축: 계 신 기
    [[4, 7], [2, 7], [0, 16]],   // 인: 무 병 갑
    [[0, 10], [1, 20]],          // 묘: 갑 을
    [[1, 9], [9, 3], [4, 18]],   // 진: 을 계 무
    [[4, 7], [6, 7], [2, 16]],   // 사: 무 경 병
    [[2, 10], [5, 9], [3, 11]],  // 오: 병 기 정
    [[3, 9], [1, 3], [5, 18]],   // 미: 정 을 기
    [[4, 7], [8, 7], [6, 16]],   // 신: 무 임 경
    [[6, 10], [7, 20]],          // 유: 경 신
    [[7, 9], [3, 3], [4, 18]],   // 술: 신 정 무
    [[4, 7], [0, 7], [8, 16]],   // 해: 무 갑 임
  ];
  const mainStem = (b) => HIDDEN[b][HIDDEN[b].length - 1][0];

  /* 자리마다 싣는 무게. 태어난 달의 땅 글자(월지)가 가장 무겁다 */
  const WEIGHT = { year: [8, 10], month: [12, 30], day: [0, 16], hour: [12, 12] };
  const POS = ['year', 'month', 'day', 'hour'];
  const POS_NAME = { year: '년', month: '월', day: '일', hour: '시' };

  const GROUPS = ['비겁', '식상', '재성', '관성', '인성'];
  const GROUP_OF = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성' };

  const genPrev = (e) => S().ELEMENTS.find(x => S().GEN_NEXT[x] === e);
  const ctrlBy = (e) => S().ELEMENTS.find(x => S().CTRL[x] === e);
  /* 나(일간)의 오행에서 볼 때 각 묶음이 어떤 오행인가 */
  function groupElems(me) {
    return { 비겁: me, 식상: S().GEN_NEXT[me], 재성: S().CTRL[me], 관성: ctrlBy(me), 인성: genPrev(me) };
  }

  /* ---------- 1) 기운의 비율 ---------- */
  function weigh(saju) {
    const elems = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    let sum = 0;
    POS.forEach(k => {
      const p = saju[k];
      if (!p) return;
      const [ws, wb] = WEIGHT[k];
      elems[p.stemElem] += ws;
      HIDDEN[p.branch].forEach(([st, days]) => { elems[S().STEM_ELEM[st]] += wb * days / 30; });
      sum += ws + wb;
    });
    // 합이 꼭 100이 되게 반올림 (큰 나머지부터 1씩)
    const raw = S().ELEMENTS.map(e => [e, elems[e] / sum * 100]);
    const out = {};
    raw.forEach(([e, v]) => { out[e] = Math.floor(v); });
    let left = 100 - Object.values(out).reduce((a, b) => a + b, 0);
    raw.slice().sort((a, b) => (b[1] % 1) - (a[1] % 1)).forEach(([e]) => { if (left > 0) { out[e]++; left--; } });
    return out;
  }

  /* ---------- 2) 강약 ---------- */
  function strength(saju, groups) {
    const support = groups.비겁 + groups.인성;
    const helps = (stem) => ['비겁', '인성'].includes(GROUP_OF[S().tenGod(saju.dayMaster, stem)]);
    const rest = [saju.year.stem, saju.month.stem, mainStem(saju.year.branch)];
    if (saju.hour) rest.push(saju.hour.stem, mainStem(saju.hour.branch));
    const friends = rest.filter(helps).length;
    const level = support >= 72 ? 4 : support >= 54 ? 3 : support >= 38 ? 2 : support >= 18 ? 1 : 0;
    return {
      support, spend: 100 - support, level,
      side: level >= 3 ? 'strong' : level <= 1 ? 'weak' : 'even',
      name: ['많이 신약', '신약', '중화', '신강', '많이 신강'][level],
      season: helps(mainStem(saju.month.branch)),   // 득령
      seat: helps(mainStem(saju.day.branch)),       // 득지
      friends, friendsOf: rest.length,              // 득세
    };
  }

  /* ---------- 3) 격국 ---------- */
  function frame(saju) {
    const b = saju.month.branch, me = saju.dayMaster;
    const stage = S().lifeStage(me, b);
    if (stage === '건록') return { name: '건록격', god: '건록', from: mainStem(b), shown: false };
    if (stage === '제왕' && me % 2 === 0) return { name: '양인격', god: '양인', from: mainStem(b), shown: false };
    // 월지에 든 글자 가운데 하늘로 드러난 것을 먼저 쓴다 (본기부터)
    const visible = [saju.year.stem, saju.month.stem].concat(saju.hour ? [saju.hour.stem] : []);
    const inside = HIDDEN[b].map(x => x[0]).reverse();
    const notMe = inside.filter(st => GROUP_OF[S().tenGod(me, st)] !== '비겁');
    const shown = notMe.find(st => visible.includes(st));
    const st = shown !== undefined ? shown
      : (GROUP_OF[S().tenGod(me, inside[0])] === '비겁' ? inside[0] : notMe[0]);
    const god = S().tenGod(me, st);
    return { name: god + '격', god, from: st, shown: shown !== undefined };
  }

  /* ---------- 4) 필요한 기운 ---------- */
  const SEASONS = ['겨울', '겨울', '봄', '봄', '봄', '여름', '여름', '여름', '가을', '가을', '가을', '겨울'];

  function need(saju, elems, groups, str) {
    const ge = groupElems(saju.dayMasterElem);
    let pick, why;
    if (str.support >= 46) {
      if (groups.인성 >= groups.비겁) { pick = '재성'; why = 'strong-in'; }
      else if (groups.관성 >= 10) { pick = '관성'; why = 'strong-me'; }
      else { pick = '식상'; why = 'strong-out'; }
    } else {
      const heavy = ['식상', '재성', '관성'].sort((a, b) => groups[b] - groups[a])[0];
      pick = heavy === '재성' ? '비겁' : '인성';
      why = { 재성: 'weak-money', 관성: 'weak-duty', 식상: 'weak-out' }[heavy];
    }
    const balance = ge[pick];

    const season = SEASONS[saju.month.branch];
    let climate = null;
    if (season === '겨울') climate = '화';
    if (season === '여름') climate = '수';
    // 힘이 약한데 그 기운이 나를 누르는 쪽(관성)이면 온도보다 버틸 힘이 먼저다
    const crush = climate === ge.관성 && str.side === 'weak';
    const urgent = !!climate && elems[climate] < 8 && !crush;

    const main = urgent ? climate : balance;
    const sub = urgent && climate !== balance ? balance : genPrev(main);

    // 다섯 기운이 나에게 얼마나 반가운가 (-2 ~ 2)
    const vec = (u) => {
      const v = {};
      v[u] = 2; v[genPrev(u)] = 1; v[ctrlBy(u)] = -2; v[genPrev(ctrlBy(u))] = -1; v[S().GEN_NEXT[u]] = 0;
      return v;
    };
    const a = vec(balance), c = climate ? vec(climate) : a;
    const wc = urgent ? 0.55 : climate ? 0.2 : 0;
    const favor = {};
    S().ELEMENTS.forEach(e => { favor[e] = a[e] * (1 - wc) + c[e] * wc; });
    const heavy = S().ELEMENTS.slice().sort((x, y) => favor[x] - favor[y])[0];
    return {
      main, sub, balance, climate, urgent, season, why, favor, heavy,
      mainGroup: GROUPS.find(g => ge[g] === main), extreme: str.support >= 85 || str.support <= 8,
    };
  }

  /* ---------- 5) 글자 사이 ---------- */
  const HYEONG = [[2, 5], [1, 10], [10, 7], [0, 3]];
  function bond(a, b) {
    const r = M().branchPair(a, b);
    if (r === '무난' || r === '육해') {
      if (HYEONG.some(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a))) return '형';
    }
    return r;
  }
  const TONE = { 천간합: 'join', 육합: 'join', 삼합: 'join', 천간충: 'clash', 충: 'clash', 형: 'rub', 원진: 'rub', 육해: 'rub' };

  function links(saju) {
    const out = [];
    const keys = POS.filter(k => saju[k]);
    for (let i = 0; i < keys.length; i++) {
      for (let j = i + 1; j < keys.length; j++) {
        const a = keys[i], b = keys[j], A = saju[a], B = saju[b];
        const near = j - i === 1;
        const s = M().stemPair(A.stem, B.stem), r = bond(A.branch, B.branch);
        const add = (kind, name, x, y) => out.push({
          a, b, kind, name, near, tone: TONE[name], chars: [x, y],
          pair: a + '-' + b,
        });
        // 하늘 글자는 바로 옆끼리만 본다
        if (near && TONE[s]) add('stem', s, S().STEMS[A.stem] + S().STEM_HANJA[A.stem], S().STEMS[B.stem] + S().STEM_HANJA[B.stem]);
        if (TONE[r]) add('branch', r, S().BRANCHES[A.branch] + S().BRANCH_HANJA[A.branch], S().BRANCHES[B.branch] + S().BRANCH_HANJA[B.branch]);
      }
    }
    const rank = { clash: 0, join: 1, rub: 2 };
    return out.sort((x, y) => (y.near - x.near) || rank[x.tone] - rank[y.tone]);
  }

  /* ---------- 6) 시간의 흐름 ---------- */
  function rate(saju, needs, p) {
    const f = needs.favor[p.stemElem] * 0.4 + needs.favor[p.branchElem] * 0.6;
    const toDay = bond(saju.day.branch, p.branch), toMonth = bond(saju.month.branch, p.branch);
    let v = f;
    if (TONE[toDay] === 'join') v += 0.3;
    if (toDay === '충') v -= 0.4;
    if (toMonth === '충') v -= 0.3;
    v = Math.max(-2, Math.min(2, v));
    const level = v >= 1.05 ? 4 : v >= 0.35 ? 3 : v > -0.35 ? 2 : v > -1.05 ? 1 : 0;
    const god = S().tenGod(saju.dayMaster, p.stem);
    return {
      value: v, level, god, group: GROUP_OF[god],
      under: GROUP_OF[S().tenGod(saju.dayMaster, mainStem(p.branch))],
      toDay, toMonth,
    };
  }

  function decades(saju, needs, age) {
    if (!saju.luck) return null;
    return saju.luck.list.map(d => Object.assign({}, d, rate(saju, needs, d), {
      now: age >= d.from && age <= d.to,
      phase: d.to < 22 ? 'young' : d.from >= 60 ? 'late' : 'prime',
    }));
  }

  // 그날이 속한 사주의 해 (입춘에 바뀐다)
  function sajuYearOf(date) {
    return S().computeSaju({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(), hour: 12, hourUnknown: true }).sajuYear;
  }
  function years(saju, needs, date, n) {
    const y0 = sajuYearOf(date);
    return Array.from({ length: n }, (_, i) => {
      const p = S().ganzhiOf(y0 + i - 4);
      return Object.assign({ year: y0 + i }, p, rate(saju, needs, p));
    });
  }

  function months(saju, needs, date) {
    let y = date.getFullYear(), m = date.getMonth() + 1;
    if (date.getDate() < S().termDay(y, m)) { m--; if (!m) { m = 12; y--; } }
    const out = [];
    for (let i = 0; i < 12; i++) {
      const start = S().termDay(y, m);
      const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1;
      const end = new Date(ny, nm - 1, S().termDay(ny, nm) - 1);
      const p = S().computeSaju({ year: y, month: m, day: start + 2, hour: 12, hourUnknown: true }).month;
      out.push(Object.assign({}, p, rate(saju, needs, p), {
        y, m, from: new Date(y, m - 1, start), to: end, now: i === 0, noble: isNoble(saju, p.branch),
      }));
      y = ny; m = nm;
    }
    return out;
  }
  const CHEONEUL = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [5, 3], [5, 3]];
  const isNoble = (saju, b) => CHEONEUL[saju.dayMaster].includes(b);

  /* 고민마다 어떤 달이 힘이 되는가 */
  const TOPIC_GROUPS = { work: { 관성: 1, 식상: .7, 인성: .4 }, money: { 재성: 1, 식상: .7 }, love: {}, people: { 비겁: .8, 인성: .7 }, mind: { 인성: .6 } };
  function bestMonths(topic, list, saju) {
    const star = saju.gender === 'M' ? '재성' : saju.gender === 'F' ? '관성' : null;
    const score = (m) => {
      let v = m.value + (TOPIC_GROUPS[topic][m.group] || 0) + (TOPIC_GROUPS[topic][m.under] || 0) * 0.5;
      if (topic === 'love') {
        if (TONE[m.toDay] === 'join') v += 1.4;
        if (m.toDay === '충') v -= 1.2;
        if (m.group === star) v += 0.8;
        if (m.under === star) v += 0.4;
      }
      if (topic === 'people' && m.noble) v += 1.2;
      return v;
    };
    const sorted = list.map((m, i) => ({ m, i, v: score(m) })).sort((a, b) => b.v - a.v || a.i - b.i);
    return {
      good: sorted.slice(0, 2).sort((a, b) => a.i - b.i).map(x => x.m),
      hard: sorted[sorted.length - 1].m,
    };
  }

  /* 근거로 보여 줄 글자: 이 묶음이 어느 자리에 있는가 */
  function where(saju, group) {
    const out = [];
    POS.forEach(k => {
      const p = saju[k];
      if (!p) return;
      if (k !== 'day' && GROUP_OF[S().tenGod(saju.dayMaster, p.stem)] === group) out.push(`${I().n(POS_NAME[k] + '간')} ${I().gz(S().STEM_HANJA[p.stem], S().STEMS[p.stem])}`);
      if (GROUP_OF[S().tenGod(saju.dayMaster, mainStem(p.branch))] === group) out.push(`${I().n(POS_NAME[k] + '지')} ${I().gz(S().BRANCH_HANJA[p.branch], S().BRANCHES[p.branch])}`);
    });
    return out;
  }

  function moneyType(g, side) {
    if (g.재성 < 6) return g.식상 >= 20 ? 'skill' : 'none';
    if (side === 'weak' && g.재성 >= 28) return 'heavy';
    if (g.식상 >= 16 && g.재성 >= 14) return 'flow';
    if (g.비겁 >= 40) return 'share';
    if (side === 'strong') return 'able';
    return 'steady';
  }

  function analyze(saju, date, age) {
    const elems = weigh(saju);
    const ge = groupElems(saju.dayMasterElem);
    const groups = {};
    GROUPS.forEach(g => { groups[g] = elems[ge[g]]; });
    const order = GROUPS.slice().sort((a, b) => groups[b] - groups[a]);
    const str = strength(saju, groups);
    const needs = need(saju, elems, groups, str);
    const monthList = months(saju, needs, date);
    const yearList = years(saju, needs, date, 5);
    // 입춘이 두 달 안이면 '지금'보다 다가오는 해를 기준으로 답한다
    const nextIpchun = new Date(yearList[0].year + 1, 1, S().termDay(yearList[0].year + 1, 2));
    const focus = nextIpchun - date < 60 * 864e5 ? yearList[1] : yearList[0];
    return {
      elems, groups, groupElem: ge, top: order[0], second: order[1], low: order[4],
      strength: str, frame: frame(saju), need: needs, links: links(saju),
      decades: decades(saju, needs, age), years: yearList, months: monthList, focus,
      money: moneyType(groups, str.side),
      seatGod: S().tenGod(saju.dayMaster, mainStem(saju.day.branch)),
      best: ['work', 'money', 'love', 'people', 'mind'].reduce((o, t) => { o[t] = bestMonths(t, monthList, saju); return o; }, {}),
    };
  }

  global.Deep = { HIDDEN, GROUPS, GROUP_OF, POS_NAME, TONE, weigh, strength, frame, need, links, bond, rate, years, months, where, groupElems, analyze };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.Deep;
})(typeof window !== 'undefined' ? window : globalThis);
