// Fetches the secret ICS feed, keeps only upcoming events, and writes the
// static events.json that the GitHub Pages site reads. The secret URL comes
// from the ICS_URL environment variable (a GitHub Actions secret in CI).
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { fetchUpcoming, HORIZON_DAYS } = require('../lib/events');

const outPath = process.argv[2] || path.join(__dirname, '..', 'public', 'events.json');
const ICS_URL = process.env.ICS_URL;

if (!ICS_URL || !ICS_URL.startsWith('http')) {
  console.error('ICS_URL is not set. Add it as a GitHub Actions secret or in .env.');
  process.exit(1);
}

fetchUpcoming(ICS_URL)
  .then((events) => {
    const payload = {
      generatedAt: new Date().toISOString(),
      horizonDays: HORIZON_DAYS,
      events,
    };
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(payload));
    console.log(`Wrote ${events.length} upcoming events to ${outPath}`);
  })
  .catch((err) => {
    console.error('Feed fetch failed:', err.message);
    process.exit(1);
  });
