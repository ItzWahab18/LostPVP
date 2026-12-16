import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { plugin } from "@/lib/tebex";
import { date } from "@/lib/format";
import { Head, Empty } from "../ui";
export default async function Page() {
  await requireAdmin();
  const [servers, events, logs] = await Promise.all([
    Promise.all(env.gameSecrets.map((key) => plugin("/queue", {}, key).then((r) => ({ players: (r.players ?? []) as { id: number; name: string }[], error: "" }), (e: Error) => ({ players: [], error: e.message })))),
    db().from("webhook_events").select("*").order("received_at", { ascending: false }).limit(50),
    db().from("admin_log").select("*").eq("action", "redeliver").order("id", { ascending: false }).limit(50),
  ]);
  return (<>
    <Head title="Deliveries" />
    <h2 className="mb-3 text-xl text-gold">Waiting for delivery</h2>
    <p className="mb-3 text-sm text-muted">Read live from Tebex. A player stays listed until the Tebex plugin on your server has run their commands.</p>
    {!servers.length && <Empty>Add TEBEX_GAME_SECRET to see the delivery queue.</Empty>}
    <div className="space-y-2">{servers.map((s, i) => <div key={i} className="panel p-4 text-sm"><strong>Server {i + 1}</strong>
      {s.error ? <p className="mt-2 text-ink">Couldn't reach Tebex: {s.error}</p> : s.players.length ? <ul className="mt-2 space-y-1">{s.players.map((p) => <li key={p.id}>{p.name}</li>)}</ul> : <p className="mt-2 text-muted">Nothing is waiting.</p>}</div>)}</div>
    <h2 className="mb-3 mt-10 text-xl text-gold">Re-deliveries</h2>
    {logs.data?.length ? <ul className="panel divide-y divide-edge text-sm">{logs.data.map((l) => <li key={l.id} className="p-3"><span className={l.ok ? "text-gold" : "text-ink"}>{l.ok ? "Queued" : "Failed"}</span> {l.detail} <span className="text-muted">by {l.actor}, {date(l.created_at)}</span></li>)}</ul> : <Empty>No manual re-deliveries yet.</Empty>}
    <h2 className="mb-3 mt-10 text-xl text-gold">Payment events received</h2>
    {events.data?.length ? <ul className="panel divide-y divide-edge text-sm">{events.data.map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-2 p-3"><span>{e.type} <span className="text-muted">{e.transaction_id}</span></span><span className="text-muted">{date(e.received_at)}</span></li>)}</ul> : <Empty>No webhooks received yet.</Empty>}
  </>);
}
