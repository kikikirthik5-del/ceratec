// Runs quote-mailer.gs against stand-ins for the Google services. Sends nothing.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const sent = [], props = {};
const ctx = vm.createContext({
  console: {error() {}},
  MailApp: {sendEmail: m => sent.push(m)},
  Utilities: {base64Decode: s => Buffer.from(s, 'base64'), newBlob: (bytes, type, name) => ({bytes, type, name})},
  LockService: {getScriptLock: () => ({waitLock() {}, releaseLock() {}})},
  PropertiesService: {getScriptProperties: () => ({getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }})},
  ContentService: {MimeType: {JSON: 'json'}, createTextOutput: t => ({setMimeType: () => t})},
});
vm.runInContext(fs.readFileSync(path.join(__dirname, 'quote-mailer.gs'), 'utf8'), ctx);
const post = d => JSON.parse(ctx.doPost({postData: {contents: typeof d === 'string' ? d : JSON.stringify(d)}}));
const file = (name, n = 3) => ({name, type: 'application/pdf', data: Buffer.alloc(n, 7).toString('base64')});
const good = {name: 'Asha', email: 'asha@example.com', product: 'Step drill', message: '10 mm\n20 pcs', files: [file('a.pdf')]};

assert.deepEqual(post(good), {ok: true});
assert.equal(sent[0].to, 'sales@toolflotechnologies.com');
assert.equal(sent[0].replyTo, 'asha@example.com');
assert.equal(sent[0].subject, 'Quote request: Step drill from Asha');
assert.equal(sent[0].attachments[0].bytes.length, 3);
assert(post({...good, name: 'A\r\nBcc: x@y.z'}).ok && !/[\r\n]/.test(sent[1].subject));
const refused = [{...good, email: 'a@b.c,d@e.f'}, {...good, message: ' '}, {...good, files: [file('x.exe')]}, {...good, files: [file('a.pdf', 16e6)]}, {...good, files: Array(11).fill(file('a.pdf'))}, 'not json', 'null'];
for (const d of refused) assert.equal(post(d).ok, false);
assert(post({...good, website: 'bot'}).ok);
assert.equal(sent.length, 2, 'refused and bot requests must not send');
for (let i = 0; i < 100; i++) post(good);
assert.equal(sent.length, 80, 'daily limit');
console.log('quote-mailer: all checks passed');
