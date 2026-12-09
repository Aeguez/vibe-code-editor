import Link from "next/link";
import Image from "next/image";
import { cacheLife } from "next/cache";

async function getCopyrightYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function Footer() {
  const copyrightYear = await getCopyrightYear();
  const socialLinks = [
    {
      href: "#",
      icon: (
        <Image src="/github.svg" alt="GitHub" width={20} height={20} className="dark:invert" />
      ),
    },
  ];

  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 flex flex-col items-center space-y-6 text-center">
        {/* Social Links */}
        <div className="flex gap-4">
          {socialLinks.map((link, index) => (
            <Link
              key={index}
              href={link.href || "#"}
              target="_blank"
              rel="noopener noreferrer"
            >
              {link.icon}
            </Link>
          ))}
        </div>

        {/* Copyright Notice */}
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          &copy; {copyrightYear} Codesnippet. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
