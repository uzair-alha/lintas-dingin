# Lintas Dingin

Full-stack B2B cold-chain logistics web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase PostgreSQL**.

Designed as a realistic end-to-end operational platform for refrigerated distribution across Jawa, Sumatera, and Bali: from public B2B quote requests to dispatch approval, fleet maintenance locking, driver scheduling, and private client shipment tracking.

## Key Modules

1. **Company Profile & Quote Request (`/`)**
   - Full-screen editorial hero, asymmetric service showcase (`Chilled`, `Frozen`, `Multi-Temp`), interactive temperature studio with temperature-reactive visual atmospheres, interactive fleet selector, corridor schedule ledger, and quote request form persisted directly to Supabase PostgreSQL.
2. **Operations & Dispatch Dashboard (`/admin`)**
   - Protected by server-side PIN authentication and HMAC-SHA256 `HttpOnly` session cookies.
   - Live operational analytics (cargo temperature mix, estimated tariff pipeline, fleet payload utilization ring, driver readiness).
   - **Permintaan & Pengiriman:** review incoming requests, assign available fleet units and drivers, generate copyable WhatsApp and email confirmation messages with private client access codes, advance operational stages (`Pra-pendinginan` -> `Muat` -> `Dalam transit` -> `Serah terima` with POD), and log cabin temperature checkpoints.
   - **Armada & Perawatan:** manage unit status (`Tersedia`, `Bertugas`, `Perawatan`), service dates, and calibration schedules. Units in `Perawatan` or `Bertugas` are locked both in the UI and at the database RPC level.
   - **Supir:** manage driver availability (`Tersedia`, `Bertugas`, `Libur`) with server-side double-booking protection.
3. **Private Client Tracking Portal (`/pantau` and `/pantau/[kode]`)**
   - Protected by per-shipment 6-character client access codes issued upon admin approval, preventing cross-company shipment enumeration.
   - Displays 4-stage operational timeline, animated fleet payload and volume meters, temperature-reactive interactive SVG temperature trend chart, checkpoint log table, and Proof of Delivery (POD) audit summary.

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Database & Security:** Supabase PostgreSQL with Row Level Security (RLS), `SECURITY DEFINER` RPC functions, atomic row-level locking (`FOR UPDATE`), and HMAC-SHA256 `HttpOnly` session cookies
- **Deployment:** Vercel

## Local Development

```bash
npm install
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# SUPABASE_RPC_SECRET, ADMIN_SESSION_SECRET, and ADMIN_PIN
npm run dev
```

Apply SQL migrations from `supabase/migrations/` (`001_initial_coldchain_schema.sql`, `002_seed_coldchain_data.sql`, `003_client_tracking_access_code.sql`) to your Supabase project before running locally.

## Portfolio Demo Access

- **Client Tracking Portal (`/pantau`):** Tracking code `LD-2026-0041`, access code `LD419X`
- **Admin Dashboard (`/admin`):** Default demo PIN `202604`
