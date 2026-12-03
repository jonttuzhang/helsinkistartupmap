import { createClient } from "@supabase/supabase-js";
import { config, isSupabaseConfigured } from "@/lib/config";
import { geocodeUrl, parseGeocode } from "@/lib/geocode";

export const dynamic = "force-dynamic";

/** GET /api/admin/geocode?q=address with "Authorization: Bearer <admin access token>". */
export async function GET(req: Request) {
  if (!isSupabaseConfigured()) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return Response.json({ error: "Sign in first" }, { status: 401 });

  // Check the caller is an admin, using their own token (RLS-aware is_admin()).
  const sb = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: user } = await sb.auth.getUser(token);
  const { data: isAdmin } = await sb.rpc("is_admin");
  if (!user?.user || isAdmin !== true) return Response.json({ error: "Admins only" }, { status: 403 });

  const q = new URL(req.url).searchParams.get("q")?.trim();
  if (!q) return Response.json({ error: "Missing address" }, { status: 400 });

  const base = process.env.GEOCODER_URL || "https://nominatim.openstreetmap.org/search";
  const contact = process.env.GEOCODER_CONTACT ? ` (${process.env.GEOCODER_CONTACT})` : "";
  try {
    const res = await fetch(geocodeUrl(base, q), {
      headers: { "user-agent": `helsinkistartupmap.fi admin geocoder${contact}`, "accept-language": "en,fi" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return Response.json({ error: `Geocoder returned ${res.status}` }, { status: 502 });
    const result = parseGeocode(await res.json());
    if (!result) return Response.json({ error: "Address not found. Enter coordinates by hand." }, { status: 404 });
    return Response.json(result);
  } catch {
    return Response.json({ error: "Geocoder unreachable. Enter coordinates by hand." }, { status: 502 });
  }
}
