import { getOwner } from '../auth';
export async function isTicOwner() { return Boolean(await getOwner()); }
export function sameOrigin(request: Request) {
  const expected = process.env.NEXTAUTH_URL ? new URL(process.env.NEXTAUTH_URL).origin : new URL(request.url).origin;
  return request.headers.get('origin') === expected;
}
