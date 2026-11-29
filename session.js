// Remembers the signed-in first name so pages can show it. A display convenience, never proof of identity.
const KEY = 'ceratecName';
export const getName = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const setName = n => { try { n ? localStorage.setItem(KEY, n) : localStorage.removeItem(KEY); } catch {} };
const name = getName();
if (name) document.querySelectorAll('[data-account] .t, [data-account]:not(:has(.t))').forEach(el => { el.textContent = `Hi, ${name}`; });
