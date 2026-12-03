#!/usr/bin/env node
// Black Friday 2026 email. Usage (from the repo root):
//   node emails/black-friday-nov26/send.js draft                 create the SendGrid Single Send draft (no recipients, nothing sent)
//   node emails/black-friday-nov26/send.js test you@example.com  send ONE test email via the Mail Send API
//   node emails/black-friday-nov26/send.js schedule <singlesend-id> <list-id> --confirm   send to a list NOW
// Reads SENDGRID_* from .env.local. `schedule` refuses to run without --confirm.
const fs = require('fs'), path = require('path')
const env = {}
for (const l of fs.readFileSync('.env.local', 'utf8').split('\n')) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/); if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '').trim()
}
const KEY = env.SENDGRID_API_KEY, GROUP = Number(env.SENDGRID_UNSUBSCRIBE_GROUP_ID)
const SENDER_ID = 9499885 // verified sender "LTC" <info@listentruecrime.com>
const SUBJECT = 'Black Friday: 30% off all ListenTrueCrime merch'
const NAME = 'Black Friday 2026 - 30% off merch'
const dir = __dirname
const html = fs.readFileSync(path.join(dir, 'black-friday-email.html'), 'utf8')
const txt = fs.readFileSync(path.join(dir, 'black-friday-email.txt'), 'utf8')
const api = async (method, url, body) => {
  const r = await fetch('https://api.sendgrid.com' + url, { method, headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
  const t = await r.text(); if (!r.ok) throw new Error(`${method} ${url} ${r.status}: ${t}`)
  return { body: t ? JSON.parse(t) : {}, headers: r.headers }
}
// Mail Send API doesn't understand Single Send tags, so swap them for the Mail Send equivalents (test only).
const forTest = s => s
  .replace(/\{\{\{unsubscribe_preferences\}\}\}/g, '<%asm_preferences_raw_url%>')
  .replace(/\{\{\{unsubscribe\}\}\}/g, '<%asm_group_unsubscribe_raw_url%>')
  .replace(/\{\{Sender_Name\}\}, \{\{Sender_Address\}\}, \{\{Sender_City\}\}, \{\{Sender_State\}\} \{\{Sender_Zip\}\}/g, 'ListenTrueCrime, 64 Station Road, Hessle')
;(async () => {
  const [cmd, a, b, flag] = process.argv.slice(2)
  if (cmd === 'draft') {
    const { body } = await api('POST', '/v3/marketing/singlesends', { name: NAME, categories: ['black-friday-2026'], email_config: { subject: SUBJECT, html_content: html, plain_content: txt, generate_plain_content: false, editor: 'code', suppression_group_id: GROUP, sender_id: SENDER_ID } })
    console.log('Draft created:', body.id, '\nhttps://mc.sendgrid.com/single-sends/' + body.id)
  } else if (cmd === 'test') {
    if (!a || !a.includes('@')) throw new Error('give one test address')
    const { headers } = await api('POST', '/v3/mail/send', { personalizations: [{ to: [{ email: a }], subject: '[TEST] ' + SUBJECT }], from: { email: 'info@listentruecrime.com', name: 'Listen True Crime' }, content: [{ type: 'text/plain', value: forTest(txt) }, { type: 'text/html', value: forTest(html) }], categories: ['black-friday-2026-test'], asm: { group_id: GROUP } })
    console.log('Test sent to', a, 'x-message-id:', headers.get('x-message-id'))
  } else if (cmd === 'schedule') {
    if (flag !== '--confirm') throw new Error('Refusing: add --confirm to send to a real list')
    await api('PUT', `/v3/marketing/singlesends/${a}`, { send_to: { list_ids: [b] } })
    await api('PUT', `/v3/marketing/singlesends/${a}/schedule`, { send_at: 'now' })
    console.log('Scheduled to send now:', a)
  } else console.log('usage: draft | test <email> | schedule <id> <list-id> --confirm')
})().catch(e => { console.error(e.message); process.exit(1) })
