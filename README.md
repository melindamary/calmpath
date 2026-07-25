# CalmPath AI

**Instant recovery and caregiver support for Kerala, India — powered by Gemini AI.**

CalmPath AI is a zero-typing mental wellness tool designed for individuals navigating substance use recovery and for their family caregivers. A single tap generates a grounded, compassionate AI response in seconds — no account, no lengthy forms, no barriers.

---

## Features

| Feature | Details |
|---|---|
| **1-Tap Scenario Chips** | Pre-filled crisis scenarios — zero typing required |
| **3 Support Modes** | *Support me now* · *Create a script* · *Need guidance* |
| **Structured AI Responses** | Responses parsed into visual section cards (Grounding, Script, Steps) |
| **Read Aloud (TTS)** | Browser Speech Synthesis with `en-IN` / `ml-IN` voice preference |
| **Copy to Clipboard** | One-tap copy for caregiver communication scripts |
| **Kerala Helplines** | DISHA 1056 · Tele-MANAS 14416 · KIRAN 1800-599-0019 always visible |
| **Graceful Fallback** | Works without API key using structured offline responses |

---

## Tech Stack

- **Frontend**: React 18 + Vite, Vanilla CSS
- **Backend**: Node.js + Express REST API
- **AI**: Google Gemini API (`gemini-2.5-flash` with multi-model fallback)
- **TTS**: Web Speech API (`SpeechSynthesis`)
- **Testing**: Node.js built-in `node:test` framework

---

## Getting Started

### Prerequisites

- Node.js 20+
- A Google Gemini API key (get one free at [aistudio.google.com](https://aistudio.google.com))

### Installation

```bash
npm install
```

### Configuration

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_key_here
```

> If `GEMINI_API_KEY` is not set, the app uses built-in structured fallback responses and works fully offline.

### Development

```bash
npm run dev
```

Starts both the Vite frontend (`localhost:5173`) and the Express backend (`localhost:3001`) concurrently.

---

## Running Tests

```bash
npm test
```

The test suite uses Node's built-in `node:test` framework (no additional dependencies required).

### Test Coverage

| Suite | Tests |
|---|---|
| Input & Action Validation | 8 tests — valid inputs, boundary values, error cases |
| Response Generation & Formatting | 4 tests — live AI or fallback structured output |
| Response Parser Unit Tests | 8 tests — section parsing, edge cases, case-insensitivity |

---

## Project Structure

```
calmpath/
├── src/
│   ├── App.jsx              # Root React component
│   ├── main.jsx             # React entry point
│   ├── styles.css           # Vanilla CSS design system
│   └── lib/
│       ├── assistantApi.js  # Frontend API client
│       └── responseParser.js # Shared AI response parser utility
├── server/
│   ├── server.js            # Express server entry point
│   └── assistantService.js  # Input validation & Gemini API integration
├── test/
│   └── assistantService.test.js  # Full test suite
├── api/                     # Vercel serverless function adapter
└── index.html               # App shell with SEO metadata
```

---

## Crisis Resources (Kerala & India)

| Helpline | Number | Hours |
|---|---|---|
| DISHA Kerala | **1056** | 24/7 |
| Tele-MANAS | **14416** | 24/7 |
| KIRAN De-Addiction | **1800-599-0019** | 24/7 |

---

## Deployment

The project is configured for **Vercel** deployment via `vercel.json`. The `/api/assistant` route is handled by a serverless function in `/api/`.

```bash
vercel deploy
```