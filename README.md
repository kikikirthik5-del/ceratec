# Ceratec

Static website for Ceratec cutting tools, served by GitHub Pages from `main`.
No server, no database, no build step.

| File | What it is |
|---|---|
| `index.html` | About us (the home page) |
| `products.html` | The tools we sell, on one screen |
| `contact.html`, `contact.js` | Phone, offices, and a quote form that sends an email with files, or opens WhatsApp |
| `site.css` | The look of every page: colours, type, header, footer |
| `showcase.html` (with `assets/`) | 3D tools and calculator. Not linked from the site |
| `login.html`, `login.js`, `session.js` | Log in page. Not linked from the site. Google sign-in greets the user by name; it protects nothing |
| `privacy.html`, `terms.html`, `cookies.html`, `refund.html` | Draft legal pages |

## Layers of protection in place

| Layer | What it does | Limit |
|---|---|---|
| HTTPS, enforced by GitHub Pages | Encrypts traffic; certificate issued and renewed by GitHub | |
| `upgrade-insecure-requests` | Turns any `http://` resource request into `https://` | |
| Content Security Policy (meta tag, every page) | Limits where scripts, styles, fonts and connections may come from; blocks plugins | Inline scripts are still allowed on the 3D and legal pages, so it is not a full XSS defence. It trusts all of `cdn.jsdelivr.net` |
| `base-uri 'self'` | Stops injected `<base>` tags redirecting links and scripts | |
| `form-action 'none'` and `method="post"` | No form can submit anywhere, and typed details cannot end up in the address bar | The quote form sends from script instead |
| Referrer policy `strict-origin-when-cross-origin` | Other sites see only the origin, not the full address | |
| Escaped output | Search and product text is HTML-escaped; tested with a script-like search term | |
| Input limits | Length limits on enquiry fields, a phone number pattern, required consent box | Browser-side only. A future server must check again |
| `rel="noopener"` on new-tab links | A page opened from here cannot control this one | |
| Frame refusal on the log in page | Clickjacking protection | Log in page only; GitHub Pages cannot send a `frame-ancestors` header |
| `noindex` on the log in page | Asks search engines not to list it | Not access control |
| Data minimisation | No cookies, analytics or trackers. Browser storage holds only the signed-in first name. The quote form emails the request through Google Apps Script, or opens WhatsApp | |
| No secrets in the code | No API keys, passwords or `.env` files in the repository. A Google OAuth client ID is public by design | |
| Hosting | Static files only, so there is no database to inject or leak and no admin page | Network-level DDoS handling is whatever GitHub provides |

## Not protected, or needs the owner

- **Third parties:** Google Fonts and jsDelivr are loaded without integrity hashes. Self-hosting them removes that risk.
- **No WAF or rate limiting.** These need a custom domain behind a service such as Cloudflare.
- **Accounts:** turn on two-factor login for GitHub (and any domain or Google account), and protect the `main` branch. Anyone who can push can change the live site.
- **Custom domain:** if one is added, verify it in GitHub and remove DNS records that stop being used, to prevent subdomain takeover.
- **Google sign-in:** browser-only sign-in proves nothing. Before it protects data or roles, a server must verify the ID token.
- **Quote form:** anyone can post to the script address, so it only ever mails one fixed address, checks every field again, and stops at 80 emails a day. A determined spammer could still use up that daily limit.
- This list is not a penetration test. None has been done.

## Before going public

- Fill the `[bracketed]` items in the legal pages and have a lawyer review them.
- Add a real email address and any social links.
- Confirm the product list, specifications and catalogue names.
- Confirm you have the rights to every image. The tool images and 3D models were made with `tools/render_tools.py`.

## Google sign-in settings

1. In Google Cloud Console create an OAuth client of type "Web application".
2. Add the site origin to "Authorised JavaScript origins".
3. The client ID is in `CLIENT_ID` in `login.js`. While the Google app is in "Testing", only listed test users can sign in.

## Quote emails

`tools/quote-mailer.gs` runs in a Google account and sends the emails. `tools/quote-mailer.test.js` checks it (`node tools/quote-mailer.test.js`).

1. Sign in to the Google account that should send the emails and open https://script.google.com, then "New project".
2. Replace everything in the editor with `tools/quote-mailer.gs` and save.
3. Pick `testEmail` in the toolbar, press Run, and allow the permissions. A test email goes to the sales address.
4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Deploy.
5. Copy the web app address (it ends in `/exec`) into `ENDPOINT` in `contact.js`.

After changing the script: Deploy > Manage deployments > Edit > New version. The address stays the same.
