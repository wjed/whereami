// Local dev server. Serves the same static site as GitHub Pages, but builds
// events.json on the fly from the secret ICS feed instead of at deploy time.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const { fetchUpcoming, HORIZON_DAYS } = require('./lib/events');

const app = express();
const PORT = process.env.PORT || 3117;
const ICS_URL = process.env.ICS_URL;
const CACHE_MS = 5 * 60 * 1000;

if (!ICS_URL || !ICS_URL.startsWith('http')) {
  console.error('Set ICS_URL in .env to your secret iCal address first.');
  process.exit(1);
}

let cache = { at: 0, events: null };

// Registered before the static middleware so it wins over any stale
// public/events.json left behind by a local build.
app.get('/events.json', async (req, res) => {
  try {
    const now = Date.now();
    if (!cache.events || now - cache.at > CACHE_MS) {
      cache = { at: now, events: await fetchUpcoming(ICS_URL) };
    }
    res.json({
      generatedAt: new Date().toISOString(),
      horizonDays: HORIZON_DAYS,
      events: cache.events,
    });
  } catch (err) {
    console.error('Feed fetch failed:', err.message);
    res.status(502).json({ error: 'Could not load the calendar feed' });
  }
});

app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`whereami running on http://localhost:${PORT}`);
});
