import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-5 py-20">
      <h1 className="text-2xl font-bold">This page does not exist</h1>
      <Link href="/" className="mt-4 inline-block font-semibold text-teal underline">
        Go to BriefReady
      </Link>
    </main>
  );
}
