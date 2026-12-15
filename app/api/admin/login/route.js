import { cookies } from 'next/headers';
import { checkPassword, sessionValue, COOKIE } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(req) {
  if (!process.env.ADMIN_PASSWORD) {
    return Response.json({ error: '서버에 ADMIN_PASSWORD가 설정되지 않았습니다.' }, { status: 500 });
  }
  let pw = '';
  try { pw = (await req.json()).password; } catch {}
  if (!checkPassword(pw)) {
    await new Promise((r) => setTimeout(r, 800));
    return Response.json({ error: '비밀번호가 올바르지 않습니다.' }, { status: 401 });
  }
  (await cookies()).set(COOKIE, sessionValue(), {
    httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production',
    path: '/', maxAge: 60 * 60 * 12,
  });
  return Response.json({ ok: true });
}
