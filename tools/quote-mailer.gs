// Google Apps Script: receives a quote request from contact.html and emails it, with files, to the sales address.
// Setup steps are in README.md, "Quote emails".
var TO = 'sales@toolflotechnologies.com';
var MAX_BYTES = 15e6, MAX_FILES = 10, DAILY_LIMIT = 80; // a free Google account may send to 100 people a day
var ALLOWED = /\.(pdf|dwg|dxf|step|stp|igs|iges|stl|docx?|xlsx?|zip|jpe?g|png|webp|heic|gif)$/i;

function doPost(e) {
  var error;
  try { error = send(JSON.parse(e.postData.contents)); }
  catch (err) { console.error(err); error = 'failed'; }
  return ContentService.createTextOutput(JSON.stringify(error ? {ok: false, error: error} : {ok: true}))
    .setMimeType(ContentService.MimeType.JSON);
}

function send(d) {
  if (d.website) return ''; // hidden field only bots fill in: pretend it worked
  var name = line(d.name, 80), email = line(d.email, 120), product = line(d.product, 120);
  var message = String(d.message || '').trim().slice(0, 1500), files = d.files || [];
  if (!name || !message || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) return 'invalid';
  if (!Array.isArray(files) || files.length > MAX_FILES) return 'files';

  var size = 0;
  var attachments = files.map(function (f) {
    var fileName = line(f.name, 150);
    if (!ALLOWED.test(fileName)) throw new Error('file type: ' + fileName);
    var bytes = Utilities.base64Decode(f.data);
    size += bytes.length;
    return Utilities.newBlob(bytes, line(f.type, 100) || 'application/octet-stream', fileName);
  });
  if (size > MAX_BYTES) return 'files';
  if (!underLimit()) return 'busy';

  MailApp.sendEmail({
    to: TO, replyTo: email, name: 'Ceratec website',
    subject: 'Quote request' + (product ? ': ' + product : '') + ' from ' + name,
    body: 'New quote request from the Ceratec website.\n\nName: ' + name + '\nEmail: ' + email +
      (product ? '\nProduct: ' + product : '') + '\n\n' + message +
      '\n\nFiles attached: ' + (files.length || 'none') + '\nPress Reply to answer the customer.',
    attachments: attachments
  });
  return '';
}

function line(v, max) { return String(v || '').replace(/[\r\n]+/g, ' ').trim().slice(0, max); }

function underLimit() {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var store = PropertiesService.getScriptProperties(), today = new Date().toISOString().slice(0, 10);
    var saved = (store.getProperty('sent') || '').split('|'), n = saved[0] === today ? +saved[1] : 0;
    if (n >= DAILY_LIMIT) return false;
    store.setProperty('sent', today + '|' + (n + 1));
    return true;
  } finally { lock.releaseLock(); }
}

// Run this once from the editor: it asks for permission and sends one test email.
function testEmail() {
  send({name: 'Website test', email: TO, message: 'Test from the Ceratec quote form. No reply needed.',
    files: [{name: 'test.pdf', type: 'application/pdf', data: Utilities.base64Encode('test')}]});
}
