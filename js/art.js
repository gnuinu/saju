/* ============================================================
 * art.js — 가게에 쓰는 그림 전부 (직접 그린 SVG)
 * 기기마다 모양이 다른 이모지 대신 씁니다.
 * ============================================================ */
(function (global) {
  'use strict';

  const { tr } = global.I18n;

  const svg = (box, body, cls) => `<svg class="${cls || 'art'}" viewBox="0 0 ${box}" aria-hidden="true">${body}</svg>`;

  /* ---------- 화면 아이콘 (선 그림, 24 x 24) ---------- */
  const LINE = {
    receipt: '<path d="M5 3l2 1.500L9 3l2 1.500L13 3l2 1.500L17 3l2 1.500V21l-2-1.500L15 21l-2-1.500L11 21l-2-1.500L7 21l-2-1.500z"/><path d="M8.500 9h7M8.500 12.500h7M8.500 16h4"/>',
    pillars: '<path d="M3 21h18M4 7h16M5.500 7v14M10 7v14M14 7v14M18.500 7v14M12 2.500L3.500 7h17z"/>',
    cards: '<rect x="4" y="5" width="11" height="16" rx="2"/><path d="M8 3h9.500a2 2 0 0 1 2 2v13M9.500 10l1 2.200 2.300.300-1.700 1.600.400 2.400-2-1.200-2 1.200.400-2.400-1.700-1.600 2.300-.300z"/>',
    match: '<path d="M8.500 19C4 15.500 2 12.800 2 9.800A3.800 3.800 0 0 1 8.500 7 3.800 3.800 0 0 1 15 9.800c0 3-2 5.700-6.500 9.200z"/><path d="M13 5.800A3.800 3.800 0 0 1 22 8.300c0 3.200-2.300 6-6.500 9.200"/>',
    mbti: '<path d="M4 9h4.200a2.300 2.300 0 1 1 3.600 0H16v4.200a2.300 2.300 0 1 1 0 3.600V21h-4.200a2.300 2.300 0 1 0-3.600 0H4v-4.200a2.300 2.300 0 1 0 0-3.600z"/>',
    counter: '<path d="M3 20h18v-7H3zM6 13V8h9v5M15 8V4h4v9M8.500 10.500h4M10 16.500h4"/>',
    gear: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.500-4.500 3.500-7 8-7s7.500 2.500 8 7"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 14.500v2"/>',
    share: '<path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8"/>',
  };
  const icon = (name) => svg('24 24', LINE[name], 'ico');

  /* ---------- 엽전 ---------- */
  const COIN = '<circle cx="12" cy="12" r="10.500" fill="#c98a10"/><circle cx="12" cy="12" r="8.800" fill="#ffc93c"/><path d="M8.500 8.500h7v7h-7z" fill="#8a5b00"/><path d="M5.500 10.500a7 7 0 0 1 3-4.200" fill="none" stroke="#fff4c9" stroke-width="1.500" stroke-linecap="round"/>';
  const coin = () => svg('24 24', COIN, 'coin');

  /* ---------- 오행과 일간 (64 x 64) ---------- */
  const NATURE = {
    갑: '<path d="M29 36h6l2 22H27z" fill="#8a5a34"/><path d="M32 6c12 0 14 9 12 14 8 2 8 16-4 18H24C12 36 12 22 20 20 18 15 20 6 32 6z" fill="#2f9e63"/><path d="M26 13c3-3 9-3 11 0M21 26c4-2 7-1 9 1" fill="none" stroke="#7fd6a0" stroke-width="2.500" stroke-linecap="round"/>',
    을: '<path d="M20 58c4-14 2-24 14-34S44 8 44 8" fill="none" stroke="#2f9e63" stroke-width="4" stroke-linecap="round"/><path d="M31 27C20 27 15 21 14 13c10 0 16 5 17 14zM25 40c-9 1-14-3-17-9 9-2 15 2 17 9zM33 30c8 4 15 3 20-3-7-5-15-4-20 3z" fill="#56bf7f"/><circle cx="45" cy="9" r="5" fill="#ff8fa3"/><circle cx="45" cy="9" r="2" fill="#ffd34d"/>',
    병: '<circle cx="32" cy="32" r="14" fill="#ff8a2b"/><path d="M32 5v8M32 51v8M5 32h8M51 32h8M13 13l6 6M45 45l6 6M51 13l-6 6M19 45l-6 6" stroke="#ffb52e" stroke-width="5" stroke-linecap="round"/><path d="M24 30a9 9 0 0 1 6-7" fill="none" stroke="#ffd9a0" stroke-width="3" stroke-linecap="round"/>',
    정: '<path d="M32 5c8 9 9 13 9 17a9 9 0 0 1-18 0c0-4 1-8 9-17z" fill="#ff8a2b"/><path d="M32 15c4 4 4 6 4 8a4 4 0 0 1-8 0c0-2 0-4 4-8z" fill="#ffe08a"/><rect x="25" y="34" width="14" height="20" rx="2" fill="#f4ecd8"/><path d="M39 36v8c-3 0-3-5-6-5" fill="#e2d4b0"/><path d="M14 54h36l-4 5H18z" fill="#a8763e"/>',
    무: '<path d="M3 54L24 16l11 18 7-10 19 30z" fill="#a37b45"/><path d="M24 16l7.500 12.500-5-1.500-3 4-5-3z" fill="#fff"/><path d="M42 24l6 9.500-5-1-3 2.500-3.500-3z" fill="#f4ecd8"/><path d="M3 54h58v4H3z" fill="#7c5b30"/>',
    기: '<path d="M4 44c14-8 42-8 56 0v14H4z" fill="#b98a4b"/><path d="M10 48c12-4 32-4 44 0M8 54c14-4 34-4 48 0" stroke="#8f6733" stroke-width="2.500" fill="none"/><path d="M20 40V20M32 38V12M44 40V20" stroke="#cf9b1d" stroke-width="3" stroke-linecap="round"/><path d="M20 20c-5-3-5-7-5-9 5 1 6 5 5 9zm0 0c5-3 5-7 5-9-5 1-6 5-5 9zm12-7c-5-3-5-7-5-9 5 1 6 5 5 9zm0 0c5-3 5-7 5-9-5 1-6 5-5 9zm12 7c-5-3-5-7-5-9 5 1 6 5 5 9zm0 0c5-3 5-7 5-9-5 1-6 5-5 9z" fill="#ffc93c"/>',
    경: '<path d="M6 50l8-22 16-10 20 6 8 26-8 6H12z" fill="#8f9bb0"/><path d="M14 28l16-10 4 16-12 8zM50 24l-16 10 6 14 18 2z" fill="#b6c0d1"/><path d="M34 34l-12 8 4 14h14v-8z" fill="#74809a"/><path d="M20 27l8-5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    신: '<path d="M16 12h32l12 14-28 32L4 26z" fill="#6ec5ea"/><path d="M16 12l-12 14h16zM48 12l12 14H44z" fill="#a8e0f7"/><path d="M20 26h24L32 58z" fill="#3fa6d6"/><path d="M20 26l12-14 12 14z" fill="#d9f4ff"/>',
    임: '<path d="M2 34c8-14 20-18 30-10 4-6 12-8 18-3-7 0-9 6-6 11 4 6 12 7 18 4v22H2z" fill="#2f7fd1"/><path d="M4 42c8-5 14-5 20 0s14 5 20 0 12-4 18-1M4 52c8-5 14-5 20 0s14 5 20 0 12-4 18-1" fill="none" stroke="#a9d6ff" stroke-width="3" stroke-linecap="round"/>',
    계: '<path d="M32 6c14 18 18 25 18 34a18 18 0 0 1-36 0c0-9 4-16 18-34z" fill="#3b8fe0"/><path d="M22 40a10 10 0 0 0 7 10" fill="none" stroke="#c8e6ff" stroke-width="4" stroke-linecap="round"/>',
  };
  const ELEM = { 목: '갑', 화: '정', 토: '무', 금: '경', 수: '계' };
  const nature = (stem) => svg('64 64', NATURE[stem] || '');
  const element = (name) => svg('64 64', NATURE[ELEM[name]] || '');

  /* ---------- 진열 상품 (64 x 80) ---------- */
  const GOODS = {
    // 삼각김밥
    gimbap: '<path d="M32 14l28 52c1 4-1 6-4 6H8c-3 0-5-2-4-6z" fill="#fff"/><path d="M32 14l28 52c1 4-1 6-4 6H8c-3 0-5-2-4-6z" fill="none" stroke="#d9d4ea" stroke-width="2"/><path d="M20 44h24v28H20z" fill="#23402f"/><path d="M26 28h12l3 7H23z" fill="#ff7a59"/>',
    // 우유팩
    milk: '<path d="M14 28l8-14h20l8 14v44H14z" fill="#fff"/><path d="M22 14h20v-6H22zM14 28l8-14 8 14z" fill="#d6e4fb"/><path d="M14 28h36v44H14z" fill="#fff" stroke="#d3dcf0" stroke-width="2"/><path d="M14 46c9-6 13 6 22 2 6-3 9-3 14 0v24H14z" fill="#4c8dff"/>',
    // 컵라면
    ramen: '<path d="M10 28h44l-6 44H16z" fill="#ff6a4d"/><path d="M12.500 46h39l-1.700 12H14.200z" fill="#fff"/><ellipse cx="32" cy="27" rx="24" ry="6" fill="#ffe3b0"/><path d="M22 52h20" stroke="#ff6a4d" stroke-width="3"/>',
    // 음료 캔
    can: '<rect x="16" y="16" width="32" height="56" rx="6" fill="#19b38a"/><path d="M16 34h32v18H16z" fill="#fff"/><circle cx="32" cy="43" r="6" fill="#ffc93c"/><path d="M20 12h24l4 6H16z" fill="#cfd6e4"/>',
    // 과자 봉지
    snack: '<path d="M10 14l4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3v52l-4 3-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3z" fill="#7a5af0"/><circle cx="32" cy="42" r="14" fill="#ffc93c"/><path d="M26 43c3 5 9 5 12 0" stroke="#7a4a00" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="27" cy="37" r="2" fill="#7a4a00"/><circle cx="37" cy="37" r="2" fill="#7a4a00"/>',
    // 탁상 달력
    calendar: '<path d="M8 72l6-50h36l6 50z" fill="#e6dff8"/><rect x="8" y="20" width="48" height="46" rx="4" fill="#fff" stroke="#d9d4ea" stroke-width="2"/><path d="M8 24a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4v9H8z" fill="#ef4b35"/><path d="M20 14v11M32 14v11M44 14v11" stroke="#8f9bb0" stroke-width="3" stroke-linecap="round"/><path d="M15 39h6v5h-6zM25 39h6v5h-6zM35 39h6v5h-6zM15 48h6v5h-6zM35 48h6v5h-6zM45 48h6v5h-6zM15 57h6v5h-6zM25 57h6v5h-6z" fill="#d9d4ea"/><circle cx="28" cy="50.500" r="5.500" fill="#ffc93c"/><circle cx="48" cy="41.500" r="5.500" fill="#ffc93c"/>',
    // 도시락
    bento: '<rect x="3" y="26" width="58" height="46" rx="8" fill="#2a2140"/><path d="M8 31h23v23H8z" fill="#fff"/><path d="M35 31h21v13H35z" fill="#ef4b35"/><path d="M35 48h21v19H35z" fill="#4bb071"/><path d="M8 58h10v9H8z" fill="#37334f"/><path d="M22 58h9v9h-9z" fill="#ffd860"/><circle cx="19.500" cy="42.500" r="4" fill="#ef4b35"/><path d="M8 20h48M8 15h48" stroke="#b98a4b" stroke-width="3" stroke-linecap="round"/>',
  };
  const goods = (name) => svg('64 80', GOODS[name], 'goods');
  const GOODS_NAMES = Object.keys(GOODS);

  /* ---------- 가게 앞 풍경 (첫 화면) ---------- */
  function storefront() {
    const stars = [[24, 30], [70, 62], [118, 24], [250, 40], [318, 22], [352, 70], [196, 14], [288, 78]]
      .map(([x, y], i) => `<circle class="twinkle" style="animation-delay:${i * 0.45}s" cx="${x}" cy="${y}" r="${i % 3 ? 1.4 : 2.2}" fill="#fff"/>`).join('');
    const awning = Array.from({ length: 11 }, (_, i) =>
      `<path d="M${35 + i * 30} 150h30v24a15 15 0 0 1-30 0z" fill="${i % 2 ? '#fff' : '#6b4be0'}"/>`).join('');
    const shelf = (x, y, names) => names.map((n, i) => `<g transform="translate(${x + i * 21} ${y}) scale(.3)">${GOODS[n]}</g>`).join('');
    return `<svg class="storefront" viewBox="0 0 400 330" role="img" aria-label="${tr('밤에 불을 켠 운세 편의점')}">
      <defs><linearGradient id="sf-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101a3a"/><stop offset="1" stop-color="#3a3f7c"/></linearGradient>
      <radialGradient id="sf-light" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs>
      <rect width="400" height="330" fill="url(#sf-sky)"/>${stars}
      <path d="M344 24a22 22 0 1 1-26 32 20 20 0 0 0 26-32z" fill="#ffe28a"/>
      <path d="M0 200V130h34v-24h30v94zM336 200v-80h26v-22h38v102z" fill="#222c5c"/>
      <path d="M12 142h8v8h-8zM42 118h8v8h-8zM346 132h8v8h-8zM374 110h8v8h-8zM374 128h8v8h-8z" fill="#ffd76a" opacity=".8"/>
      <rect y="288" width="400" height="42" fill="#2a2f5e"/>
      <ellipse cx="200" cy="296" rx="196" ry="26" fill="url(#sf-light)"/>
      <rect x="44" y="108" width="312" height="184" rx="4" fill="#e9e4f8"/>
      <rect x="58" y="166" width="112" height="106" fill="#fff6da"/><rect x="230" y="166" width="112" height="106" fill="#fff6da"/>
      <g stroke="#cbb98a" stroke-width="3"><path d="M58 206h112M58 240h112M58 272h112M230 206h112M230 240h112M230 272h112"/></g>
      ${shelf(62, 182, ['milk', 'can', 'milk', 'snack', 'can'])}${shelf(62, 216, ['snack', 'gimbap', 'gimbap', 'ramen', 'milk'])}${shelf(62, 248, ['ramen', 'ramen', 'can', 'snack', 'gimbap'])}
      ${shelf(234, 182, ['can', 'snack', 'milk', 'milk', 'ramen'])}${shelf(234, 216, ['ramen', 'milk', 'can', 'gimbap', 'snack'])}${shelf(234, 248, ['gimbap', 'snack', 'snack', 'can', 'milk'])}
      <rect x="178" y="166" width="44" height="126" fill="#fffbea"/>
      <g class="door"><rect x="178" y="166" width="22" height="126" fill="#bfe3f2" fill-opacity=".7" stroke="#8f86bd" stroke-width="2"/><path d="M194 220v18" stroke="#5b3fc4" stroke-width="3" stroke-linecap="round"/></g>
      <g class="door door--r"><rect x="200" y="166" width="22" height="126" fill="#bfe3f2" fill-opacity=".7" stroke="#8f86bd" stroke-width="2"/><path d="M206 220v18" stroke="#5b3fc4" stroke-width="3" stroke-linecap="round"/></g>
      ${awning}
      <rect x="30" y="94" width="340" height="58" rx="8" fill="#fff"/><path d="M30 136h340v8a8 8 0 0 1-8 8H38a8 8 0 0 1-8-8z" fill="#ffc93c"/>
      <text x="200" y="127" text-anchor="middle" font-size="30" font-weight="900" fill="#4a30b5" letter-spacing="-1">${tr('운세 편의점')}</text>
      <circle cx="62" cy="116" r="13" fill="#6b4be0"/><text x="62" y="121" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">24</text>
      <path d="M341 102a14 14 0 1 1-17 21 13 13 0 0 0 17-21z" fill="#ffc93c"/>
    </svg>`;
  }

  /* ---------- 타로 22장 (선 그림, 100 x 120) ---------- */
  const TAROT = [
    '<path d="M18 104h64M58 104l18-22M38 96c4-20 6-26 14-34M52 62l12 18-4 24M46 70l-14 10M54 66l18-6"/><circle cx="54" cy="50" r="8"/><path d="M68 60l12-24"/><circle cx="82" cy="32" r="6"/><circle cx="26" cy="28" r="9"/>',
    '<path d="M50 40v42M34 56l16-8 18-14M68 34l6-12M30 104l8-22h24l8 22M20 84h60"/><circle cx="50" cy="31" r="8"/><path d="M42 14c-6-6-12 4-4 6s14-12 22-8-2 12-8 6"/><path d="M28 78v6M72 76l-4 8"/>',
    '<path d="M22 16v88M78 16v88M16 16h12M72 16h12M34 104c0-34 6-44 16-44s16 10 16 44z"/><circle cx="50" cy="46" r="9"/><path d="M40 34a10 10 0 0 0 20 0"/><path d="M42 80h16v12H42z"/>',
    '<path d="M28 104c2-32 10-42 22-42s20 10 22 42zM38 38l-2-14 8 6 6-10 6 10 8-6-2 14z"/><circle cx="50" cy="48" r="9"/><path d="M16 104V80M12 84c4 0 4 4 4 4s0-4 4-4M84 104V80M80 84c4 0 4 4 4 4s0-4 4-4"/><path d="M50 74l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z"/>',
    '<path d="M26 104V52h8M74 104V52h-8M26 104h48M36 104c0-26 4-34 14-34s14 8 14 34M38 36V24l6 5 6-7 6 7 6-5v12z"/><circle cx="50" cy="48" r="10"/><path d="M44 56c2 8 10 8 12 0M80 98V56"/><circle cx="80" cy="50" r="6"/>',
    '<path d="M32 104c0-34 6-46 18-46s18 12 18 46zM38 40l12-24 12 24zM50 22v12M45 27h10"/><circle cx="50" cy="48" r="8"/><path d="M80 104V30M72 40h16M75 32h10M70 50h20"/><path d="M22 92l10-10M22 82l10 10"/>',
    '<circle cx="32" cy="58" r="8"/><circle cx="68" cy="58" r="8"/><path d="M20 104c0-26 4-34 12-34 6 0 10 6 10 16M80 104c0-26-4-34-12-34-6 0-10 6-10 16M42 86h16"/><path d="M50 40c-10-8-14-12-14-18a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 6-4 10-14 18z"/>',
    '<path d="M26 82V56h48v26zM22 56l6-24h44l6 24M50 32v-6"/><circle cx="50" cy="44" r="7"/><circle cx="32" cy="94" r="11"/><circle cx="68" cy="94" r="11"/><path d="M32 83v22M21 94h22M68 83v22M57 94h22"/><path d="M50 12l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z"/>',
    '<circle cx="50" cy="64" r="16"/><path d="M50 34c4 8 12 4 16 12s10 8 8 18 4 14-6 20-10 10-18 10-10-4-18-10-8-10-6-20 4-10 8-18 12-4 16-12z"/><path d="M44 60v2M56 60v2M46 72c2 3 6 3 8 0M50 66v4M42 18c-6-6-12 4-4 6s18-12 26-8-2 12-8 6"/>',
    '<path d="M36 104c0-44 4-62 16-66 10 6 12 24 12 66zM46 46c4 6 8 6 10 2M24 104V26M64 66l14 2"/><path d="M74 68h12l-2 18h-8zM76 68l4-8 4 8M80 74l2 4h-4z"/>',
    '<circle cx="50" cy="60" r="34"/><circle cx="50" cy="60" r="22"/><circle cx="50" cy="60" r="5"/><path d="M50 26v68M16 60h68M26 36l48 48M74 36L26 84"/>',
    '<path d="M50 22v78M34 100h32M20 38h60M20 38l-10 28h20zM80 38L70 66h20zM10 66a10 8 0 0 0 20 0M70 66a10 8 0 0 0 20 0"/><circle cx="50" cy="18" r="5"/>',
    '<path d="M16 16h68M24 16v88M76 16v88M50 16v30M50 46l12-14M50 46v24M38 60l12 10 12-10"/><circle cx="50" cy="80" r="9"/><path d="M36 82h-6M64 82h6M40 92l-4 5M60 92l4 5M50 94v6"/>',
    '<path d="M50 56v32M50 60C42 34 22 26 14 34s2 28 34 28M50 60c8-26 28-34 36-26s-2 28-34 28M48 66c-18 0-24 10-18 18s16 0 20-14M52 66c18 0 24 10 18 18s-16 0-20-14M50 54l-6-12M50 54l6-12"/><circle cx="28" cy="44" r="3"/><circle cx="72" cy="44" r="3"/>',
    '<path d="M20 34h20l-3 20H23zM30 54v8M60 78h20l-3 20H63zM56 104h28M39 44c16 4 24 16 28 34M37 50c12 4 20 14 24 28"/><path d="M66 20c-8 4-10 12-8 20 8-2 12-10 8-20z"/>',
    '<path d="M32 40C22 32 20 20 24 12c4 10 10 14 16 16M68 40c10-8 12-20 8-28-4 10-10 14-16 16"/><path d="M30 46c0-14 8-20 20-20s20 6 20 20-8 30-20 30-20-16-20-30z"/><path d="M40 44l6 4M60 44l-6 4M42 60c4 4 12 4 16 0"/><path d="M22 104h12M66 104h12M34 98a6 6 0 1 0 0 12M66 98a6 6 0 1 1 0 12M40 104h6M54 104h6"/>',
    '<path d="M32 104l4-60h28l4 60zM32 44l4-10h28l4 10zM44 54h12v12H44zM44 78h12v12H44z"/><path d="M78 10L60 30h12L56 48"/><path d="M36 34c-6-6-2-10 0-14 4 6 8 8 8 14M20 62l-4 6M82 66l4 6M18 84l-4 4M84 88l4 4"/>',
    '<path d="M50 10l6 18 18-6-10 16 16 10-18 3 3 18-15-11-15 11 3-18-18-3 16-10-10-16 18 6z"/><path d="M14 92c10-8 20-8 30 0s26 8 42 0M20 104c10-6 20-6 28 0s22 6 32 0"/><path d="M18 24v6M15 27h6M84 70v6M81 73h6"/>',
    '<path d="M58 12a24 24 0 1 0 14 42 26 26 0 0 1-14-42z"/><path d="M14 104V70h14v34M72 104V70h14v34M14 76h14M72 76h14M36 104c4-14 24-14 14-30M50 104c6-8 12-14 6-28"/><path d="M34 62v5M66 66v5M50 62v5"/>',
    '<circle cx="50" cy="42" r="18"/><path d="M50 8v10M50 66v10M16 42h10M74 42h10M26 18l7 7M67 59l7 7M74 18l-7 7M33 59l-7 7M44 40v2M56 40v2M44 48c3 4 9 4 12 0"/><path d="M16 104c4-14 4-16 10-16s6 8 12 8 6-10 12-10 6 10 12 10 6-8 12-8 6 2 10 16"/>',
    '<path d="M24 24l44 18M20 32l42 20M24 24l-4 8M68 42l8-6 4 26-18-10z"/><path d="M14 104V90h20v14M40 104V90h20v14M66 104V90h20v14"/><circle cx="24" cy="80" r="5"/><circle cx="50" cy="78" r="5"/><circle cx="76" cy="80" r="5"/><path d="M82 28v8M78 32h8"/>',
    '<ellipse cx="50" cy="60" rx="34" ry="46"/><ellipse cx="50" cy="60" rx="28" ry="40"/><circle cx="50" cy="60" r="16"/><path d="M34 60h32M50 44c-8 8-8 24 0 32M50 44c8 8 8 24 0 32"/><path d="M50 26l2 4 5 1-3 3 1 5-5-2-5 2 1-5-3-3 5-1z"/>',
  ];
  const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
  const tarot = (id) => svg('100 120', TAROT[id], 'tarot-line');
  const tarotBack = () => svg('100 160',
    '<g fill="none" stroke="#ffc93c" stroke-width="1.500"><rect x="7" y="7" width="86" height="146" rx="6"/><circle cx="50" cy="80" r="30"/><circle cx="50" cy="80" r="22"/>' +
    Array.from({ length: 12 }, (_, i) => `<path d="M50 50v-14" transform="rotate(${i * 30} 50 80)"/>`).join('') +
    '<path d="M7 34l27-27M66 7l27 27M93 126l-27 27M34 153L7 126"/></g><path d="M57 66a16 16 0 1 0 8 22 14 14 0 0 1-8-22z" fill="#ffc93c"/>', 'tarot-back-art');

  /* 12운성 위치를 보여 주는 고리 */
  const STAGES = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  function stageRing(name) {
    const at = STAGES.indexOf(name);
    const dots = STAGES.map((_, i) => {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const on = i === at;
      return `<circle cx="${(24 + Math.cos(a) * 18).toFixed(1)}" cy="${(24 + Math.sin(a) * 18).toFixed(1)}" r="${on ? 5 : 1.8}" fill="${on ? '#6b4be0' : '#c5bfdc'}"/>`;
    }).join('');
    return svg('48 48', dots, 'stage-ring');
  }

  global.Art = { icon, coin, nature, element, goods, GOODS_NAMES, storefront, tarot, tarotBack, ROMAN, stageRing };
})(typeof window !== 'undefined' ? window : globalThis);
