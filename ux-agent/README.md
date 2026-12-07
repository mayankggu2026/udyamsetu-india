# UX agent

Walks the app like a first-time phone user, once per language (all 11), and writes
`ux-agent/report/report.md` plus screenshots of every step.

```bash
npm run build && PORT=3100 NODE_ENV=production npx tsx server.ts &
npm run ux-agent                                  # all 11 languages
LANGS=hi,ta npm run ux-agent                      # some languages
BASE_URL=https://udyamsetu-india.onrender.com npm run ux-agent   # the live site
```

It checks: reaches the 5-card roadmap, city understood, time taken, page errors, sideways
scrolling on a 360px phone, tiny tap targets, buttons with no name, English left on a
local-language screen, typing-box hint language, page language tag.
It types its answers (no microphone), so voice accuracy still needs real people on a phone.
