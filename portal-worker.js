// MyDevKits client login on the main site.
// A tiny Cloudflare Worker: anything under mydevkits.com/portal (and /login, and the demo-site
// contact forms at /api/form) is quietly served by the Prospect Desk on desk.mydevkits.com.
// Clients only ever see mydevkits.com. Nothing else on the site touches this Worker.
//
// Set up once in the Cloudflare dashboard (free plan is fine):
//   Workers & Pages > Create > Worker > name it "portal" > paste this file > Deploy
//   then Worker > Settings > Domains & Routes > Add route, three times, zone mydevkits.com:
//       mydevkits.com/portal*
//       mydevkits.com/login*
//       mydevkits.com/api/form*
// Variable: TURNSTILE_SECRET (Secret) = the Turnstile secret key for the "MyDevKits signup form" widget.
// Without it the Worker behaves exactly as before.

const UPSTREAM = "https://desk.mydevkits.com";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // mydevkits.com/login -> the portal sign-in page (short, easy to say on the phone)
    if (url.pathname === "/login" || url.pathname === "/login/") {
      return Response.redirect(url.origin + "/portal/login", 302);
    }

    // Signup form: check the Cloudflare Turnstile token before the desk ever sees it.
    // Set TURNSTILE_SECRET (Worker > Settings > Variables and Secrets, type Secret).
    // Until that secret is set, signups pass straight through as before.
    if (url.pathname === "/api/form-lead" && request.method === "POST" && env && env.TURNSTILE_SECRET) {
      let token = "", back = "https://mydevkits.com/index.html";
      try {
        const form = await request.clone().formData();
        token = String(form.get("cf-turnstile-response") || "");
        const b = String(form.get("back") || "");
        if (/^https:\/\/(www\.)?mydevkits\.com\//.test(b)) back = b;
      } catch (e) {}
      let ok = false;
      if (token) {
        const body = new FormData();
        body.append("secret", env.TURNSTILE_SECRET);
        body.append("response", token);
        const ip = request.headers.get("CF-Connecting-IP");
        if (ip) body.append("remoteip", ip);
        try {
          const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
          const j = await r.json();
          ok = j.success === true;
        } catch (e) { ok = false; }
      }
      if (!ok) {
        const dest = new URL(back);
        dest.searchParams.set("lead", "check");
        dest.hash = "form";
        return Response.redirect(dest.toString(), 303);
      }
    }

    // Everything else: pass the request straight through and hand the answer back untouched
    // (cookies, redirects and uploads included). Redirects come back relative, so they stay
    // on mydevkits.com.
    const target = new URL(url.pathname + url.search, UPSTREAM);
    const upstream = new Request(target.toString(), request);
    upstream.headers.set("X-Forwarded-Host", url.host);
    upstream.headers.set("X-Forwarded-Proto", "https");
    return fetch(upstream, { redirect: "manual" });
  },
};
