import { cookies } from 'next/headers';
import { COOKIE, verifyToken } from './auth';

export async function currentUser() {
  const store = await cookies();
  return verifyToken(store.get(COOKIE)?.value);
}
