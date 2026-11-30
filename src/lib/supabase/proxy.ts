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
    return kopieerCookies(
      response,
      NextResponse.rewrite(new URL("/geen-toegang", request.url), { status: 403 }),
    );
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
