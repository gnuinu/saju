/* 번역 검사: node tests/lang.js en (test.js 가 en, ja, zh 로 부른다) */
const fs = require('fs'), path = require('path'), assert = require('assert');
global.SAJU_LANG = process.argv[2] || 'en';
const js = path.join(__dirname, '../js');
const I = global.I18n = require('../js/i18n.js');
let pack;
const load = I.load; I.load = (p) => { pack = p; load(p); };
require('../js/lang/' + I.lang + '.js');

const HANGUL = /[가-힣]/, marks = (s) => new Set(s.match(/\{\d\}/g) || []);

// 1. 코드가 부르는 문구와 index.html 의 문구가 모두 번역되어 있는가
const want = new Set();
fs.readdirSync(js).filter(f => f.endsWith('.js')).forEach(f => {
  for (const m of fs.readFileSync(path.join(js, f), 'utf8').matchAll(/\btr\('((?:[^'\\]|\\.)*)'/g)) want.add(m[1].replace(/\\'/g, "'"));
});
const body = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8').split('<body>')[1].replace(/<!--[\s\S]*?-->/g, '');
for (const m of body.matchAll(/>([^<>]+)<|(?:title|placeholder|aria-label)="([^"]+)"/g)) {
  const t = (m[1] || m[2]).trim();
  if (HANGUL.test(t) && t !== '한국어') want.add(t);
}
const missing = [...want].filter(k => HANGUL.test(k) && !(k in pack.ui));
assert.deepStrictEqual(missing, [], '번역 없는 문구');
Object.entries(pack.ui).forEach(([k, v]) => {
  assert(v.trim() && !HANGUL.test(v), '한글이 남은 번역: ' + k);
  marks(v).forEach(m => assert(k.includes(m), '원문에 없는 자리 ' + m + ': ' + k));
});
Object.entries(pack.names).forEach(([k, v]) => assert(v && !HANGUL.test(v), '한글이 남은 낱말: ' + k));

// 2. 사주를 많이 돌려 화면에 나가는 글에 한글이나 빈자리가 없는가
const Saju = global.Saju = require('../js/saju.js');
global.SajuData = require('../js/data.js');
global.Lunar = require('../js/lunar.js');
const Tarot = require('../js/tarot.js'), Mbti = require('../js/mbti.js'), Fortune = require('../js/fortune.js'), Match = global.Match = require('../js/match.js');
const Deep = global.Deep = require('../js/deep.js'), Text = global.DeepText = require('../js/deep-text.js');
global.Art = { element: () => '' };
require('../js/deep-view.js');
const V = global.DeepView;
let count = 0;
const see = (where, x) => { count++; assert(x && !/undefined|NaN|null|\{\d\}/.test(x) && !HANGUL.test(x), `${where}: ${x}`); };
const texts = (o, where, skip = []) => Object.entries(o).forEach(([k, v]) => {
  if (skip.includes(k)) return;
  if (typeof v === 'string') see(where + '.' + k, v || '-'); else if (v && typeof v === 'object') texts(v, where + '.' + k, skip);
});
texts(Text, 'DeepText');
texts(Tarot.CARDS, 'Tarot');
['DAILY_THEME', 'LUCKY', 'SINSAL_DESC', 'LIFE_STAGE_DESC', 'VOID_DESC', 'LUCK_INTRO', 'RELATION_COMMENT'].forEach(k => texts(global.SajuData[k], k));
texts(global.SajuData.GLOSSARY, 'GLOSSARY', ['read']);
texts(global.SajuData.DAY_MASTER, 'DAY_MASTER', ['job', 'love']);
Object.keys(global.SajuData.GLOSSARY).forEach(k => see('낱말 ' + k, I.n(k)));

let prev;
for (let i = 0; i < 400; i++) {
  const p = Saju.computeSaju({ year: 1931 + (i * 7) % 95, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: (i * 13) % 24, minute: 0, hourUnknown: i % 7 === 0, solarCorrection: true, gender: 'MFX'[i % 3] });
  const day = new Date(2026, i % 12, 1 + i % 28), r = Deep.analyze(p, day, i % 90), t = V.teaser(p, day, 30);
  [t.head, t.season, I.dm(p), I.zodiac(p), I.n(r.frame.name), I.n(r.strength.name)]
    .concat(['work', 'money', 'love', 'people', 'mind'].map(k => V.answer(r, k, p)))
    .concat(Saju.ELEMENTS.map(e => V.bentoNote(r, e, p)), r.years.map(V.yearNote), r.months.map(V.monthNote), (r.decades || []).map(V.decadeNote))
    .forEach(x => see('심층분석 ' + i, x));
  Object.values(p.lifeStages || p.lifeStage || {}).filter(x => typeof x === 'string').forEach(x => see('낱말', I.n(x)));
  const m = Mbti.combine(Mbti.TYPES[i % 16], p);
  ['synergy', 'tip'].forEach(k => m[k] && see('MBTI', m[k]));
  if (prev) {
    const c = Match.compat(prev, p);
    [c.verdict, c.advice].concat(...c.categories.map(x => [x.name, x.label, x.desc])).forEach(x => see('궁합', x));
  }
  prev = p;
}
console.log(`  ✓ ${I.lang}: 문구 ${want.size}개, 풀이 ${count}개`);
