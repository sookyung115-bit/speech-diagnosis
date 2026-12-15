import { isAdmin } from '@/lib/auth';
import { listResponses, deleteResponse } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  try {
    return Response.json({ responses: await listResponses() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e.message || '불러오기 실패' }, { status: 500 });
  }
}

export async function DELETE(req) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const id = new URL(req.url).searchParams.get('id') || '';
  try { await deleteResponse(id); } catch { return Response.json({ error: '삭제 실패' }, { status: 400 }); }
  return Response.json({ ok: true });
}
