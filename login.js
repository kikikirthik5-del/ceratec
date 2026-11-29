import {getName, setName} from './session.js';

// GitHub Pages cannot send frame-ancestors, so refuse to be framed from script.
if (top !== self) { document.documentElement.innerHTML = ''; throw new Error('framed'); }

// Paste the OAuth Web client ID from Google Cloud Console here. It is public, not a secret.
const CLIENT_ID = '576071822554-vc8ecfuemf2ufdlqalgghv9r8sqop9n2.apps.googleusercontent.com';

const gbtn = document.getElementById('gbtn'), status = document.getElementById('status'),
  signedIn = document.getElementById('signedIn'), signOut = document.getElementById('signOut');

function show() {
  const name = getName();
  gbtn.hidden = !!name;
  signedIn.hidden = !name;
  status.textContent = name ? `Signed in as ${name}.` : '';
}
signOut.onclick = () => { setName(null); window.google?.accounts.id.disableAutoSelect(); show(); };

// shortcut: browser-only sign-in proves nothing to the site. Before it protects any data or role,
// a server must verify the ID token.
const s = document.createElement('script');
s.src = 'https://accounts.google.com/gsi/client';
s.onload = () => {
  google.accounts.id.initialize({client_id: CLIENT_ID, callback: ({credential}) => {
    // read for the greeting only; only the first name is kept, in this browser
    const bytes = Uint8Array.from(atob(credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const {given_name, name, email} = JSON.parse(new TextDecoder().decode(bytes));
    setName((given_name || name || email).split(/[\s@]/)[0].slice(0, 20));
    location.assign('index.html');
  }});
  gbtn.textContent = '';
  google.accounts.id.renderButton(gbtn, {theme: 'filled_black', size: 'large', text: 'continue_with', shape: 'pill', width: 300});
  show();
};
s.onerror = () => { if (!getName()) status.textContent = 'Could not reach Google. Try again later.'; };
document.head.append(s);
show();
