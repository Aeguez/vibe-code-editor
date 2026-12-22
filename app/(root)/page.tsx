import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center px-5 py-10 text-center sm:py-16">
      <h1 className="bg-gradient-to-r from-rose-500 via-red-500 to-pink-500 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-6xl leading-[1.3] dark:from-rose-400 dark:via-red-400 dark:to-pink-400">
        Vibe Code with Intelligence
      </h1>
      <p className="my-6 max-w-2xl text-lg text-gray-600 dark:text-gray-400">
        Start with a template or import a public GitHub repository. Edit code,
        ask AI for help, and see your changes live in the browser.
      </p>
      <Button
        render={<Link href="/dashboard" />}
        nativeButton={false}
        variant="brand"
        size="lg"
      >
        Get Started
        <ArrowUpRight className="size-4" />
      </Button>
      <Image
        src="/hero.svg"
        alt=""
        height={500}
        width={500}
        className="mt-10"
      />
    </div>
  );
}
