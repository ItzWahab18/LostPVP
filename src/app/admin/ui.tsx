export type Flash = Promise<{ ok?: string; error?: string; [k: string]: string | undefined }>;
export async function Head({ title, q, children }: { title: string; q?: Flash; children?: React.ReactNode }) {
  const f = q ? await q : {};
  return (<>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">{title}</h1>{children}</div>
    {f.ok && <p role="status" className="panel mb-5 break-words p-3 text-sm text-gold">{f.ok}</p>}
    {f.error && <p role="alert" className="mb-5 break-words rounded bg-[#3a0b05] p-3 text-sm">{f.error}</p>}
  </>);
}
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="panel p-8 text-center text-sm text-muted">{children}</p>;
export function OrderRows({ orders }: { orders: any[] }) {
  return (
    <div className="panel overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
      <thead className="text-muted"><tr>{["Date", "Player", "Items", "Amount", "Status", ""].map((h, i) => <th key={i} className="p-3 font-medium">{h}</th>)}</tr></thead>
      <tbody>{orders.map((o) => <tr key={o.id} className="border-t border-edge">
        <td className="p-3">{new Date(o.created_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</td><td className="p-3">{o.player ?? "Unknown"}</td>
        <td className="max-w-56 truncate p-3">{o.items.map((i: any) => i.name).join(", ")}</td><td className="p-3 tabular-nums">{o.amount != null ? `${o.amount} ${o.currency}` : ""}</td>
        <td className="p-3">{o.status}</td><td className="p-3"><a className="link" href={`/admin/orders/${o.id}`}>Open</a></td>
      </tr>)}</tbody>
    </table></div>
  );
}
