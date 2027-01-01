"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-5 py-20">
      <h1 className="text-2xl font-bold">Something went wrong on this page</h1>
      <p className="mt-2 text-soft">Your last brief is still saved in this browser.</p>
      <button onClick={reset} className="mt-5 rounded-lg bg-teal px-5 py-2.5 font-semibold text-white">
        Load it again
      </button>
    </main>
  );
}
