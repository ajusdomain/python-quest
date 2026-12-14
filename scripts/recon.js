// Read-only Supabase reconnaissance. Never prints secrets.
require('dotenv').config();
const { Client } = require('pg');

const REF = 'mbfdmgcmvhunzaoyxdul';
const PWD = process.env.SUPABASE_DB_PASSWORD;
if (!PWD) { console.error('SUPABASE_DB_PASSWORD not set'); process.exit(1); }

const candidates = [
  `postgresql://postgres:${encodeURIComponent(PWD)}@db.${REF}.supabase.co:5432/postgres`,
  // session pooler candidates across regions
  ...['ap-south-1','ap-southeast-1','ap-southeast-2','us-east-1','us-east-2','us-west-1','eu-west-1','eu-central-1'].map(r =>
    `postgresql://postgres.${REF}:${encodeURIComponent(PWD)}@aws-0-${r}.pooler.supabase.com:5432/postgres`),
  ...['ap-south-1','ap-southeast-1','ap-southeast-2','us-east-1','us-east-2','us-west-1','eu-west-1','eu-central-1'].map(r =>
    `postgresql://postgres.${REF}:${encodeURIComponent(PWD)}@aws-0-${r}.pooler.supabase.com:6543/postgres`),
];

(async () => {
  for (const url of candidates) {
    const c = new Client({ connectionString: url, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 8000 });
    try {
      await c.connect();
      const r = await c.query('select version()');
      console.log('CONNECTED:', url.replace(/:[^:@]+@/, ':***@'));
      await c.end();
      process.env.DB_URL = url;
      require('fs').writeFileSync('.dburl.tmp', url);
      process.exit(0);
    } catch (e) {
      console.log('fail:', url.split('@')[1], '-', e.message.slice(0, 80));
      try { await c.end(); } catch {}
    }
  }
  console.error('NO CONNECTION SUCCEEDED');
  process.exit(2);
})();
