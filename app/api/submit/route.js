import { randomUUID } from 'crypto';
import { validateSubmission, scoreTypes, scoreReport } from '@/lib/score';
import { saveResponse } from '@/lib/store';

export const runtime = 'nodejs';

export async function POST(req) {
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: '잘못된 요청입니다.' }, { status: 400 }); }
  const v = validateSubmission(body);
  if (typeof v === 'string') return Response.json({ error: v }, { status: 400 });
  const createdAt = new Date().toISOString();
  const id = `${createdAt.replace(/[-:.TZ]/g, '').slice(0, 14)}-${randomUUID().slice(0, 8)}`;
  const record = { id, createdAt, ...v, types: scoreTypes(v.selected), reportScore: scoreReport(v.report) };
  try {
    await saveResponse(record);
  } catch (e) {
    console.error(e);
    return Response.json({ error: '저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
  }
  return Response.json({ ok: true, id });
}
