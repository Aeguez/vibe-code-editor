import Link from "next/link";

import { cacheLife } from "next/cache";

async function getCopyrightYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function Footer() {
  const copyrightYear = await getCopyrightYear();
  return (
    <footer className="relative border-t py-8 text-center text-sm text-muted-foreground">
      <nav
        aria-label="Footer"
        className="mb-4 flex flex-wrap justify-center gap-5"
      >
        <Link href="/terms" className="hover:underline">
          Terms of Service
        </Link>
        <Link href="/privacy" className="hover:underline">
          Privacy Policy
        </Link>
        <a
          href="https://github.com/Aeguez/vibe-code-editor"
          className="hover:underline"
        >
          GitHub
        </a>
      </nav>
      <p>&copy; {copyrightYear} VibeCode Editor</p>
    </footer>
  );
}
