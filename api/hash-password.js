#!/usr/bin/env node
// Makes the ADMIN_PASSWORD_HASH line for the API's .env. Asks for the password twice without
// echoing it, and prints only the hash.
//   node api/hash-password.js

import { hashPassword, MIN_PASSWORD } from './auth.js';

function ask(prompt) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    stdout.write(prompt);
    stdin.setRawMode?.(true);
    stdin.resume();
    let s = '';
    const onData = (buf) => {
      for (const ch of buf.toString('utf8')) {
        if (ch === '\r' || ch === '\n') { stdin.setRawMode?.(false); stdin.pause(); stdin.off('data', onData); stdout.write('\n'); return resolve(s); }
        if (ch === '\u0003') process.exit(130);
        if (ch === '\u007f') s = s.slice(0, -1); else s += ch;
      }
    };
    stdin.on('data', onData);
  });
}

const a = await ask(`Admin password (at least ${MIN_PASSWORD} characters): `);
const b = await ask('Again: ');
if (a !== b) { console.error('They don’t match.'); process.exit(1); }
console.log(`ADMIN_PASSWORD_HASH=${await hashPassword(a)}`);
