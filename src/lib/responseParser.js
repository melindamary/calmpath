/**
 * @fileoverview
 * Shared response parsing utilities for CalmPath AI.
 * Separated into their own module so they can be imported by both the UI
 * and the test suite without pulling in any React dependencies.
 */

/** Section heading keywords emitted by the AI system prompt. */
export const SECTION_HEADINGS = [
  'Grounding Exercise',
  'Support Response',
  'Spoken Script',
  'Immediate Step',
  'Practical Steps',
  'Recovery Steps',
  'Affirmation',
  'Breathing Exercise',
  'Resources',
  'Next Step',
  'Action Plan',
  'Reassurance',
  'Recommended Focus',
  'Delivery Tip',
  'Safety Reminder',
  '3 Practical Steps',
];

/**
 * Splits a flat AI response string into titled sections based on known heading
 * keywords. Falls back to a single unsectioned block when no headings match,
 * ensuring the function always returns a usable structure.
 *
 * @param {string} text - Raw AI-generated response string.
 * @returns {{ heading: string; body: string }[]} Array of parsed sections.
 *   Each element has:
 *   - `heading` {string} - Section title (empty string for unheaded preamble).
 *   - `body` {string} - Trimmed section body text.
 *
 * @example
 * parseResponseSections('Grounding Exercise: Take 3 deep breaths.\n\nReassurance: You are safe.')
 * // → [
 * //     { heading: 'Grounding Exercise', body: 'Take 3 deep breaths.' },
 * //     { heading: 'Reassurance',        body: 'You are safe.' },
 * //   ]
 *
 * @example
 * parseResponseSections('Just a plain paragraph with no headings.')
 * // → [{ heading: '', body: 'Just a plain paragraph with no headings.' }]
 */
export function parseResponseSections(text) {
  if (!text || typeof text !== 'string') return [];

  // Build a regex that matches any known heading followed by a colon.
  const escapedHeadings = SECTION_HEADINGS.map((h) =>
    h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  );
  const headingPattern = new RegExp(`(${escapedHeadings.join('|')}):`, 'gi');

  const parts = text.split(headingPattern);

  if (parts.length <= 1) {
    // No structured headings found — render as a single block.
    return [{ heading: '', body: text.trim() }];
  }

  const sections = [];

  // After split: [pre-text?, heading1, body1, heading2, body2, …]
  for (let i = 1; i < parts.length - 1; i += 2) {
    const heading = parts[i].trim();
    const body = (parts[i + 1] || '').trim();
    if (body) sections.push({ heading, body });
  }

  // Capture any leading text before the first heading.
  const preamble = parts[0].trim();
  if (preamble) sections.unshift({ heading: '', body: preamble });

  return sections.length ? sections : [{ heading: '', body: text.trim() }];
}
