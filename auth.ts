import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { getServerSession } from 'next-auth';
import { database } from './db';
import { seal } from './lib/secrets';
import {ownerEmail} from './lib/identity';
export {ownerEmail} from './lib/identity';
export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: 'jwt', maxAge: 60 * 60 * 12 },
  pages: { signIn: '/connexion', error: '/connexion' },
  providers: [GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID || '', clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    authorization: { params: { scope: 'openid email profile https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.compose', access_type: 'offline', prompt: 'consent select_account' } },
  })],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== 'google' || !profile || !('email_verified' in profile) || !profile.email_verified || profile.email?.toLowerCase() !== ownerEmail()) return false;
      if (!account.access_token) return false;
      const now = new Date().toISOString();
      await database.prepare(`INSERT INTO oauth_accounts (email,access_token,refresh_token,expires_at,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET access_token=excluded.access_token,refresh_token=COALESCE(excluded.refresh_token,oauth_accounts.refresh_token),expires_at=excluded.expires_at,updated_at=excluded.updated_at`).bind(ownerEmail(),seal(account.access_token),account.refresh_token ? seal(account.refresh_token) : null,account.expires_at || 0,now).run();
      return true;
    },
    async jwt({ token }) { return token; },
    async session({ session }) { return { ...session, user: { name: session.user?.name, email: session.user?.email } }; },
  },
};
export async function getOwner() {
  const session = await getServerSession(authOptions);
  return session?.user?.email?.toLowerCase() === ownerEmail() ? session.user : null;
}
