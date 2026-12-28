/* ============================================================
 * i18n.js — 한국어, 영어, 일본어, 중국어
 *
 * 원문은 늘 한국어로 코드와 data.js 등에 있고, 번역은 js/lang/ 의 파일에 있습니다.
 *   tr('엽전 {0}냥', 5)   화면 문구. 한국어가 곧 열쇠입니다.
 *   n('목')               사주 용어 한 낱말 (오행, 십신, 12운성, 관계)
 *   over('Tarot', 자료)   풀이 자료를 같은 자리의 번역으로 바꿔 끼웁니다.
 * 언어를 바꾸면 화면을 새로 엽니다. 고른 언어는 www.gnuinu.com 전체가 함께 씁니다.
 * ============================================================ */
(function (global) {
  'use strict';

  const LANGS = ['ko', 'en', 'ja', 'zh'];
  const KEY = 'gnuinu:lang';
  const known = (l) => LANGS.includes(l);

  function choose() {
    if (typeof document === 'undefined') return global.SAJU_LANG || 'ko'; // 테스트
    const q = new URLSearchParams(location.search).get('lang');
    if (known(q)) { try { localStorage.setItem(KEY, q); } catch (e) { /* 저장 못 해도 보여 준다 */ } return q; }
    try { const s = localStorage.getItem(KEY); if (known(s)) return s; } catch (e) { /* 아래에서 고른다 */ }
    if (/bot|crawl|spider|preview/i.test(navigator.userAgent)) return 'ko';
    const mine = (navigator.languages || [navigator.language]).map(x => x.slice(0, 2).toLowerCase());
    return mine.includes('ko') ? 'ko' : mine.find(known) || 'en';
  }

  const lang = choose();
  let pack = { ui: {}, names: {}, data: {} };
  const load = (p) => { pack = p; };
  const fill = (s, args) => s.replace(/\{(\d+)\}/g, (_, i) => args[i]);

  const tr = (ko, ...args) => fill(pack.ui[ko] || ko, args);
  const n = (ko) => pack.names[ko] || ko;

  // 같은 모양의 번역으로 문장만 바꿔 끼운다. 번역에 없는 자리는 원문 그대로다
  function over(name, obj) {
    (function merge(to, from) {
      if (from) Object.keys(from).forEach(k => {
        if (typeof from[k] === 'string') to[k] = from[k]; else if (to[k]) merge(to[k], from[k]);
      });
    })(obj, pack.data[name]);
    return obj;
  }

  /* ---------- 사주에만 있는 표기 ---------- */
  const HAN = '甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥';
  const READ = {
    en: 'Gap Eul Byeong Jeong Mu Gi Gyeong Sin Im Gye ja chuk in myo jin sa o mi sin yu sul hae'.split(' '),
    ja: 'きのえ きのと ひのえ ひのと つちのえ つちのと かのえ かのと みずのえ みずのと ね うし とら う たつ み うま ひつじ さる とり いぬ い'.split(' '),
  };
  // 간지 읽는 법. 중국어는 글자가 곧 이름이라 비워 둔다
  const read = (hanja, ko) => lang === 'ko' ? ko : READ[lang] ? Array.from(hanja).map(c => READ[lang][HAN.indexOf(c)]).join('') : '';
  // "갑자(甲子)"
  const gz = (hanja, ko) => { const r = read(hanja, ko); return r && lang !== 'ja' ? `${r}(${hanja})` : hanja; };
  const HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  // "목(木)"
  const elem = (e) => lang === 'ko' ? `${e}(${HANJA[e]})` : n(e);
  // 동그라미 안에 넣는 한 글자
  const chip = (e) => lang === 'en' ? HANJA[e] : n(e);
  // 일간 "갑목"
  const dm = (s) => lang === 'ko' ? s.dayMasterName + s.dayMasterElem
    : lang === 'en' ? `${s.dayMaster % 2 ? 'Yin' : 'Yang'} ${n(s.dayMasterElem)}` : s.dayMasterHanja + HANJA[s.dayMasterElem];
  const zodiac = (s) => n(s.zodiac + '띠');
  // 요일 한 글자
  const day = (d) => ({ ko: '일월화수목금토', ja: '日月火水木金土', zh: '日一二三四五六' }[lang] || ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])[d];
  const month = (m) => lang === 'en' ? 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m - 1] : tr('{0}월', m);
  // "3월 21일", "1995년 3월 21일"
  const date = (y, m, d) => lang === 'en' ? `${month(m)} ${d}${y ? ', ' + y : ''}` : (y ? tr('{0}년', y) + (lang === 'ko' ? ' ' : '') : '') + tr('{0}월', m) + (lang === 'ko' ? ' ' : '') + tr('{0}일', d);
  // 한국어 조사. 다른 언어에는 붙이지 않는다
  const josa = (w, a, b) => { if (lang !== 'ko') return w; const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c % 28 ? a : b); };
  // 이름 뒤의 호칭. 이름을 적지 않은 손님은 "손님"으로 부른다
  const guest = (name) => name === '손님' ? tr('손님') : name === '상대방' ? tr('상대방') : name;
  const sir = (name) => name === '손님' ? tr('손님') : tr('{0}님', name);

  /* ---------- index.html 에 적힌 문구 ---------- */
  function page() {
    if (lang === 'ko') return;
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const x = walk.currentNode, k = x.data.trim();
      if (k && pack.ui[k]) x.data = x.data.replace(k, pack.ui[k]);
    }
    document.querySelectorAll('[title],[placeholder],[aria-label]').forEach(el => ['title', 'placeholder', 'aria-label'].forEach(a => {
      const v = el.getAttribute(a);
      if (v && pack.ui[v]) el.setAttribute(a, pack.ui[v]);
    }));
    document.title = tr('운세 편의점');
    document.querySelector('meta[name="description"]').content = tr('사주팔자, 오늘의 운세, 타로, MBTI를 파는 24시간 가게');
  }

  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
    if (lang !== 'ko') document.write(`<script src="js/lang/${lang}.js?v=1229"><\/script>`);
    addEventListener('DOMContentLoaded', () => {
      page();
      const sel = document.querySelector('#lang');
      sel.value = lang;
      sel.addEventListener('change', () => {
        try { localStorage.setItem(KEY, sel.value); } catch (e) { /* 주소로 넘긴다 */ }
        const u = new URL(location.href);
        u.searchParams.set('lang', sel.value);
        location.replace(u);
      });
      // 주소는 깨끗하게 둔다. 저장이 막힌 브라우저에서는 주소가 곧 기억이라 남긴다
      try {
        if (location.search.includes('lang=') && localStorage.getItem(KEY) === lang) {
          const u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null, '', u);
        }
      } catch (e) { /* 그대로 둔다 */ }
    });
  }

  // 따옴표. 한국어 「 」, 영어 “ ”
  const quote = (x) => lang === 'ko' ? `「 ${x} 」` : lang === 'ja' ? `「${x}」` : `“${x}”`;
  // 문장과 문장 사이. 일본어와 중국어는 띄우지 않는다
  const sp = lang === 'ja' || lang === 'zh' ? '' : ' ';

  global.I18n = { lang, sp, chip, quote, load, tr, n, over, read, gz, elem, dm, zodiac, day, month, date, josa, guest, sir };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.I18n;
})(typeof window !== 'undefined' ? window : globalThis);
