import { isIP } from "node:net";
export function clientIp(req: Request) {
  const v = (req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0] || "").trim();
  return isIP(v) ? v : null;
}
