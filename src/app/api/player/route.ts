import { NextResponse } from "next/server";
import { checkPlayer } from "@/lib/player";
import { rateLimit } from "@/lib/db";
import { dbReady } from "@/lib/env";
import { clientIp } from "@/lib/ip";

export async function GET(req: Request) {
  if (!dbReady()) return NextResponse.json({ error: "The store is not set up yet." }, { status: 503 });
  const q = new URL(req.url).searchParams;
  const edition = q.get("edition");
  if (edition !== "java" && edition !== "bedrock") return NextResponse.json({ error: "Choose Java or Bedrock." }, { status: 400 });
  if (!(await rateLimit(`player:${clientIp(req)}`, 20, 60)))
    return NextResponse.json({ error: "Too many checks. Wait a minute and try again." }, { status: 429 });
  return NextResponse.json(await checkPlayer(edition, q.get("name") ?? ""));
}
