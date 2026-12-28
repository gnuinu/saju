/* ============================================================
 * store.js — 엽전(코인)·과금·광고 스캐폴딩
 *  - 엽전: 앱 내 재화 (localStorage)
 *  - 진열 알바: 넘어진 상품을 세우면 엽전 지급
 *  - 광고, 결제: 화면에는 내놓지 않음. 나중에 붙일 자리만 아래에 남겨 둠
 * ============================================================ */
(function (global) {
  'use strict';

  const LS = {
    profile: 'saju_profile_v1',
    coins: 'saju_coins_v1',
    state: 'saju_state_v1',
  };

  const PRICES = {
    weekly: 10,      // 주간 운세 (주 단위 잠금 해제)
    goodDays: 15,    // 좋은 날 달력 (한 달마다)
    deepReport: 20,  // 심층분석 (영구 해제)
    tarotExtra: 5,   // 타로 추가 뽑기
    match: 30,       // 궁합 상세 풀이 (상대별 영구 해제)
  };

  const REWARDS = {
    signup: 30,      // 최초 가입 보너스
    attendance: 5,   // 일일 출석
    work: 3,         // 진열 알바 1회
    stampCard: 10,   // 도장 열 개를 채웠을 때
  };

  const WORK_DAILY_LIMIT = 3;
  const STAMPS = 10;

  /* ---------- 결제 상품 정의 (스토어 연동 준비용) ---------- */
  const IAP_PACKAGES = [
    { id: 'coin_100', coins: 100, price: '₩1,500', bonus: '' },
    { id: 'coin_330', coins: 330, price: '₩4,400', bonus: '+10% 보너스' },
    { id: 'coin_700', coins: 700, price: '₩8,800', bonus: '+17% 보너스' },
    { id: 'sub_month', coins: null, price: '₩3,900/월', bonus: '정기권: 주간운세·심층풀이·타로 무제한', sub: true },
  ];

  /* ---------- 저장/불러오기 ---------- */
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* 저장 실패 무시 */ }
  }

  function getProfile() { return loadJSON(LS.profile, null); }
  function saveProfile(p) { saveJSON(LS.profile, p); }
  function clearProfile() { localStorage.removeItem(LS.profile); }

  function getCoins() {
    const c = loadJSON(LS.coins, null);
    return c === null ? null : c.amount;
  }
  function initCoins() {
    if (loadJSON(LS.coins, null) === null) {
      saveJSON(LS.coins, { amount: REWARDS.signup });
      return true; // 가입 보너스 지급됨
    }
    return false;
  }
  function addCoins(n) {
    const cur = getCoins() || 0;
    saveJSON(LS.coins, { amount: cur + n });
    return cur + n;
  }
  function spendCoins(n) {
    const cur = getCoins() || 0;
    if (cur < n) return false;
    saveJSON(LS.coins, { amount: cur - n });
    return true;
  }

  /* ---------- 일일/영구 상태 ---------- */
  function getState() { return loadJSON(LS.state, {}); }
  function setState(patch) {
    const s = Object.assign(getState(), patch);
    saveJSON(LS.state, s);
    return s;
  }

  // 출석
  function stampCount() { return getState().stamps || 0; }
  function canAttend(todayKey) { return getState().attendDate !== todayKey; }
  function attend(todayKey) {
    if (!canAttend(todayKey)) return false;
    const n = stampCount() + 1;
    setState({ attendDate: todayKey, stamps: n });
    addCoins(REWARDS.attendance + (n % STAMPS === 0 ? REWARDS.stampCard : 0));
    return true;
  }

  // 진열 알바 횟수 (예전 '광고 보기' 횟수와 같은 칸을 씁니다)
  function workCountToday(todayKey) {
    const s = getState();
    return s.adDate === todayKey ? (s.adCount || 0) : 0;
  }
  function canWork(todayKey) { return workCountToday(todayKey) < WORK_DAILY_LIMIT; }
  function recordWork(todayKey) {
    const cnt = workCountToday(todayKey) + 1;
    setState({ adDate: todayKey, adCount: cnt });
    addCoins(REWARDS.work);
    return cnt;
  }

  // 주간 운세 잠금
  function isWeeklyUnlocked(weekKey) { return getState().weeklyKey === weekKey; }
  function unlockWeekly(weekKey) {
    if (!spendCoins(PRICES.weekly)) return false;
    setState({ weeklyKey: weekKey });
    return true;
  }

  // 좋은 날 달력 (한 달마다). 지난달 것은 다시 볼 일이 없어 최근 것만 남긴다
  function isMonthUnlocked(key) { return (getState().monthKeys || []).indexOf(key) !== -1; }
  function unlockMonth(key) {
    if (isMonthUnlocked(key)) return true;
    if (!spendCoins(PRICES.goodDays)) return false;
    setState({ monthKeys: (getState().monthKeys || []).concat(key).slice(-6) });
    return true;
  }

  // 심층분석 (생일마다 영구). oldSig 는 예전 '심층 사주 리포트'를 산 손님을 위한 것
  function isDeepUnlocked(sig, oldSig) {
    const s = getState();
    return (s.deepSigs || []).indexOf(sig) !== -1 || (!!oldSig && s.deepSig === oldSig);
  }
  function unlockDeep(sig) {
    if (isDeepUnlocked(sig)) return true;
    if (!spendCoins(PRICES.deepReport)) return false;
    setState({ deepSigs: (getState().deepSigs || []).concat(sig) });
    return true;
  }

  // 궁합 상세 풀이 (상대 한 명당 영구 해제)
  function isMatchUnlocked(sig) {
    const list = getState().matchSigs || [];
    return list.indexOf(sig) !== -1;
  }
  function unlockMatch(sig) {
    if (isMatchUnlocked(sig)) return true;
    if (!spendCoins(PRICES.match)) return false;
    const list = getState().matchSigs || [];
    list.push(sig);
    setState({ matchSigs: list });
    return true;
  }
  // 마지막으로 본 상대 (다시 열었을 때 이어 보기)
  function getLastPartner() { return getState().lastPartner || null; }
  function saveLastPartner(p) { setState({ lastPartner: p }); }

  // 타로: 무료 1장/일 + 추가 뽑기
  function tarotDrawsToday(todayKey) {
    const s = getState();
    return s.tarotDate === todayKey ? (s.tarotCount || 0) : 0;
  }
  function recordTarotDraw(todayKey) {
    const cnt = tarotDrawsToday(todayKey) + 1;
    setState({ tarotDate: todayKey, tarotCount: cnt });
    return cnt;
  }
  function payTarotExtra() { return spendCoins(PRICES.tarotExtra); }

  /* ---------- 광고 SDK 연동 지점 ----------
   * 실제 서비스 시 이 함수를 AdMob/AdFit 등 SDK 호출로 교체하세요.
   * onComplete()는 광고 시청 완료 콜백에서 호출해야 합니다. */
  function showRewardedAd(onComplete, onCancel) {
    // === AD SDK PLACEHOLDER ===
    // 예: admob.rewarded.show().then(onComplete).catch(onCancel)
    if (global.AdPlaceholder) {
      global.AdPlaceholder(onComplete, onCancel);
    } else {
      onComplete();
    }
  }

  /* ---------- 결제 연동 지점 ----------
   * 실제 서비스 시 인앱결제(IAP) 또는 PG 결제 모듈로 교체하세요. */
  function purchasePackage(pkgId, onSuccess, onFail) {
    // === PAYMENT PLACEHOLDER ===
    // 예: iap.purchase(pkgId).then(onSuccess).catch(onFail)
    onFail && onFail('아직 준비 중인 상품이에요. 곧 입고됩니다! 🙏');
  }

  global.Store = {
    PRICES, REWARDS, WORK_DAILY_LIMIT, STAMPS, IAP_PACKAGES,
    getProfile, saveProfile, clearProfile,
    getCoins, initCoins, addCoins, spendCoins,
    getState, setState,
    canAttend, attend, stampCount,
    workCountToday, canWork, recordWork,
    isWeeklyUnlocked, unlockWeekly,
    isMonthUnlocked, unlockMonth,
    isDeepUnlocked, unlockDeep,
    isMatchUnlocked, unlockMatch, getLastPartner, saveLastPartner,
    tarotDrawsToday, recordTarotDraw, payTarotExtra,
    showRewardedAd, purchasePackage,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.Store;
})(typeof window !== 'undefined' ? window : globalThis);
