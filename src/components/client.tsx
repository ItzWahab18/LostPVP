"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Check, Copy } from "lucide-react";

export function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (now === null) return <span>…</span>;
  const s = Math.max(0, Math.floor((Date.parse(to) - now) / 1000));
  if (!s) return <span>moments</span>;
  const d = Math.floor(s / 86400), p = (n: number) => String(n).padStart(2, "0");
  return <span className="tabular-nums">{d > 0 && `${d}d `}{p(Math.floor(s / 3600) % 24)}:{p(Math.floor(s / 60) % 60)}:{p(s % 60)}</span>;
}
export function CopyIp({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button className="btn-ghost" onClick={async () => { try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1800); } catch {} }}>
      {done ? <Check size={17} className="text-gold" /> : <Copy size={17} />}
      <span className="text-muted">{label}</span><span>{done ? "Copied" : value}</span>
    </button>
  );
}
export function AutoRefresh({ seconds }: { seconds: number }) {
  const r = useRouter();
  useEffect(() => { const t = setInterval(() => r.refresh(), seconds * 1000); return () => clearInterval(t); }, [r, seconds]);
  return null;
}
export function Submit({ children, className = "btn", confirm }: { children: React.ReactNode; className?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>{pending ? "Working…" : children}</button>;
}
