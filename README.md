# Ceratec

Static website for Ceratec cutting tools, served by GitHub Pages from `main`.
No server, no database, no build step.

| File | What it is |
|---|---|
| `index.html` | Home page: tool families, vision and mission |
| `site.html` | About, products, catalogue and contact; each shows as its own page (`site.html#about` and so on) |
| `showcase.html` (with `prism.js`, `fx.js`, `assets/`) | 3D tool showcase and cutting data calculator |
| `login.html`, `login.js`, `session.js` | Log in page. Google sign-in greets the user by name; it protects nothing |
| `privacy.html`, `terms.html`, `cookies.html`, `refund.html` | Draft legal pages |

## Layers of protection in place

| Layer | What it does | Limit |
|---|---|---|
| HTTPS, enforced by GitHub Pages | Encrypts traffic; certificate issued and renewed by GitHub | |
| `upgrade-insecure-requests` | Turns any `http://` resource request into `https://` | |
| Content Security Policy (meta tag, every page) | Limits where scripts, styles, fonts and connections may come from; blocks plugins | Inline scripts are still allowed (except on the log in page), so it is not a full XSS defence. It trusts all of `cdn.jsdelivr.net` |
| `base-uri 'self'` | Stops injected `<base>` tags redirecting links and scripts | |
| `form-action 'none'` and `method="post"` | No form can submit anywhere, and typed details cannot end up in the address bar | Must be changed when the enquiry form is connected |
| Referrer policy `strict-origin-when-cross-origin` | Other sites see only the origin, not the full address | |
| Escaped output | Search and product text is HTML-escaped; tested with a script-like search term | |
| Input limits | Length limits on enquiry fields, a phone number pattern, required consent box | Browser-side only. A future server must check again |
| `rel="noopener"` on new-tab links | A page opened from here cannot control this one | |
| Frame refusal on the log in page | Clickjacking protection | Log in page only; GitHub Pages cannot send a `frame-ancestors` header |
| `noindex` on the log in page | Asks search engines not to list it | Not access control |
| Data minimisation | No cookies, analytics or trackers. Browser storage holds only the signed-in first name. The enquiry form sends and stores nothing | |
| No secrets in the code | No API keys, passwords or `.env` files in the repository. A Google OAuth client ID is public by design | |
| Hosting | Static files only, so there is no database to inject or leak and no admin page | Network-level DDoS handling is whatever GitHub provides |

## Not protected, or needs the owner

- **Third parties:** Google Fonts and jsDelivr are loaded without integrity hashes. Self-hosting them removes that risk.
- **No WAF or rate limiting.** These need a custom domain behind a service such as Cloudflare.
- **Accounts:** turn on two-factor login for GitHub (and any domain or Google account), and protect the `main` branch. Anyone who can push can change the live site.
- **Custom domain:** if one is added, verify it in GitHub and remove DNS records that stop being used, to prevent subdomain takeover.
- **Google sign-in:** browser-only sign-in proves nothing. Before it protects data or roles, a server must verify the ID token.
- **Enquiry form:** before connecting it, choose a service that encrypts stored data, rate-limits and filters bots, and name it in the privacy policy.
- This list is not a penetration test. None has been done.

## Before going public

- Fill the `[bracketed]` items in the legal pages and have a lawyer review them.
- Add real phone, email and social links.
- Confirm the product list, specifications and catalogue names.
- Confirm you have the rights to every image. The tool images and 3D models were made with `tools/render_tools.py`.

## Google sign-in settings

1. In Google Cloud Console create an OAuth client of type "Web application".
2. Add the site origin to "Authorised JavaScript origins".
3. The client ID is in `CLIENT_ID` in `login.js`. While the Google app is in "Testing", only listed test users can sign in.
