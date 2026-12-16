"use client";
export default function Err({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-3xl text-ink">This page didn't load</h1>
      <p className="mt-3 text-muted">Something failed on our side. If you were paying, check your order history before trying again.</p>
      <button className="btn mt-8" onClick={reset}>Try again</button>
    </div>
  );
}
