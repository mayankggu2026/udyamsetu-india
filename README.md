# UdyamSetu India (उद्यमसेतु)

**Speak your business idea in your own language, and get your setup roadmap, from Udyam registration to a bank loan.**

Theme: **Livelihoods and small business**

## The problem
Small entrepreneurs in India, especially in tier-2/3 towns and villages, have to understand Udyam registration, GST, state and central subsidy schemes, project reports and bank loan paperwork. Today this means long English forms, or paying a middleman for registrations that are free. Many people find it far easier to explain their idea out loud, in their own language, than to type it into a form.

## The one core flow (done by voice)
The home screen asks four short questions. The user answers each one by speaking:

1. **Your business idea?** "Silai ka kaam shuru karna hai" (tailoring)
2. **Where?** "Lucknow" (a city is enough; the app works out the state)
3. **Total budget?** "Dus lakh", "15 लाख" or "1.5 crore"
4. **Who owns it?** "Mahila", "OBC", "SHG" or "general"

The app then shows **5 plain-language cards**, each with a Listen button that reads it aloud:
1. Udyam registration (free, official portal)
2. Licences and GST
3. Indicative central and state subsidies
4. A bank-ready project report and loan estimate
5. The nearest District Industries Centre

Below the cards, two collapsed sections add a **How to start** step-by-step guide (every business) and an **Export and growth** card (only for businesses where export is realistic, such as food, handloom, jewellery or IT services). Both have a Listen button, official links and an "Indicative, confirm with DIC/DGFT" line. They are written in English, Hindi and Marathi; the other 8 languages see them in English for now. Schemes that have ended are never shown, and schemes whose status is not confirmed say only "ask your DIC".

The user can then ask follow-up questions by voice and hear the answers.

Built to be safe with real users:
- Every new user starts fresh. No demo details carry over.
- If the app cannot tell the state or the budget from what was said, it asks again instead of guessing, because subsidies depend on both.
- Amounts are shown as indicative, with links to the official .gov.in sources.

Language support:
- **Full voice journey (speak and listen): Hindi, Marathi and English.** Marathi is read aloud with a Hindi voice when the device has no Marathi voice.
- **Screens, the four questions, answer understanding and the 5 cards: all 11 languages** (English, Hindi, Marathi, Bengali, Telugu, Tamil, Gujarati, Kannada, Malayalam, Punjabi, Odia).
- **Spoken replies in the other 8 languages** depend on the device having a voice for that language (most Android phones do; most Windows laptops do not). When none is available, the app says so and shows the answer as text.
- **Key safety answers** (machinery bought before loan sanction, double subsidy, paying agents for free registrations) are understood and answered in Hindi, Marathi and English; other languages get them in English for now.

Deeper tools (project report, compliance check, legal letters, scheme updates) sit under "Advanced tools" below the home screen.

## Run it (one command)
Requirements: Docker with Docker Compose.

```bash
docker compose up
```

Then open http://localhost:3000

No `.env` file and no API key are needed to start. Without a key, the AI features fall back to the built-in rule engine, and the live Gemini voice session shows that the key is not set.

## Environment variables
Copy `.env.example` to `.env` only if you want the AI features. All variables are optional.

| Variable | Required | What it does |
|---|---|---|
| `GEMINI_API_KEY` | No | Google Gemini API key. Turns on AI speech-to-text, text-to-speech, the live voice advisor and AI-written summaries. Without it the app uses its rule engine. |
| `APP_URL` | No | Public URL where the app is hosted. Defaults to `http://localhost:3000`. |
| `PORT` | No | Port the server listens on. Defaults to `3000`. |
| `NODE_ENV` | No | `production` serves the built app (set by Docker). `development` runs the Vite dev server. |
| `DISABLE_HMR` | No | Development only. `true` turns off hot reload and file watching. |
| `EXPERT_DESK_KEY` | No | Secret that opens the expert desk. Left empty, the desk is closed and each user only ever sees their own support tickets. |

The Firebase web configuration in `firebase-applet-config.json` is the public client configuration used for optional Google sign-in and saving a user's dossier. It is not a server secret; access is controlled by `firestore.rules`.

## Run without Docker (for development)
```bash
npm install
npm run dev
```

## Tests
```bash
npm test
```

## Tech stack
- Front end: React 19, Vite, Tailwind CSS, Recharts, jsPDF
- Server: Node.js 22, Express, WebSockets (`server.ts`)
- AI (optional): Google Gemini via `@google/genai`, with a rule-based fallback
- Storage (optional): Firebase Authentication and Firestore

## Third-party dependencies and risks
- **Google Gemini** (speech, text-to-speech, advisor): paid per use; if unavailable, the rule engine still answers.
- **Browser Web Speech API**: quality varies by browser and language.
- **Firebase**: optional sign-in and saved dossiers.
- **Scheme data**: kept in `src/data/`; it must be checked against official sources and updated regularly.
