import { randomUUID } from "node:crypto";
import NextAuth from "next-auth";
import type { Adapter } from "next-auth/adapters";
import GitHub from "next-auth/providers/github";

import { db } from "./lib/db";

function findUser(id: string) {
  return db.orm.User.where({ id }).first();
}

type DatabaseUser = NonNullable<Awaited<ReturnType<typeof findUser>>>;

function toAdapterUser({ id, email, name, image }: DatabaseUser) {
  return { id, email, name, image, emailVerified: null };
}

const adapter = {
  async createUser({ email, name, image }) {
    if (!email) throw new Error("GitHub did not return an email address.");

    const user = await db.orm.User.create({
      id: randomUUID(),
      email,
      name: name ?? null,
      image: image ?? null,
      role: "USER",
    });
    return toAdapterUser(user);
  },
  async getUser(id) {
    const user = await findUser(id);
    return user ? toAdapterUser(user) : null;
  },
  async getUserByEmail(email) {
    const user = await db.orm.User.where({ email }).first();
    return user ? toAdapterUser(user) : null;
  },
  async getUserByAccount({ provider, providerAccountId }) {
    const account = await db.orm.Account.where({ provider, providerAccountId }).first();
    const user = account ? await findUser(account.userId) : null;
    return user ? toAdapterUser(user) : null;
  },
  async linkAccount(account) {
    await db.orm.Account.create({
      id: randomUUID(),
      userId: account.userId,
      type: account.type,
      provider: account.provider,
      providerAccountId: account.providerAccountId,
      refreshToken: account.refresh_token ?? null,
      accessToken: account.access_token ?? null,
      expiresAt: account.expires_at ?? null,
      tokenType: account.token_type ?? null,
      scope: account.scope ?? null,
      idToken: account.id_token ?? null,
      sessionState: typeof account.session_state === "string" ? account.session_state : null,
    });
  },
} satisfies Adapter;

export const { auth, handlers, signIn, signOut } = NextAuth({
  providers: [GitHub],
  adapter,
  pages: { signIn: "/auth/sign-in" },
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token }) {
      if (!token.sub) return null;

      const user = await findUser(token.sub);
      if (!user) return null;

      return { ...token, name: user.name, email: user.email, role: user.role };
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      if (typeof token.role === "string" && db.enums.UserRole.has(token.role)) {
        session.user.role = token.role;
      }
      return session;
    },
  },
});
