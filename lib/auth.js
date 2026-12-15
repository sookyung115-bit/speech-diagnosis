import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

export const COOKIE = 'admin_session';

function expected() {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return null;
  return createHmac('sha256', pw).update('speech-admin-v1').digest('hex');
}

function safeEq(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkPassword(input) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || typeof input !== 'string') return false;
  const h = (s) => createHmac('sha256', 'cmp').update(s).digest();
  return timingSafeEqual(h(input), h(pw));
}

export function sessionValue() { return expected(); }

export async function isAdmin() {
  const exp = expected();
  if (!exp) return false;
  const v = (await cookies()).get(COOKIE)?.value;
  return !!v && safeEq(v, exp);
}
