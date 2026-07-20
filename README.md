# whereami

A little dashboard so Jolene can see what Will is up to. It shows the next two
weeks from his Google Calendar, upcoming events only. Past events are filtered
out before anything is published.

## How it works

- A GitHub Action runs every 30 minutes (and on every push). It fetches the
  calendar's secret iCal feed, keeps only events that haven't ended yet, and
  writes them to `events.json`.
- The static site in `public/` is deployed to GitHub Pages along with that
  JSON. The secret feed URL lives in the `ICS_URL` Actions secret and never
  appears in the repo or the published site.
- The page also hides anything that ended since the last sync, so nothing
  stale shows between rebuilds.

## Local development

```
npm install
npm start        # dev server on http://localhost:3117
```

Create a `.env` file (gitignored) with:

```
ICS_URL=your secret iCal address from Google Calendar settings
```

## Note

The published site is public. Anyone with the link can see the upcoming
events, so keep the link between us.
