import dotenv from 'dotenv';
import OpenAI from 'openai';

dotenv.config();

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const allowedActions = new Set(['support', 'script', 'resource']);

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

function sanitizeNote(note) {
  const trimmed = typeof note === 'string' ? note.trim() : '';

  if (!trimmed) {
    throw new ValidationError('Please share a few words about what you need so the assistant can help.');
  }

  if (trimmed.length < 3) {
    throw new ValidationError('Please share a little more context so the assistant can help.');
  }

  if (trimmed.length > 280) {
    throw new ValidationError('Please keep your message under 280 characters.');
  }

  return trimmed;
}

export function validateAssistantInput({ action, note }) {
  if (typeof action !== 'string' || !allowedActions.has(action)) {
    throw new ValidationError('Please choose a valid support action.');
  }

  return {
    action,
    note: sanitizeNote(note),
  };
}

function buildFallbackReply({ action, note }) {
  const normalized = note.toLowerCase();
  const isUrgent = normalized.includes('panic') || normalized.includes('unsafe') || normalized.includes('urge');
  const grounding = isUrgent
    ? 'Take one slow breath and focus on the next minute only.'
    : 'Take one small step and give yourself a brief pause before deciding anything else.';

  const actionLabel = {
    support: 'Supportive response',
    script: 'Personalized script',
    resource: 'Practical guidance',
  }[action] || 'Supportive response';

  return `${actionLabel}: I heard that you need help with ${note}.\nGrounding: ${grounding}\nNext step: Keep the next action simple, concrete, and easy to follow.`;
}

export async function generateAssistantReply(input) {
  const validated = validateAssistantInput(input);

  if (!openai) {
    return buildFallbackReply(validated);
  }

  const systemPrompt = [
    'You are CalmPath AI, a calm and supportive assistant for recovery and caregiving support.',
    'Respond with a short, compassionate message that is practical and non-judgmental.',
    'Use plain language and include one grounding step and one small next step.',
    'Do not provide medical diagnosis or emergency instructions beyond safe, supportive guidance.',
  ].join(' ');

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.7,
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `Action: ${validated.action}\nUser note: ${validated.note}`,
      },
    ],
  });

  const content = completion.choices?.[0]?.message?.content?.trim();
  return content || buildFallbackReply(validated);
}
