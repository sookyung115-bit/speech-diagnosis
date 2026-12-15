import { REPORT_ITEMS, WORDS, TYPES } from './questions';

export function scoreTypes(selected) {
  const counts = { OR: 0, OS: 0, IS: 0, IR: 0 };
  for (const id of selected) {
    const w = WORDS[id];
    if (w) counts[w.type] += 1;
  }
  const max = Math.max(...Object.values(counts));
  const top = max > 0 ? TYPES.filter((t) => counts[t] === max) : [];
  return { counts, top };
}

export function scoreReport(report) {
  const total = report.reduce((a, b) => a + b, 0);
  return { total, max: REPORT_ITEMS.length * 5, avg: Math.round((total / REPORT_ITEMS.length) * 10) / 10 };
}

// 서버/클라이언트 공용 입력 검증. 올바르면 정규화된 객체, 아니면 오류 메시지 문자열을 돌려준다.
export function validateSubmission(body) {
  if (!body || typeof body !== 'object') return '잘못된 요청입니다.';
  const name = String(body.name ?? '').trim();
  const group = String(body.group ?? '').trim();
  if (!name) return '이름을 입력해 주세요.';
  if (name.length > 40 || group.length > 60) return '이름 또는 과정명이 너무 깁니다.';
  const report = body.report;
  if (!Array.isArray(report) || report.length !== REPORT_ITEMS.length ||
      !report.every((v) => Number.isInteger(v) && v >= 1 && v <= 5)) {
    return '보고 역량 문항에 모두 응답해 주세요.';
  }
  const sel = body.selected;
  if (!Array.isArray(sel) || !sel.every((v) => Number.isInteger(v) && v >= 0 && v < WORDS.length)) {
    return '스피치 유형 응답이 올바르지 않습니다.';
  }
  const selected = [...new Set(sel)].sort((a, b) => a - b);
  if (selected.length === 0) return '스피치 유형 항목을 1개 이상 선택해 주세요.';
  return { name, group, report, selected };
}
