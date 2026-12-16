// Lets Go MyCar · Radioteléfono: entrega el permiso (token de LiveKit) para entrar a la sala de una ciudad
// ({ city }) o a una sala privada de la que el conductor es miembro ({ room: uuid }, migración 0031).
//
// - Solo conductores con sesión de Supabase (anónima o con correo). Los suspendidos no entran.
// - La identidad en la sala es el id del conductor; se muestran solo apodo y avatar.
// - Solo puede publicar audio del micrófono y mensajes de turno (no video ni pantalla).
//
// Secretos (Supabase › Edge Functions › Secrets): LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET.
// Desplegar: supabase functions deploy radio-token

const CITIES = new Set([
  "bogota", "medellin", "cali", "barranquilla", "cartagena", "bucaramanga", "pereira", "manizales", "santamarta", "villavicencio",
]);
const TTL_SECONDS = 2 * 60 * 60;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

function base64url(data: Uint8Array | string) {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  let text = "";
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** JWT HS256 de LiveKit (sin dependencias). */
async function liveKitToken(apiKey: string, secret: string, claims: Record<string, unknown>) {
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64url(JSON.stringify(claims));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${header}.${payload}`)));
  return `${header}.${payload}.${base64url(signature)}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const url = Deno.env.get("LIVEKIT_URL");
  const apiKey = Deno.env.get("LIVEKIT_API_KEY");
  const secret = Deno.env.get("LIVEKIT_API_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !apiKey || !secret || !supabaseUrl || !anonKey) return json({ error: "radio_not_configured" }, 503);

  const authorization = req.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return json({ error: "not_authenticated" }, 401);

  // Quién es: se valida la sesión con Supabase.
  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, { headers: { Authorization: authorization, apikey: anonKey } });
  if (!userResponse.ok) return json({ error: "not_authenticated" }, 401);
  const user = await userResponse.json() as { id?: string };
  if (!user.id) return json({ error: "not_authenticated" }, 401);

  let body: { city?: string; room?: string } = {};
  try { body = await req.json(); } catch { /* cuerpo vacío */ }
  const city = String(body.city ?? "");
  const roomId = String(body.room ?? "");
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roomId);
  // Sala privada: solo sus miembros, y solo mientras no haya vencido (RLS: el conductor ve sus propias salas).
  if (roomId) {
    if (!isUuid) return json({ error: "unknown_room" }, 400);
    const roomResponse = await fetch(
      `${supabaseUrl}/rest/v1/letsgo_radio_rooms?select=id,expires_at&id=eq.${roomId}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}`,
      { headers: { Authorization: authorization, apikey: anonKey } },
    );
    const rooms = roomResponse.ok ? await roomResponse.json() as { id: string }[] : [];
    if (rooms.length === 0) return json({ error: "not_a_member" }, 403);
  } else if (!CITIES.has(city)) {
    return json({ error: "unknown_city" }, 400);
  }

  // Perfil público y suspensión (con los permisos del propio conductor).
  const profileResponse = await fetch(`${supabaseUrl}/rest/v1/letsgo_drivers?select=nickname,avatar,banned&id=eq.${user.id}`, {
    headers: { Authorization: authorization, apikey: anonKey },
  });
  const rows = profileResponse.ok ? await profileResponse.json() as { nickname?: string; avatar?: string; banned?: boolean }[] : [];
  const profile = rows[0];
  if (profile?.banned) return json({ error: "banned" }, 403);

  const now = Math.floor(Date.now() / 1000);
  const room = roomId ? `room-${roomId.toLowerCase()}` : `radio-${city}`;
  const token = await liveKitToken(apiKey, secret, {
    iss: apiKey,
    sub: user.id,
    nbf: now - 10,
    exp: now + TTL_SECONDS,
    name: (profile?.nickname ?? "Conductor").slice(0, 24),
    metadata: JSON.stringify({ avatar: (profile?.avatar ?? "").slice(0, 40) }),
    video: {
      room,
      roomJoin: true,
      canSubscribe: true,
      canPublish: true,
      canPublishData: true,
      canPublishSources: ["microphone"],
      canUpdateOwnMetadata: true,
    },
  });
  return json({ url, token, room, expiresAt: now + TTL_SECONDS });
});
