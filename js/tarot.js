/* ============================================================
 * tarot.js — 메이저 아르카나 22장 데이터 + 뽑기 로직
 * ============================================================ */
(function (global) {
  'use strict';

  const CARDS = [
    { id: 0, name: '광대', en: 'The Fool', emoji: '🃏', keywords: ['새 출발', '자유', '순수'], upright: '새로운 여정이 시작됩니다. 계산보다 설렘을 따라가도 좋은 날, 실패를 두려워하지 않는 마음이 최고의 무기입니다.', reversed: '무모함과 준비 부족을 경고합니다. 뛰어들기 전에 신발끈만 다시 묶고 가세요.', advice: '가벼운 발걸음으로 시작하되 지갑과 일정은 챙기기.' },
    { id: 1, name: '마법사', en: 'The Magician', emoji: '🪄', keywords: ['재능', '실행', '집중'], upright: '당신에게 필요한 도구는 이미 손안에 있습니다. 미뤄 둔 일을 시작하면 놀라운 집중력이 발휘됩니다.', reversed: '재능을 흩뿌리기만 하고 마무리를 못 하는 상태. 오늘은 한 가지에만 집중하세요.', advice: '할 일 목록에서 딱 하나를 골라 끝까지.' },
    { id: 2, name: '여사제', en: 'The High Priestess', emoji: '🌙', keywords: ['직관', '비밀', '내면'], upright: '논리보다 직감이 정확한 날입니다. 마음속 목소리가 이미 답을 알고 있습니다.', reversed: '감을 무시하고 남의 말에 휘둘리기 쉬운 날. 결정 전 혼자만의 10분을 가지세요.', advice: '중요한 이야기는 아직 꺼내지 말고 아껴 두기.' },
    { id: 3, name: '여황제', en: 'The Empress', emoji: '👑', keywords: ['풍요', '돌봄', '결실'], upright: '풍요와 결실의 기운이 감쌉니다. 베푼 만큼 돌아오고, 정성 들인 일이 꽃을 피웁니다.', reversed: '자신을 돌보는 일을 미루고 있진 않나요? 남보다 나부터 챙겨야 할 때입니다.', advice: '나에게 맛있는 한 끼 선물하기.' },
    { id: 4, name: '황제', en: 'The Emperor', emoji: '🏛️', keywords: ['질서', '책임', '주도권'], upright: '주도권을 잡고 체계를 세우면 성과가 따라옵니다. 어른스러운 결단이 존경을 부릅니다.', reversed: '고집과 통제욕이 관계를 경직시킬 수 있어요. 오늘은 한 발 물러나 들어 보세요.', advice: '계획표를 세우면 운이 두 배가 되는 날.' },
    { id: 5, name: '교황', en: 'The Hierophant', emoji: '🕊️', keywords: ['조언', '전통', '배움'], upright: '믿을 만한 조언자가 나타나는 날입니다. 정석대로 가는 길이 결국 가장 빠릅니다.', reversed: '관습이 답답하게 느껴지는 날. 다만 규칙을 깨기 전에 이유를 먼저 이해하세요.', advice: '선배나 경험자에게 밥 한번 사면서 물어보기.' },
    { id: 6, name: '연인', en: 'The Lovers', emoji: '💞', keywords: ['사랑', '선택', '조화'], upright: '마음이 통하는 인연의 기운이 강한 날입니다. 중요한 선택 앞에서는 마음이 가는 쪽이 답입니다.', reversed: '갈팡질팡하다 둘 다 놓칠 수 있어요. 선택의 기준을 하나만 정하세요.', advice: '좋아하는 마음은 오늘 표현해도 좋습니다.' },
    { id: 7, name: '전차', en: 'The Chariot', emoji: '🏇', keywords: ['전진', '승리', '추진력'], upright: '망설임을 이기고 달리면 승리하는 날입니다. 속도가 곧 실력이 되는 흐름입니다.', reversed: '방향 없는 폭주를 경고합니다. 액셀보다 핸들이 중요한 하루입니다.', advice: '오늘 안에 끝낼 일 하나를 정해 돌파하기.' },
    { id: 8, name: '힘', en: 'Strength', emoji: '🦁', keywords: ['용기', '인내', '부드러운 힘'], upright: '부드러움이 강함을 이기는 날입니다. 화내지 않고 웃으며 버티는 사람이 결국 이깁니다.', reversed: '자신감이 흔들리는 날. 남과 비교하는 순간 힘이 빠진다는 걸 기억하세요.', advice: '욱하는 순간 3초만 세면 오늘의 승자.' },
    { id: 9, name: '은둔자', en: 'The Hermit', emoji: '🏮', keywords: ['성찰', '고독', '탐구'], upright: '혼자만의 시간이 가장 생산적인 날입니다. 조용히 파고들면 답이 보입니다.', reversed: '고립이 길어지고 있진 않나요? 오늘은 딱 한 명에게 먼저 연락해 보세요.', advice: '알림을 끄고 몰입하는 1시간 만들기.' },
    { id: 10, name: '운명의 수레바퀴', en: 'Wheel of Fortune', emoji: '🎡', keywords: ['전환점', '기회', '흐름'], upright: '운의 흐름이 바뀌는 전환점입니다. 우연처럼 보이는 기회를 놓치지 마세요.', reversed: '일이 꼬이는 듯해도 수레바퀴는 다시 돕니다. 지금은 버티는 구간입니다.', advice: '평소와 다른 길, 다른 메뉴를 시도해 보기.' },
    { id: 11, name: '정의', en: 'Justice', emoji: '⚖️', keywords: ['균형', '공정', '결정'], upright: '공정함이 보상받는 날입니다. 계약·약속·정산은 오늘 처리하면 깔끔하게 풀립니다.', reversed: '한쪽으로 기운 판단을 경고합니다. 내가 유리하게만 해석하고 있지 않은지 점검하세요.', advice: '주고받은 것을 정산하고 정리하기.' },
    { id: 12, name: '매달린 사람', en: 'The Hanged Man', emoji: '🙃', keywords: ['관점 전환', '기다림', '헌신'], upright: '거꾸로 보면 답이 보이는 날입니다. 멈춤은 후퇴가 아니라 다르게 보는 시간입니다.', reversed: '희생만 하다 지치고 있진 않나요? 의미 없는 버티기라면 내려와도 됩니다.', advice: '문제를 상대방 입장에서 딱 한 번 다시 보기.' },
    { id: 13, name: '죽음', en: 'Death', emoji: '🦋', keywords: ['끝과 시작', '변화', '정리'], upright: '무언가 끝나야 새것이 옵니다. 미련을 정리하면 놀랍도록 홀가분해지는 날입니다.', reversed: '끝내야 할 것을 붙잡고 있어 새 운이 못 들어오고 있어요. 오늘 하나만 비워 보세요.', advice: '안 쓰는 물건·앱·관계 하나 정리하기.' },
    { id: 14, name: '절제', en: 'Temperance', emoji: '🍶', keywords: ['조화', '중용', '회복'], upright: '균형이 최고의 운을 만드는 날입니다. 과하지도 모자라지도 않게, 몸과 마음이 회복됩니다.', reversed: '한쪽으로 치우친 생활을 경고합니다. 일과 휴식의 비율을 다시 맞추세요.', advice: '커피 한 잔 줄이고 물 한 잔 더하기.' },
    { id: 15, name: '악마', en: 'The Devil', emoji: '😈', keywords: ['유혹', '집착', '중독'], upright: '달콤한 유혹이 강해지는 날입니다. 나를 묶는 사슬은 사실 내가 쥐고 있음을 기억하세요.', reversed: '얽매였던 것에서 벗어날 힘이 생깁니다. 끊고 싶던 습관에 도전할 최적기입니다.', advice: '"딱 한 번만"이라는 속삭임을 조심하기.' },
    { id: 16, name: '탑', en: 'The Tower', emoji: '🗼', keywords: ['돌발 변화', '충격', '재건'], upright: '예상 밖의 변수가 생길 수 있는 날입니다. 무너진 자리가 더 튼튼한 기초가 됩니다.', reversed: '큰 위기는 피했지만 균열은 남아 있어요. 미루던 문제를 스스로 손보면 전화위복입니다.', advice: '중요 파일 백업, 약속 재확인. 오늘은 더블 체크가 부적입니다.' },
    { id: 17, name: '별', en: 'The Star', emoji: '⭐', keywords: ['희망', '치유', '영감'], upright: '희망의 별이 뜨는 날입니다. 오래 바라던 일에 반짝이는 신호가 도착합니다.', reversed: '희망이 흐려 보여도 별은 구름 뒤에 있습니다. 작은 좋은 일을 세어 보면 다시 보입니다.', advice: '소원 하나를 구체적인 문장으로 적어 두기.' },
    { id: 18, name: '달', en: 'The Moon', emoji: '🌕', keywords: ['불안', '무의식', '모호함'], upright: '안개 속을 걷는 듯 모호한 날입니다. 확실해질 때까지 결정을 미루는 것도 실력입니다.', reversed: '안개가 걷히며 진실이 드러납니다. 막연했던 불안의 정체를 마주할 용기가 생깁니다.', advice: '소문과 사실을 구분하기. 확인 전에는 전달 금지.' },
    { id: 19, name: '태양', en: 'The Sun', emoji: '🌞', keywords: ['성공', '활력', '기쁨'], upright: '가장 밝은 카드가 나왔습니다! 자신감 있게 드러낼수록 인정과 기쁨이 커지는 날입니다.', reversed: '구름 낀 태양이지만 빛은 여전합니다. 스스로를 과소평가하지만 않으면 충분히 빛납니다.', advice: '햇볕 아래 10분 산책으로 운 충전하기.' },
    { id: 20, name: '심판', en: 'Judgement', emoji: '🎺', keywords: ['부활', '평가', '소명'], upright: '과거의 노력이 재평가받는 날입니다. 미뤄 둔 연락, 묻어 둔 꿈이 다시 깨어납니다.', reversed: '스스로에게 너무 가혹한 판결을 내리고 있진 않나요? 과거는 참고자료일 뿐입니다.', advice: '예전에 멈춘 일 하나를 다시 꺼내 보기.' },
    { id: 21, name: '세계', en: 'The World', emoji: '🌍', keywords: ['완성', '성취', '통합'], upright: '하나의 사이클이 완성되는 날입니다. 마무리 짓는 일마다 박수가 따르고, 다음 무대가 열립니다.', reversed: '마지막 한 조각이 부족해 완성이 미뤄지고 있어요. 디테일 하나만 채우면 끝납니다.', advice: '끝낸 일은 스스로 축하해 주기. 보상도 운입니다.' },
  ];

  /* 날짜+시드 기반 카드 뽑기 (n번째 뽑기마다 다른 카드) */
  function drawCard(seedStr) {
    const rng = global.Saju.seededRng(seedStr);
    const idx = Math.floor(rng() * CARDS.length);
    const reversed = rng() < 0.35;
    return { card: CARDS[idx], reversed };
  }

  global.I18n.over('Tarot', { CARDS });
  global.Tarot = { CARDS, drawCard };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.Tarot;
})(typeof window !== 'undefined' ? window : globalThis);
