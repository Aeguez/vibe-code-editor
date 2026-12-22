import Link from "next/link";
import type { ReactNode } from "react";

export function PolicyPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto my-10 max-w-2xl rounded-xl border bg-background p-6 leading-7 sm:p-10 [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold">
      <Link href="/" className="text-sm underline">
        Back to home
      </Link>
      <h1 className="mt-6 mb-4 text-3xl font-bold">{title}</h1>
      {children}
      <Link href="/auth/sign-in" className="mt-8 inline-block underline">
        Return to sign in
      </Link>
    </article>
  );
}
