// Netlify build step: writes js/config.js from environment variables.
// The anon key is meant to be public; Row Level Security in Supabase protects the data.
const fs = require('fs');
const path = require('path');
const url = process.env.SUPABASE_URL || '';
const key = process.env.SUPABASE_ANON_KEY || '';
if (!url || !key) console.warn('SUPABASE_URL / SUPABASE_ANON_KEY not set: the site will run in demo mode.');
const out = `// Generated at build time. Do not edit on Netlify.\nexport const SUPABASE_URL = ${JSON.stringify(url)};\nexport const SUPABASE_ANON_KEY = ${JSON.stringify(key)};\n`;
fs.writeFileSync(path.join(__dirname, '..', 'js', 'config.js'), out);
console.log('Wrote js/config.js', url ? `for ${url}` : '(demo mode)');
