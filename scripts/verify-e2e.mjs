import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, "..");
const ENV_LOCAL_PATH = path.join(PROJECT_ROOT, ".env.local");

function loadEnvLocal() {
  const env = {};
  if (!fs.existsSync(ENV_LOCAL_PATH)) {
    throw new Error(`Berkas .env.local tidak ditemukan di ${ENV_LOCAL_PATH}`);
  }
  const raw = fs.readFileSync(ENV_LOCAL_PATH, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

function getEnv(fileEnv, key) {
  return process.env[key] ?? fileEnv[key] ?? "";
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const text = await response.text();
  let json = null;
  if (text.length > 0) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }
  return { response, text, json };
}

function extractSessionCookie(response) {
  const rawCookies =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [response.headers.get("set-cookie")].filter(Boolean);

  for (const cookieHeader of rawCookies) {
    const pair = cookieHeader.split(";")[0]?.trim() ?? "";
    if (pair.startsWith("ld_admin_session=")) {
      return pair;
    }
  }
  return null;
}

async function main() {
  const fileEnv = loadEnvLocal();
  const baseUrl = (process.env.BASE_URL ?? "http://127.0.0.1:3000").replace(
    /\/+$/,
    "",
  );
  const supabaseUrl = getEnv(fileEnv, "NEXT_PUBLIC_SUPABASE_URL").replace(
    /\/+$/,
    "",
  );
  const supabasePublicKey =
    getEnv(fileEnv, "NEXT_PUBLIC_SUPABASE_ANON_KEY") ||
    getEnv(fileEnv, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  const rpcSecret = getEnv(fileEnv, "SUPABASE_RPC_SECRET");
  const adminPin = getEnv(fileEnv, "ADMIN_PIN") || "202604";

  assert.ok(supabaseUrl, "NEXT_PUBLIC_SUPABASE_URL harus tersedia di .env.local");
  assert.ok(
    supabasePublicKey,
    "NEXT_PUBLIC_SUPABASE_ANON_KEY atau NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY harus tersedia",
  );
  assert.ok(
    rpcSecret && rpcSecret.length >= 32,
    "SUPABASE_RPC_SECRET harus tersedia (>= 32 karakter)",
  );

  const createdTrackingCodes = [];

  try {
    console.log("1. Menguji keamanan langsung PostgREST & RPC Supabase...");
    const directTable = await fetchJson(
      `${supabaseUrl}/rest/v1/shipments?select=*`,
      {
        headers: {
          apikey: supabasePublicKey,
          Authorization: `Bearer ${supabasePublicKey}`,
        },
      },
    );
    assert.ok(
      !directTable.response.ok ||
        (Array.isArray(directTable.json) && directTable.json.length === 0),
      `Akses langsung ke tabel shipments seharusnya ditolak atau kosong, diterima status ${directTable.response.status}`,
    );

    for (const badSecret of [
      "",
      "wrong-secret-000000000000000000000000000000",
    ]) {
      const badRpc = await fetchJson(
        `${supabaseUrl}/rest/v1/rpc/rpc_get_admin_dashboard`,
        {
          method: "POST",
          headers: {
            apikey: supabasePublicKey,
            Authorization: `Bearer ${supabasePublicKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ p_rpc_secret: badSecret }),
        },
      );
      assert.ok(
        !badRpc.response.ok,
        `RPC dengan secret tidak valid seharusnya gagal, diterima status ${badRpc.response.status}`,
      );
    }

    console.log("2. Menguji pengiriman penawaran publik (POST /api/quotes)...");
    const quoteRes = await fetchJson(`${baseUrl}/api/quotes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyName: "PT Uji Rantai Dingin Nusantara",
        contact: "081299887766 / qa@lintasdingin.test",
        routeCode: "JKT-SBY",
        tempClass: "Chilled (+2°C s.d. +4°C)",
        frequency: "Rutin mingguan",
        notes: "Pengujian black-box E2E Milestone 5",
      }),
    });
    assert.equal(
      quoteRes.response.status,
      201,
      `POST /api/quotes harus mengembalikan 201, diterima ${quoteRes.response.status}: ${quoteRes.text}`,
    );
    assert.ok(quoteRes.json, "Respons POST /api/quotes harus berupa JSON");
    assert.equal(quoteRes.json.status, "Menunggu tinjauan");
    assert.match(quoteRes.json.trackingCode, /^LD-\d{4}-\d{4,}$/);
    createdTrackingCodes.push(quoteRes.json.trackingCode);

    const createdId = quoteRes.json.id;
    const trackingCode = quoteRes.json.trackingCode;
    assert.ok(createdId, "Respons quote harus menyertakan id");
    assert.equal(quoteRes.json.trackingUrl, `/pantau/${trackingCode}`);
    assert.equal(quoteRes.json.tempClass, "Chilled");

    console.log(
      `3. Menguji pelacakan publik (GET /api/shipments/${trackingCode} & 404)...`,
    );
    const trackingRes = await fetchJson(
      `${baseUrl}/api/shipments/${encodeURIComponent(trackingCode)}`,
    );
    assert.equal(trackingRes.response.status, 200);
    assert.equal(trackingRes.json?.trackingCode, trackingCode);
    assert.equal(trackingRes.json?.status, "Menunggu tinjauan");
    assert.equal("contact" in trackingRes.json, false);
    assert.equal("adminNotes" in trackingRes.json, false);
    assert.equal("driver" in trackingRes.json, false);
    assert.equal(
      trackingRes.text.includes("081299887766"),
      false,
      "Kontak privat tidak boleh bocor di API publik",
    );

    const notFoundRes = await fetchJson(
      `${baseUrl}/api/shipments/LD-9999-9999`,
    );
    assert.equal(notFoundRes.response.status, 404);

    console.log("4. Menguji penolakan endpoint admin tanpa sesi (401)...");
    const dummyUuid = "00000000-0000-4000-8000-000000000001";
    const unauthRequests = [
      fetch(`${baseUrl}/api/admin/dashboard`),
      fetch(`${baseUrl}/api/admin/shipments/${createdId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject", adminNotes: "unauth" }),
      }),
      fetch(`${baseUrl}/api/admin/shipments/${createdId}/temperatures`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkpointLabel: "Uji tanpa auth",
          temperatureC: 3.1,
        }),
      }),
      fetch(`${baseUrl}/api/admin/fleet/${dummyUuid}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Perawatan" }),
      }),
      fetch(`${baseUrl}/api/admin/drivers/${dummyUuid}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Libur" }),
      }),
    ];
    const unauthResponses = await Promise.all(unauthRequests);
    for (const res of unauthResponses) {
      assert.equal(
        res.status,
        401,
        `Endpoint admin ${res.url} tanpa cookie harus mengembalikan 401, diterima ${res.status}`,
      );
    }

    console.log("5. Menguji login admin (PIN salah -> 401, PIN valid -> 200)...");
    const wrongLogin = await fetchJson(`${baseUrl}/api/admin/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: "000000-salah" }),
    });
    assert.equal(wrongLogin.response.status, 401);

    const validLogin = await fetchJson(`${baseUrl}/api/admin/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: adminPin }),
    });
    assert.equal(
      validLogin.response.status,
      200,
      `Login dengan ADMIN_PIN gagal: ${validLogin.text}`,
    );
    const sessionCookie = extractSessionCookie(validLogin.response);
    assert.ok(
      sessionCookie,
      "Set-Cookie ld_admin_session harus dikirim saat login berhasil",
    );

    const adminHeaders = {
      "Content-Type": "application/json",
      Cookie: sessionCookie,
    };

    console.log("6. Memverifikasi data seeded pada GET /api/admin/dashboard...");
    const dashboardRes = await fetchJson(`${baseUrl}/api/admin/dashboard`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(dashboardRes.response.status, 200);
    const { shipments, fleetUnits, drivers } = dashboardRes.json;

    const fleetCodes = new Set(fleetUnits.map((u) => u.code));
    for (const requiredCode of ["LD-V01", "LD-C04", "LD-D06", "LD-F08"]) {
      assert.ok(
        fleetCodes.has(requiredCode),
        `Armada seeded ${requiredCode} harus ada di dashboard`,
      );
    }

    const shipmentCodes = new Set(shipments.map((s) => s.trackingCode));
    for (const seededCode of [
      "LD-2026-0039",
      "LD-2026-0040",
      "LD-2026-0041",
      "LD-2026-0042",
      "LD-2026-0043",
      "LD-2026-0044",
    ]) {
      assert.ok(
        shipmentCodes.has(seededCode),
        `Pengiriman seeded ${seededCode} harus ada di dashboard`,
      );
    }
    assert.ok(shipmentCodes.has(trackingCode));

    console.log("7. Menguji penguncian armada/supir & validasi server-side...");
    const unitF08 = fleetUnits.find((u) => u.code === "LD-F08");
    const unitD06 = fleetUnits.find((u) => u.code === "LD-D06");
    const availableUnit =
      fleetUnits.find((u) => u.code === "LD-V02" && u.status === "Tersedia") ??
      fleetUnits.find((u) => u.code === "LD-V01" && u.status === "Tersedia") ??
      fleetUnits.find((u) => u.status === "Tersedia");

    const driver02 = drivers.find((d) => d.code === "DRV-02");
    const driver06 = drivers.find((d) => d.code === "DRV-06");
    const availableDriver =
      drivers.find((d) => d.code === "DRV-01" && d.status === "Tersedia") ??
      drivers.find((d) => d.code === "DRV-05" && d.status === "Tersedia") ??
      drivers.find((d) => d.status === "Tersedia");

    assert.equal(unitF08?.status, "Perawatan");
    assert.equal(unitD06?.status, "Bertugas");
    assert.equal(driver02?.status, "Bertugas");
    assert.equal(driver06?.status, "Libur");
    assert.ok(availableUnit, "Harus ada minimal satu armada berstatus Tersedia");
    assert.ok(availableDriver, "Harus ada minimal satu supir berstatus Tersedia");

    const baseSchedule = {
      action: "approve",
      scheduledDeparture: "2026-12-27T08:00:00.000Z",
      estimatedArrival: "2026-12-27T22:00:00.000Z",
      estimatedTariffIdr: 6500000,
      adminNotes: "Uji penolakan penguncian",
    };

    for (const [label, fleetUnitId, driverId] of [
      ["LD-F08 (Perawatan)", unitF08.id, availableDriver.id],
      ["LD-D06 (Bertugas)", unitD06.id, availableDriver.id],
      ["DRV-02 (Bertugas)", availableUnit.id, driver02.id],
      ["DRV-06 (Libur)", availableUnit.id, driver06.id],
    ]) {
      const conflictRes = await fetchJson(
        `${baseUrl}/api/admin/shipments/${createdId}`,
        {
          method: "PATCH",
          headers: adminHeaders,
          body: JSON.stringify({
            ...baseSchedule,
            fleetUnitId,
            driverId,
          }),
        },
      );
      assert.equal(
        conflictRes.response.status,
        409,
        `Penugasan ${label} harus ditolak dengan 409, diterima ${conflictRes.response.status}`,
      );
    }

    const manualFleetBertugas = await fetchJson(
      `${baseUrl}/api/admin/fleet/${availableUnit.id}`,
      {
        method: "PATCH",
        headers: adminHeaders,
        body: JSON.stringify({ status: "Bertugas" }),
      },
    );
    assert.equal(manualFleetBertugas.response.status, 400);

    const manualDriverBertugas = await fetchJson(
      `${baseUrl}/api/admin/drivers/${availableDriver.id}`,
      {
        method: "PATCH",
        headers: adminHeaders,
        body: JSON.stringify({ status: "Bertugas" }),
      },
    );
    assert.equal(manualDriverBertugas.response.status, 400);

    console.log(
      `8. Menyetujui & menugaskan ${trackingCode} dengan ${availableUnit.code} dan ${availableDriver.code}...`,
    );
    const approveRes = await fetchJson(
      `${baseUrl}/api/admin/shipments/${createdId}`,
      {
        method: "PATCH",
        headers: adminHeaders,
        body: JSON.stringify({
          action: "approve",
          fleetUnitId: availableUnit.id,
          driverId: availableDriver.id,
          scheduledDeparture: "2026-12-27T08:00:00.000Z",
          estimatedArrival: "2026-12-27T22:00:00.000Z",
          estimatedTariffIdr: 6500000,
          adminNotes: "Disetujui dalam pengujian E2E",
        }),
      },
    );
    assert.equal(
      approveRes.response.status,
      200,
      `Persetujuan gagal: ${approveRes.text}`,
    );
    assert.equal(approveRes.json?.shipment?.status, "Disetujui");
    assert.equal(approveRes.json?.shipment?.stage, "Pra-pendinginan");
    assert.ok(approveRes.json?.notifications?.whatsappMessage);
    assert.ok(approveRes.json?.notifications?.emailSubject);
    assert.ok(approveRes.json?.notifications?.emailBody);
    assert.equal(
      approveRes.json?.notifications?.portalPath,
      `/pantau/${trackingCode}`,
    );

    const afterApproveDash = await fetchJson(`${baseUrl}/api/admin/dashboard`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(
      afterApproveDash.json.fleetUnits.find((u) => u.id === availableUnit.id)
        ?.status,
      "Bertugas",
    );
    assert.equal(
      afterApproveDash.json.drivers.find((d) => d.id === availableDriver.id)
        ?.status,
      "Bertugas",
    );

    console.log("9. Menguji progresi tahap & pencatatan checkpoint suhu...");
    const muatRes = await fetchJson(
      `${baseUrl}/api/admin/shipments/${createdId}`,
      {
        method: "PATCH",
        headers: adminHeaders,
        body: JSON.stringify({ action: "advance_stage", stage: "Muat" }),
      },
    );
    assert.equal(muatRes.response.status, 200);
    assert.equal(muatRes.json?.shipment?.stage, "Muat");

    const transitRes = await fetchJson(
      `${baseUrl}/api/admin/shipments/${createdId}`,
      {
        method: "PATCH",
        headers: adminHeaders,
        body: JSON.stringify({
          action: "advance_stage",
          stage: "Dalam transit",
        }),
      },
    );
    assert.equal(transitRes.response.status, 200);
    assert.equal(transitRes.json?.shipment?.stage, "Dalam transit");

    const tempRes = await fetchJson(
      `${baseUrl}/api/admin/shipments/${createdId}/temperatures`,
      {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({
          checkpointLabel: "Checkpoint Tol Cipali",
          temperatureC: 3.1,
          notes: "Kabin dingin stabil",
        }),
      },
    );
    assert.equal(
      tempRes.response.status,
      201,
      `Log suhu gagal: ${tempRes.text}`,
    );

    const publicAfterUpdate = await fetchJson(
      `${baseUrl}/api/shipments/${encodeURIComponent(trackingCode)}`,
    );
    assert.equal(publicAfterUpdate.response.status, 200);
    assert.equal(publicAfterUpdate.json?.stage, "Dalam transit");
    assert.ok(
      publicAfterUpdate.json?.temperatureLogs?.some(
        (log) =>
          log.checkpointLabel === "Checkpoint Tol Cipali" &&
          Number(log.temperatureC) === 3.1,
      ),
      "Checkpoint suhu baru harus langsung muncul pada pelacakan publik",
    );

    console.log("10. Menguji penyelesaian Serah terima + POD & pelepasan unit...");
    const podRes = await fetchJson(
      `${baseUrl}/api/admin/shipments/${createdId}`,
      {
        method: "PATCH",
        headers: adminHeaders,
        body: JSON.stringify({
          action: "advance_stage",
          stage: "Serah terima",
          podReceivedBy: "Bapak Hendro (Gudang Surabaya)",
          podNotes: "Kemasan utuh dan suhu terjaga",
        }),
      },
    );
    assert.equal(podRes.response.status, 200, `POD gagal: ${podRes.text}`);
    assert.equal(podRes.json?.shipment?.status, "Selesai");
    assert.equal(podRes.json?.shipment?.stage, "Serah terima");

    const afterPodDash = await fetchJson(`${baseUrl}/api/admin/dashboard`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(
      afterPodDash.json.fleetUnits.find((u) => u.id === availableUnit.id)
        ?.status,
      "Tersedia",
    );
    assert.equal(
      afterPodDash.json.drivers.find((d) => d.id === availableDriver.id)
        ?.status,
      "Tersedia",
    );

    console.log("11. Menguji SSR halaman HTML (/, /pantau, /pantau/[kode], /admin)...");
    for (const routePath of [
      "/",
      "/pantau",
      "/pantau/LD-2026-0041",
      "/pantau/LD-9999-9999",
      "/admin",
    ]) {
      const pageRes = await fetch(`${baseUrl}${routePath}`);
      assert.equal(
        pageRes.status,
        200,
        `Halaman ${routePath} harus mengembalikan HTTP 200, diterima ${pageRes.status}`,
      );
      const html = await pageRes.text();
      assert.ok(html.includes("Lintas Dingin"), `HTML ${routePath} tidak valid`);
    }

    console.log("Semua 11 pemeriksaan E2E Lintas Dingin lulus.");
  } finally {
    if (createdTrackingCodes.length > 0) {
      console.log(
        `Membersihkan ${createdTrackingCodes.length} data pengujian dari Supabase...`,
      );
      for (const code of createdTrackingCodes) {
        try {
          const cleanupRes = await fetchJson(
            `${supabaseUrl}/rest/v1/rpc/rpc_cleanup_test_shipment`,
            {
              method: "POST",
              headers: {
                apikey: supabasePublicKey,
                Authorization: `Bearer ${supabasePublicKey}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                p_rpc_secret: rpcSecret,
                p_tracking_code: code,
              }),
            },
          );
          if (!cleanupRes.response.ok) {
            console.error(
              `Peringatan cleanup gagal untuk ${code}: status ${cleanupRes.response.status} ${cleanupRes.text}`,
            );
            process.exitCode = 1;
          }
        } catch (err) {
          console.error(`Peringatan error cleanup untuk ${code}:`, err);
          process.exitCode = 1;
        }
      }
    }
  }
}

main().catch((err) => {
  console.error("Verifikasi E2E gagal:", err);
  process.exitCode = 1;
});
