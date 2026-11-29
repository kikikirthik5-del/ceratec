// GitHub Pages cannot send frame-ancestors, so refuse to be framed from script.
if (top !== self) { document.documentElement.innerHTML = ''; throw new Error('framed'); }

// Paste the OAuth Web client ID from Google Cloud Console here. It is public, not a secret.
const CLIENT_ID = '576071822554-vc8ecfuemf2ufdlqalgghv9r8sqop9n2.apps.googleusercontent.com';

// shortcut: browser-only sign-in proves nothing to the site. Before it protects any data or role,
// a server must verify the ID token.
if (CLIENT_ID) {
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.onload = () => {
    google.accounts.id.initialize({client_id: CLIENT_ID, callback: ({credential}) => {
      // read for the greeting only, never as proof of identity; nothing is stored or sent
      const bytes = Uint8Array.from(atob(credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const {name, email} = JSON.parse(new TextDecoder().decode(bytes));
      status.textContent = `Signed in as ${name || email}. Reload the page to sign out.`;
      gbtn.hidden = true;
    }});
    gbtn.textContent = '';
    google.accounts.id.renderButton(gbtn, {theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular'});
    status.textContent = '';
  };
  s.onerror = () => { status.textContent = 'Could not reach Google. Try again later.'; };
  document.head.append(s);
}
const gbtn = document.getElementById('gbtn'), status = document.getElementById('status');
