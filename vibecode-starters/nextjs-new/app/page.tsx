"use client";

import { useState } from "react";

export default function Home() {
  const [count, setCount] = useState(0);
  return (
    <main className="grid min-h-screen place-items-center bg-slate-950 p-5 text-white">
      <section className="w-full max-w-sm rounded-3xl border border-slate-700 bg-slate-900 p-8 text-center">
        <h1 className="text-2xl font-semibold">Next.js counter</h1>
        <p className="mt-2 text-sm text-slate-400">
          Edit app/page.tsx to get started.
        </p>
        <output className="block py-8 text-6xl tabular-nums">{count}</output>
        <div className="flex justify-center gap-3">
          <button aria-label="Decrease" onClick={() => setCount((n) => n - 1)}>
            −
          </button>
          <button onClick={() => setCount(0)}>Reset</button>
          <button aria-label="Increase" onClick={() => setCount((n) => n + 1)}>
            +
          </button>
        </div>
      </section>
    </main>
  );
}
