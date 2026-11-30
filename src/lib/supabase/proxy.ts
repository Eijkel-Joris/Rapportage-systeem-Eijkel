import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { beslisRoute, isRol } from "@/lib/rollen";

const PORTAAL_TOEGESTAAN = ["/portaal", "/inloggen", "/auth", "/geen-toegang", "/deel", "/_next"];

/** Ververst de Supabase-sessie en past de rol-routering toe. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // Niet verwijderen: getClaims() valideert de JWT en ververst zo nodig de sessie.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  const url = request.nextUrl;
  let pad = url.pathname;

  // Fallback: magic link die op de root uitkomt → doorsturen naar de verificatie.
  if (url.searchParams.has("token_hash") && !pad.startsWith("/auth/")) {
    const doel = url.clone();
    doel.pathname = "/auth/bevestig";
    return kopieerCookies(response, NextResponse.redirect(doel));
  }

  // Portaal-subdomein (portaal.<domein>): root = /portaal, andere ingangen horen op de app-host.
  const host = request.headers.get("host") ?? "";
  const portaalHost = host.startsWith("portaal.");
  if (portaalHost) {
    if (pad === "/") {
      pad = "/portaal";
    } else if (!PORTAAL_TOEGESTAAN.some((p) => pad === p || pad.startsWith(p + "/"))) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL;
      if (appUrl) return NextResponse.redirect(new URL(pad + url.search, appUrl));
    }
  }

  const rol = isRol(claims?.app_rol) ? claims.app_rol : null;
  const aal = claims?.aal === "aal2" ? "aal2" : claims?.aal === "aal1" ? "aal1" : null;
  const besluit = beslisRoute({ pad, ingelogd: Boolean(claims), rol, aal });

  if (besluit.soort === "redirect") {
    return kopieerCookies(response, NextResponse.redirect(new URL(besluit.naar, request.url)));
  }
  if (besluit.soort === "verboden") {
    return kopieerCookies(response, verbodenAntwoord(rol));
  }
  if (portaalHost && pad !== url.pathname) {
    return kopieerCookies(response, NextResponse.rewrite(new URL(pad + url.search, request.url)));
  }
  return response;
}

function kopieerCookies(van: NextResponse, naar: NextResponse) {
  van.cookies.getAll().forEach((c) => naar.cookies.set(c));
  return naar;
}

const INGANG_LABEL = { beheerder: "/beheer", hovenier: "/veld", opdrachtgever: "/portaal" } as const;

/**
 * Echte HTTP 403 direct vanuit de proxy. (Een rewrite naar een voorgerenderde pagina geeft in productie 200.)
 * Zelfstandige HTML zonder externe bronnen.
 */
function verbodenAntwoord(rol: keyof typeof INGANG_LABEL | null) {
  const start = rol ? INGANG_LABEL[rol] : "/";
  const html = `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Geen toegang · Eijkelboom</title><meta name="robots" content="noindex">
<style>body{font-family:system-ui,sans-serif;background:#f9faf7;color:#1f2d1f;display:grid;place-items:center;min-height:100vh;margin:0;padding:1.5rem;text-align:center}
a,button{display:inline-flex;align-items:center;min-height:44px;padding:0 1.25rem;border-radius:.5rem;font:inherit;font-weight:600;text-decoration:none;cursor:pointer}
a{background:#2f6b2f;color:#fff;border:0}button{background:#fff;border:1px solid #c9d3c4;color:inherit}.k{display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap}</style></head>
<body><main><h1>Geen toegang (403)</h1><p>Je hebt geen rechten om deze pagina te bekijken.</p>
<div class="k"><a href="${start}">Naar mijn startpagina</a><form action="/auth/uitloggen" method="post"><button type="submit">Uitloggen</button></form></div></main></body></html>`;
  return new NextResponse(html, { status: 403, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
