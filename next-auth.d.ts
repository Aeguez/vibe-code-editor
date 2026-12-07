import type { DefaultSession } from "next-auth";
import type { db } from "./lib/db";

type UserRole = (typeof db.enums.UserRole.members)[keyof typeof db.enums.UserRole.members];

export type ExtendedUser = DefaultSession["user"] & {
  role?: UserRole;
};

declare module "next-auth" {
  interface Session {
    user: ExtendedUser;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: UserRole;
  }
}
