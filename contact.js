// Turns the quote request into a WhatsApp message or an email draft. The customer presses send there.
// products.html links here with ?product=<name>.
const WHATSAPP = '919361116678';
const EMAIL = 'sales@toolflotechnologies.com';
const MAX_MB = 20; // most mail services refuse more than about 25 MB once encoded
const $ = id => document.getElementById(id);
const form = $('cform'), done = $('cdone'), drop = $('drop'), picker = $('files'), list = $('filelist');
const product = (new URLSearchParams(location.search).get('product') || '').slice(0, 120);
if (product) form.message.value = `${product}: `;

// ---- attachments: held in this page only, never uploaded
let files = [];
const mb = n => n < 1e5 ? `${Math.ceil(n / 1e3)} KB` : `${(n / 1e6).toFixed(1)} MB`;
function add(picked) {
  const refused = [];
  for (const f of picked) {
    if (files.some(o => o.name === f.name && o.size === f.size)) continue;
    if (files.reduce((t, o) => t + o.size, f.size) > MAX_MB * 1e6) refused.push(f.name); else files.push(f);
  }
  show();
  $('fileerr').textContent = refused.length ? `Not added: ${refused.join(', ')}. The limit is ${MAX_MB} MB in total.` : '';
}
function show() {
  list.replaceChildren(...files.map(f => {
    const li = document.createElement('li'), name = document.createElement('span'), size = document.createElement('small'), x = document.createElement('button');
    name.textContent = f.name; size.textContent = mb(f.size);
    x.type = 'button'; x.textContent = 'Remove'; x.setAttribute('aria-label', `Remove ${f.name}`);
    x.onclick = () => { files = files.filter(o => o !== f); show(); $('fileerr').textContent = ''; picker.focus(); };
    li.append(name, size, x);
    return li;
  }));
}
picker.onchange = () => { add(picker.files); picker.value = ''; };
drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); add(e.dataTransfer.files); };

// ---- send
const link = (text, href) => Object.assign(document.createElement('a'), {className: 'u', target: '_blank', rel: 'noopener', textContent: text, href});
form.onsubmit = async e => {
  e.preventDefault();
  const name = form.elements.name.value.trim(), message = form.message.value.trim();
  const names = files.map(f => f.name).join(', ');
  const title = `Quote request${product && ': ' + product} from ${name}`;
  // links cannot carry files, so say plainly that they still have to be added
  const attach = names ? ` One more step: attach ${names} before you press send.` : ' Press send there.';

  if (e.submitter?.value !== 'email') {
    const text = `${title}\n${message}${names && `\nDrawings to follow: ${names}`}`;
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    done.textContent = `WhatsApp should now be open with your message.${attach} If it did not open, call +91 93611 16678.`;
    return;
  }

  const body = `Hello,\n\nPlease send me a quote for the following:\n\n${message}\n${names && `\nAttached: ${names}\n`}\nRegards,\n${name}`;
  // Phones can hand real files to the mail app, but not the address, so that is copied for pasting.
  if (files.length && matchMedia('(pointer: coarse)').matches && navigator.canShare?.({files})) {
    navigator.clipboard?.writeText(EMAIL).catch(() => {});
    done.textContent = `Choose your mail app. Your files are attached; paste ${EMAIL} in the To line (it is copied).`;
    try { await navigator.share({files, title, text: body}); return; }
    catch (err) { if (err.name === 'AbortError') { done.textContent = 'Cancelled. Nothing was sent.'; return; } }
  }
  const su = encodeURIComponent(title), bo = encodeURIComponent(body.replace(/\r?\n/g, '\r\n'));
  done.replaceChildren(`Your email to ${EMAIL} is drafted.${attach} Nothing opened? Use `,
    link('Gmail', `https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}&su=${su}&body=${bo}`), ' or ',
    link('Outlook', `https://outlook.office.com/mail/deeplink/compose?to=${EMAIL}&subject=${su}&body=${bo}`), '.');
  location.href = `mailto:${EMAIL}?subject=${su}&body=${bo}`;
};
