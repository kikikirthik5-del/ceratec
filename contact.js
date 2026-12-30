// Sends the quote request by email from this page (files included), or opens it in WhatsApp.
// products.html links here with ?product=<name>.
const WHATSAPP = '919361116678';
const EMAIL = 'sales@toolflotechnologies.com';
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbwpbY7XSpwERknAt0fdpbVuQnG5P7srGb8fvbqLup5lVGM1wcWmZ-k1FBOP8hFaWCs_/exec'; // web app address of tools/quote-mailer.gs; see README "Quote emails"
const MAX_MB = 15, MAX_FILES = 10; // keep in step with tools/quote-mailer.gs
const ALLOWED = /\.(pdf|dwg|dxf|step|stp|igs|iges|stl|docx?|xlsx?|zip|jpe?g|png|webp|heic|gif)$/i;
const $ = id => document.getElementById(id);
const form = $('cform'), done = $('cdone'), drop = $('drop'), picker = $('files'), list = $('filelist');
const field = form.elements;
const product = (new URLSearchParams(location.search).get('product') || '').slice(0, 120);
if (product) field.message.value = `${product}: `;

// ---- attachments
let files = [];
const mb = n => n < 1e5 ? `${Math.ceil(n / 1e3)} KB` : `${(n / 1e6).toFixed(1)} MB`;
function add(picked) {
  const refused = [];
  for (const f of picked) {
    if (files.some(o => o.name === f.name && o.size === f.size)) continue;
    if (!ALLOWED.test(f.name)) refused.push(`${f.name} (file type)`);
    else if (files.length >= MAX_FILES) refused.push(`${f.name} (${MAX_FILES} files at most)`);
    else if (files.reduce((t, o) => t + o.size, f.size) > MAX_MB * 1e6) refused.push(`${f.name} (over ${MAX_MB} MB in total)`);
    else files.push(f);
  }
  show();
  $('fileerr').textContent = refused.length ? `Not added: ${refused.join(', ')}.` : '';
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
const say = (state, ...text) => { done.dataset.state = state; done.replaceChildren(...text); };
const base64 = file => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error);
  r.readAsDataURL(file);
});
// an email address is only needed for a reply by email
form.querySelectorAll('[type=submit]').forEach(b => { b.onclick = () => { field.email.required = b.value === 'email'; }; });

function whatsapp(title, message) {
  const names = files.map(f => f.name).join(', ');
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`${title}\n${message}`)}`, '_blank', 'noopener');
  say('', `WhatsApp should now be open with your message. ${names ? `Attach ${names} in the chat, then press send.` : 'Press send there.'}`);
}

async function email(title, message) {
  const button = form.querySelector('[value=email]'), label = button.textContent;
  form.inert = true; button.textContent = 'Sending…';
  say('', files.length ? 'Sending your request and files. Keep this page open.' : 'Sending your request.');
  try {
    if (!ENDPOINT) throw new Error('ENDPOINT is not set');
    const body = JSON.stringify({
      name: field.name.value, email: field.email.value, message, product, website: field.website.value,
      files: await Promise.all(files.map(async f => ({name: f.name, type: f.type, data: await base64(f)}))),
    });
    // a plain string body avoids the CORS preflight, which Apps Script cannot answer
    const res = await (await fetch(ENDPOINT, {method: 'POST', body, signal: AbortSignal.timeout(120000)})).json();
    if (!res.ok) throw new Error(res.error);
    const to = field.email.value;
    form.reset(); files = []; show();
    say('sent', `Sent. We will reply to ${to}.`);
  } catch (err) {
    console.error(err);
    const a = Object.assign(document.createElement('a'), {className: 'u', target: '_blank', rel: 'noopener', textContent: 'send it from Gmail',
      href: `https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}&su=${encodeURIComponent(title)}&body=${encodeURIComponent(message)}`});
    say('failed', 'We could not confirm that this was sent. Your request is still here: try again, use WhatsApp, or ', a, '.');
  } finally {
    form.inert = false; button.textContent = label;
  }
}

form.onsubmit = e => {
  e.preventDefault();
  if (form.inert) return; // already sending
  const message = field.message.value.trim(), title = `Quote request${product && ': ' + product} from ${field.name.value.trim()}`;
  e.submitter?.value === 'email' ? email(title, message) : whatsapp(title, message);
};
