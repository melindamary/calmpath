# Implementation Plan - CalmPath AI

## Project Overview

**CalmPath AI** is a multi-modal, GenAI-powered recovery and caregiving platform designed to support individuals navigating substance use disorders and their families during moments of acute stress, craving triggers, or crisis. When cognitive load is highest, traditional interfaces fail because users cannot process dense text or navigate multi-step forms. 

CalmPath AI addresses this challenge by delivering immediate, action-structured interventions—including soothing grounding exercises, real-time spoken de-escalation scripts, and prioritized recovery steps—powered by Google Gemini GenAI. The application is built with a resilient hybrid architecture that runs seamlessly both locally and as a Vercel Serverless application.

---

## Final Architecture

CalmPath AI utilizes a **Hybrid Client-Server and Serverless Architecture**. The React single-page application (SPA) communicates over HTTPS/REST with an API layer that executes securely on Node.js locally or as Vercel Serverless Functions in production.

```
+-------------------------------------------------------------------------+
|                              CLIENT LAYER                               |
|                     React 18 + Vite SPA (Port 3000)                     |
|            - Dark Soothing Aesthetic System (src/styles.css)            |
|            - Action Selector & Context Input (src/App.jsx)             |
|            - API Client Abstraction (src/lib/assistantApi.js)           |
+-------------------------------------------------------------------------+
                                    |
                           HTTP POST /api/assistant
                                    |
     +------------------------------+------------------------------+
     | (Local Environment)                                         | (Production Vercel)
     v                                                             v
+------------------------------------+             +------------------------------------+
|          EXPRESS BACKEND           |             |     VERCEL SERVERLESS FUNCTION     |
|      server/server.js (Port 3001)  |             |          api/assistant.js           |
+------------------------------------+             +------------------------------------+
     |                                                             |
     +------------------------------+------------------------------+
                                    v
+-------------------------------------------------------------------------+
|                           ASSISTANT SERVICE                             |
|                       server/assistantService.js                        |
|            - Input Validation & Sanitization (280 char limit)           |
|            - Action-Specific Prompt Engineering (Support/Script/Resource)|
|            - Multi-Model Resolution Engine (Gemini 2.5/2.0/1.5 Flash)   |
|            - Resilient Dynamic Fallback Generator                       |
+-------------------------------------------------------------------------+
                                    |
                    HTTPS / REST (v1beta API Key Auth)
                                    v
+-------------------------------------------------------------------------+
|                      GOOGLE GEMINI GENERATIVE AI                        |
|                 gemini-2.5-flash / gemini-2.0-flash                    |
+-------------------------------------------------------------------------+
```

---

## Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend UI** | React 18, Vite | Responsive, fast rendering single-page user interface |
| **Styling** | Vanilla CSS3 | Dark-mode glassmorphic aesthetic with custom design tokens |
| **Local Server** | Node.js, Express, CORS, Dotenv | Local development API server and middleware |
| **Serverless Engine** | Vercel Serverless Functions | Production backend execution with zero infrastructure maintenance |
| **AI Engine** | Google Gemini API (`gemini-2.5-flash`) | Core generative engine for grounding, scripts, and recovery plans |
| **Build & Dev Tooling**| Vite, Concurrently | Simultaneous multi-service local development |

---

## Folder Structure

```
calmpath/
├── api/                        # Vercel Serverless API Endpoints
│   ├── assistant.js            # Main AI handler for Vercel deployment
│   └── health.js               # Health check endpoint for monitoring
├── server/                     # Express Backend Server (Local Development)
│   ├── assistantService.js     # Core AI service logic, validation & Gemini calls
│   └── server.js               # Express app initialization & route registration
├── src/                        # React Frontend Source
│   ├── lib/
│   │   └── assistantApi.js     # Client API abstraction wrapper for /api/assistant
│   ├── App.jsx                 # Primary application component & state management
│   ├── main.jsx                # React root mount entry point
│   └── styles.css              # Global design system & layout styles
├── .env                        # Local environment variables (GEMINI_API_KEY)
├── index.html                  # HTML5 document entrypoint
├── package.json                # Project dependencies & build scripts
├── vercel.json                 # Vercel deployment routing configuration
└── vite.config.js              # Vite server & proxy configuration
```

---

## Implemented Features

### 1. Action-Structured Emergency & Recovery Interventions

* **Objective**: Provide immediate emotional grounding and safety reassurance during moments of acute craving, stress, or panic.
* **Components Involved**: [`src/App.jsx`](file:///c:/Users/Melinda/Projects/WarmUp%20Challenge/calmpath/src/App.jsx), [`src/lib/assistantApi.js`](file:///c:/Users/Melinda/Projects/WarmUp%20Challenge/calmpath/src/lib/assistantApi.js), [`server/assistantService.js`](file:///c:/Users/Melinda/Projects/WarmUp%20Challenge/calmpath/server/assistantService.js).
* **Backend Logic**: Validates input, sanitizes user notes, and maps the request to the `support` action type.
* **AI Integration**: Configures Gemini system instructions to enforce a structured response containing:
  1. *Support Response*: A warm, empathetic acknowledgment.
  2. *Grounding Exercise*: A 1-2 sentence soothing focus prompt or breathing exercise.
  3. *Reassurance*: A gentle, non-judgmental acknowledgment that cravings peak and pass.
  4. *Immediate Step*: 1 tiny, actionable step to stay safe in the present moment.
* **User Flow**:
  1. User selects **"Support me now"**.
  2. User enters context (e.g., *"I feel an intense craving right now"*).
  3. User taps **"Get support"**.
  4. Structured grounding intervention is formatted and displayed in real-time.

---

### 2. Personalized De-escalation & Communication Scripts

* **Objective**: Equip caregivers and individuals in recovery with exact spoken words to set boundaries or ask for support during high-tension moments.
* **Components Involved**: [`src/App.jsx`](file:///c:/Users/Melinda/Projects/WarmUp%20Challenge/calmpath/src/App.jsx), [`server/assistantService.js`](file:///c:/Users/Melinda/Projects/WarmUp%20Challenge/calmpath/server/assistantService.js).
* **Backend Logic**: Receives the `script` action request and prepares a specialized system prompt for first-person communication.
* **AI Integration**: Gemini generates a clean spoken dialogue format:
  1. *Spoken Script*: Exact words to read out loud (calm, boundary-setting).
  2. *Delivery Tip*: Guidance on vocal tone, pace, and posture.
* **User Flow**:
  1. User selects **"Create a script"**.
  2. User enters context (e.g., *"Need to tell my family member I need 10 minutes to calm down"*).
  3. System generates a calm, ready-to-read script.

---

### 3. Practical Recovery Guidance & Priority Action Plans

* **Objective**: Reduce cognitive load by presenting structured, prioritized next steps when users feel overwhelmed by decision fatigue.
* **Components Involved**: [`src/App.jsx`](file:///c:/Users/Melinda/Projects/WarmUp%20Challenge/calmpath/src/App.jsx), [`server/assistantService.js`](file:///c:/Users/Melinda/Projects/WarmUp%20Challenge/calmpath/server/assistantService.js).
* **Backend Logic**: Maps request to `resource` action, applying prompt constraints for bulleted action items.
* **AI Integration**: Generates:
  1. *Recommended Focus*: The single primary goal right now.
  2. *3 Practical Steps*: Short, actionable bullet points.
  3. *Safety Reminder*: Professional crisis help guidance.
* **User Flow**:
  1. User selects **"Need guidance"**.
  2. User submits situation -> Receives concise 3-step action plan.

---

### 4. Multi-Environment Hybrid Deployment (Express + Vercel Serverless)

* **Objective**: Ensure seamless execution across local development and production cloud hosting without code duplication.
* **Components Involved**: [`api/assistant.js`](file:///c:/Users/Melinda/Projects/WarmUp%20Challenge/calmpath/api/assistant.js), [`server/server.js`](file:///c:/Users/Melinda/Projects/WarmUp%20Challenge/calmpath/server/server.js), [`vercel.json`](file:///c:/Users/Melinda/Projects/WarmUp%20Challenge/calmpath/vercel.json).
* **Backend Logic**: Shared backend business logic in `assistantService.js` is consumed by both the Express server (`/server/server.js`) and Vercel Serverless Functions (`/api/assistant.js`).
* **AI Integration**: Transparently resolves `GEMINI_API_KEY` across environment configurations.
* **User Flow**: Identical API experience regardless of environment.

---

## API Design

### POST `/api/assistant`

Processes user requests and generates AI interventions.

* **Request Body**:
  ```json
  {
    "action": "support | script | resource",
    "note": "User context string (3 to 280 characters)"
  }
  ```

* **Success Response (200 OK)**:
  ```json
  {
    "message": "Structured AI response string with grounding/script/guidance formatting."
  }
  ```

* **Error Response (400 Bad Request / 500 Internal Error)**:
  ```json
  {
    "error": "Error description message."
  }
  ```

### GET `/api/health`

Health check endpoint for platform monitoring.

* **Success Response (200 OK)**:
  ```json
  {
    "status": "ok"
  }
  ```

---

## Security Considerations

1. **Zero Client API Key Exposure**: The `GEMINI_API_KEY` is loaded exclusively in server-side process environments (`process.env`) and is never embedded in browser JavaScript bundles.
2. **Input Sanitization & Boundary Validation**:
   - Strict string trimming and length bounds enforcement (3 to 280 characters).
   - Action whitelist validation (`Set(['support', 'script', 'resource'])`) preventing parameter tampering.
3. **CORS Protections**: Explicit CORS header management configured in both Express middleware and Vercel serverless functions.
4. **Safety System Instructions**: AI prompts explicitly prohibit medical diagnoses, keeping guidance strictly within supportive, non-clinical parameters.

---

## Testing Strategy

1. **Unit & API Testing**:
   - Programmatic verification using Node test scripts to validate `generateAssistantReply()` across all action types.
   - HTTP endpoint testing verifying 200 OK responses and proper 400 validation error responses.
2. **Model Resolution & Resilience Testing**:
   - Verified automated model fallback pipeline (`gemini-2.5-flash` -> `gemini-2.0-flash` -> `gemini-1.5-flash`).
   - Verified that network failures gracefully invoke the dynamic structured fallback generator without crashing the server.
3. **Cross-Browser UI Testing**:
   - Validated layout responsiveness, state handling, and multi-line CSS text rendering (`white-space: pre-wrap`).

---

## Deployment Strategy

* **Frontend**: Deployed to Vercel as a Vite static web build (`npm run build`).
* **Backend**: Deployed to Vercel as Serverless Functions (`api/assistant.js`).
* **Environment Configuration**: `GEMINI_API_KEY` configured in Vercel Environment Variables settings.
* **Local Development**: Driven by `npm run dev` (`concurrently` running Vite on port 3000 and Express with `node --watch` on port 3001).

---

## Known Limitations

1. **API Quota Dependence**: Dependent on Google Gemini API free-tier quotas (mitigated by automated multi-model retries and rich structured fallback engine).
2. **Browser Audio**: Currently relies on visual text rendering; hands-free Web Speech API can be added as a client-side enhancement.

---

## Future Enhancements

1. **Zero-Typing Quick Situation Chips**: 1-tap preset scenario buttons (*"Craving Spike"*, *"Caregiver Conflict"*, *"Panic Grounding"*) to eliminate typing completely during acute distress.
2. **Browser Multimodal Audio (Web Speech API)**: Built-in text-to-speech button to read scripts out loud hands-free.
3. **Contextual Crisis Bar**: Persistent emergency helpline access (988 Lifeline & SAMHSA 1-800-662-4357) for immediate safety compliance.
