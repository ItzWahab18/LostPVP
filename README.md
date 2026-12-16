# LOSTPVP Store

Next.js 15 + Supabase (database, logins) + Tebex (UPI/INR payments, in-game delivery). Hosted on Vercel.

```
Player ──> LOSTPVP site ──> Tebex checkout (UPI, cards…)
                                  │  payment confirmed
                 signed webhook   ├──────────────────────> site: order = paid
                                  └──────────────────────> Tebex command queue
                                                              │
                               Tebex plugin on Velocity / backends runs the commands
```

The site never sees card or UPI details and never runs commands on your server itself.

## What has and hasn't been tested

Tested before handoff: production build and type check, public pages on desktop/tablet/mobile widths,
webhook signature checks (valid ping accepted; unsigned, wrong-key and tampered requests rejected),
logged-out visitors being sent away from `/admin`, no server secrets in the browser bundle.

**Not yet tested:** `supabase/schema.sql` on a real database, sign-up/login, tickets, admin actions,
and anything that talks to a live Tebex store or Minecraft server. The Tebex code is written against
their current docs but has not made a real API call. **Do not take real customers until you have
completed step 7.**

## Setup

### 1. Supabase (database and logins)
1. Create a project at supabase.com. Mumbai (`ap-south-1`) is the closest region for Indian players.
2. SQL Editor > paste all of `supabase/schema.sql` > Run.
3. Authentication > URL Configuration: set **Site URL** to your site and add `https://YOUR-SITE/auth/callback` to Redirect URLs.
4. Authentication > Providers > Email: keep **Confirm email ON**. Order history matches purchases by confirmed email, so turning this off would let someone see another person's orders by signing up with their address.
5. Add your own SMTP provider before launch. Supabase's built-in mailer is heavily rate-limited.

### 2. Tebex (payments and delivery)
1. Create a store at tebex.io, type **Minecraft: Offline** (needed for Bedrock names through Geyser/Floodgate). Set the currency to **INR**. Complete Tebex's verification.
2. Collect: **Public token** and **Private key** (Integrations > API Keys), and the **game server secret key** (Integrations > Game Servers).

### 3. Deploy on Vercel
1. Push this folder to a private GitHub repo and import it at vercel.com.
2. Add every variable from `.env.example` under Settings > Environment Variables.
   `NEXT_PUBLIC_SITE_URL` is your real address, e.g. `https://store.lostpvp.net`, no trailing slash.
3. Deploy.

To run it on your computer instead: `cp .env.example .env.local`, fill it in, `npm install`, `npm run dev`.

### 4. Connect the webhook
Tebex > Developers > Webhooks > Endpoints > Add: `https://YOUR-SITE/api/tebex/webhook`
Subscribe to all `payment.*` events. Copy the webhook secret into `TEBEX_WEBHOOK_SECRET` on Vercel,
redeploy, then click **Validate** in Tebex.

### 5. Make yourself admin
Create an account on your site, confirm the email, then run in Supabase's SQL Editor:

```sql
insert into admins select id from auth.users where email = 'you@example.com';
```

Open `https://YOUR-SITE/admin`. Under **Settings**, add your server IPs and Discord invite.

### 6. Connect the Minecraft network
1. Download the official Tebex plugin from Tebex > Game Servers.
2. **Velocity/Bungee proxy:** put the jar in the proxy's `plugins/`, set `server: proxy: true` in `plugins/Tebex/config.yml`, restart, run `/tebex secret <key>`, check with `/tebex info`. Good for network-wide things such as LuckPerms ranks (LuckPerms must be on the proxy or share one database).
3. **Items for one gamemode** (kits, Survival coins, Lifesteal items): add that backend as its own game server in Tebex, install the plugin on that backend with its own key, and assign those packages' commands to that server. Add the extra keys to `TEBEX_GAME_SECRET`, comma-separated, to see their queues in admin.
4. Floodgate's `username-prefix` must match **Bedrock name prefix** in admin Settings (both default to `.`).

### 7. Test before launch
Use Tebex's test payment tools, or a cheap real package that you refund afterwards. Check each line:

- [ ] Java player buys a rank: rank appears in game
- [ ] Bedrock player buys the same: rank appears in game
- [ ] Buy while the player is offline, then join: it arrives
- [ ] Stop the game server, buy, start it again: it arrives (failed-delivery recovery)
- [ ] The order shows as `paid` in `/admin/orders`, and in the buyer's order history
- [ ] A declined/cancelled payment does **not** deliver or show as paid
- [ ] Refund it in Tebex: the order changes to `refunded` (add a removal command to the package's refund event in Tebex)
- [ ] A discount code and a gift card from `/admin/promotions` work at checkout
- [ ] "Re-deliver" on an order in admin queues the commands again
- [ ] Log in as a normal account and open `/admin`: you get "not found"
- [ ] Open a support ticket and reply to it from admin

## Day to day

| You want to | Do this |
|---|---|
| Add a product | Create the package in Tebex (name, INR price, image, commands) > Admin > Products > Sync from Tebex > pick category > Publish |
| Change a price or run a sale | Change it in Tebex. The site updates within about a minute |
| Run a limited-time deal | Admin > Products > set "Offer ends" |
| Hide a whole category | Admin > Categories > untick Visible |
| Make a discount code or gift card | Admin > Promotions |
| Sell a gift card as a product | Create a gift card package in Tebex, tick "This is a gift card" on it in admin |
| Refund someone | Refund in the Tebex panel. The order updates itself |
| Pause sales | Admin > Settings > untick "Checkout is open" |

## Notes
- [Minecraft Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines) don't allow selling gameplay advantages or paid random rewards. Review kits, weapons/armor, crates and keys before publishing them.
- Packages that need extra custom variables at checkout (other than gift card email) aren't supported by this cart yet.
- Never give any variable except the three `NEXT_PUBLIC_*` ones that prefix, and never commit `.env.local`.
