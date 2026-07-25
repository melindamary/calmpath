import dotenv from 'dotenv';

dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const ALLOWED_ACTIONS = new Set(['support', 'script', 'resource']);

/**
 * Custom error class for API input validation errors.
 */
export class ValidationError extends Error {
  /**
   * @param {string} message - Validation error description.
   */
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Sanitizes and enforces length boundaries on user prompt notes.
 * Provides action-aware default prompts for zero-typing interaction.
 *
 * @param {string} [note] - User note context string.
 * @param {string} [action='support'] - Selected action identifier.
 * @returns {string} Sanitized prompt note string.
 * @throws {ValidationError} If note exceeds maximum character limits.
 */
function sanitizeNote(note, action = 'support') {
  const trimmed = typeof note === 'string' ? note.trim() : '';

  if (!trimmed) {
    const defaultNotes = {
      support: 'I need immediate grounding support for a high-stress moment.',
      script: 'I need a clear, calm spoken de-escalation script.',
      resource: 'I need practical steps and recovery guidance.',
    };
    return defaultNotes[action] || defaultNotes.support;
  }

  if (trimmed.length > 280) {
    throw new ValidationError('Please keep your message under 280 characters.');
  }

  return trimmed;
}

/**
 * Validates action type and sanitizes payload notes for assistant processing.
 *
 * @param {Object} input - Incoming API request payload.
 * @param {string} input.action - Requested support action ('support' | 'script' | 'resource').
 * @param {string} [input.note] - Optional user context string.
 * @returns {{ action: string, note: string }} Validated payload object.
 * @throws {ValidationError} If action is invalid or payload exceeds constraints.
 */
export function validateAssistantInput({ action, note }) {
  if (typeof action !== 'string' || !ALLOWED_ACTIONS.has(action)) {
    throw new ValidationError('Please choose a valid support action.');
  }

  return {
    action,
    note: sanitizeNote(note, action),
  };
}

/**
 * Generates a structured fallback response when API keys or network calls are unavailable.
 *
 * @param {{ action: string, note: string }} input - Validated action and note object.
 * @returns {string} Action-tailored structured response string.
 */
function buildFallbackReply({ action, note }) {
  const normalized = note.toLowerCase();
  const isUrgent = normalized.includes('panic') || normalized.includes('unsafe') || normalized.includes('urge') || normalized.includes('craving');

  if (action === 'support') {
    const grounding = isUrgent
      ? 'Grounding Exercise: Sit comfortably, place your hand over your heart, and take 3 deep, 4-second breaths. Focus exclusively on the next 60 seconds.'
      : 'Grounding Exercise: Name 3 objects you can see around you right now, and take one slow, deliberate breath.';

    return [
      `Support Response: I hear you regarding "${note}". You are safe right now.`,
      grounding,
      'Reassurance: Remember that cravings and distress come in waves—they peak and then pass. You do not have to act on this feeling.',
      'Immediate Step: Step away from your current stressor for 5 minutes and drink a glass of water.',
    ].join('\n\n');
  }

  if (action === 'script') {
    return [
      `Personalized Communication Script (For "${note}"):`,
      'Spoken Script: "Right now, I am feeling overwhelmed and I need a moment to pause. I want to handle this safely and calmly, so please give me 10 minutes to steady myself."',
      'Delivery Tip: Speak in a calm, steady voice. Keep your shoulders relaxed and maintain a neutral posture.',
    ].join('\n\n');
  }

  return [
    `Practical Guidance (For "${note}"):`,
    'Recommended Focus: Prioritize immediate physical and emotional safety before making any decisions.',
    '3 Practical Steps:',
    ' 1. Reach out to a trusted peer, sponsor, or family member.',
    ' 2. Change your physical environment (go outside or move to a quiet room).',
    ' 3. Engage in a low-cognitive-load activity like walking or listening to calming audio.',
    'Safety Reminder: If you or someone you care for is in crisis, call DISHA Kerala 1056 or Tele-MANAS 14416 immediately.',
  ].join('\n\n');
}

/**
 * Constructs system instructions tailored to the selected recovery action.
 *
 * @param {string} action - Action identifier.
 * @returns {string} Formatted system prompt instruction.
 */
function getSystemInstruction(action) {
  switch (action) {
    case 'support':
      return [
        'You are CalmPath AI, an empathetic crisis recovery and caregiving assistant.',
        'Your goal is to help individuals navigating substance use recovery or high stress moments.',
        'Provide a concise, compassionate response formatted cleanly as:',
        'Support Response: A warm, empathetic acknowledgment of their exact situation.',
        'Grounding Exercise: A 1-2 sentence soothing focus prompt or breathing exercise.',
        'Reassurance: A gentle, non-judgmental acknowledgment that feelings peak and pass.',
        'Immediate Step: 1 tiny, actionable step to stay safe and steady right now.',
        'Keep total output under 150 words. Do not give medical diagnoses.',
      ].join(' ');

    case 'script':
      return [
        'You are CalmPath AI, a specialized communication assistant for recovery and caregiving.',
        'Create a brief, clear, first-person spoken script that the user can read out loud to themselves or say to a loved one.',
        'Format cleanly as:',
        'Spoken Script: Exact words to say out loud (calm, setting healthy boundaries or asking for support).',
        'Delivery Tip: 1 quick suggestion on tone of voice or body posture.',
        'Keep the script clear, direct, and under 120 words.',
      ].join(' ');

    case 'resource':
      return [
        'You are CalmPath AI, a practical recovery guide for individuals and caregivers.',
        'Provide structured, actionable recovery guidance based on the user request:',
        'Recommended Focus: The single most important focus right now.',
        '3 Practical Steps: Short bullet points of concrete actions to take immediately.',
        'Safety Reminder: A brief note reminding the user to seek immediate professional crisis help if needed.',
        'Keep total output concise and under 150 words.',
      ].join(' ');

    default:
      return 'You are CalmPath AI, a calm and supportive assistant for recovery and caregiving support.';
  }
}

/**
 * Invokes Google Gemini REST API with multi-model fallback resolution.
 *
 * @param {{ action: string, note: string }} input - Validated input payload.
 * @returns {Promise<string|null>} Resolved AI response string, or null on failure.
 */
async function callGeminiApi({ action, note }) {
  if (!GEMINI_API_KEY) {
    console.warn('GEMINI_API_KEY is not defined in environment variables. Using dynamic fallback response.');
    return null;
  }

  const systemInstruction = getSystemInstruction(action);
  const userPrompt = `Action Type: ${action}\nUser Request: ${note}`;

  const modelsToTry = [
    'gemini-2.5-flash',
    process.env.GEMINI_MODEL,
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
    'gemini-1.5-flash',
    'gemini-1.5-pro',
  ].filter(Boolean);

  const uniqueModels = [...new Set(modelsToTry)];

  for (const model of uniqueModels) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      const response = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 500,
          },
        }),
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        continue;
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

      if (text) {
        return text;
      }
    } catch {
      clearTimeout(timeoutId);
      // Quiet fallback — try next model.
    }
  }

  return null;
}

/**
 * Primary entry point for assistant reply generation.
 * Validates input, attempts Gemini API generation, and falls back gracefully if unreachable.
 *
 * @param {Object} input - Incoming payload.
 * @returns {Promise<string>} Structured assistant reply text.
 */
export async function generateAssistantReply(input) {
  const validated = validateAssistantInput(input);
  const aiReply = await callGeminiApi(validated);

  return aiReply || buildFallbackReply(validated);
}
