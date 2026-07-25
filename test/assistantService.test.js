import assert from 'node:assert/strict';
import { test, describe } from 'node:test';
import { validateAssistantInput, generateAssistantReply } from '../server/assistantService.js';
import { parseResponseSections } from '../src/lib/responseParser.js';

// ---------------------------------------------------------------------------
// Suite 1: Input & Action Validation
// ---------------------------------------------------------------------------
describe('CalmPath AI - Assistant Service Test Suite', () => {

  describe('Input & Action Validation', () => {
    test('should validate and sanitize valid support request', () => {
      const result = validateAssistantInput({
        action: 'support',
        note: '  I feel overwhelmed right now  ',
      });

      assert.equal(result.action, 'support');
      assert.equal(result.note, 'I feel overwhelmed right now');
    });

    test('should accept all allowed action types (support, script, resource)', () => {
      const actions = ['support', 'script', 'resource'];
      for (const action of actions) {
        const result = validateAssistantInput({ action, note: 'Valid test note content' });
        assert.equal(result.action, action);
      }
    });

    test('should throw ValidationError for invalid action type', () => {
      assert.throws(
        () => validateAssistantInput({ action: 'invalid_action', note: 'Valid note' }),
        (err) => err.name === 'ValidationError' && err.message.includes('valid support action')
      );
    });

    test('should allow empty note for zero-typing interaction and apply default note', () => {
      const result = validateAssistantInput({ action: 'support', note: '   ' });
      assert.equal(result.action, 'support');
      assert.ok(result.note.length > 5, 'Default note should be automatically supplied');
    });

    test('should throw ValidationError for note exceeding 280 characters', () => {
      const longNote = 'a'.repeat(281);
      assert.throws(
        () => validateAssistantInput({ action: 'support', note: longNote }),
        (err) => err.name === 'ValidationError' && err.message.includes('under 280 characters')
      );
    });

    test('should throw ValidationError when action is missing', () => {
      assert.throws(
        () => validateAssistantInput({ note: 'Some note' }),
        (err) => err.name === 'ValidationError'
      );
    });

    test('should throw ValidationError when action is null', () => {
      assert.throws(
        () => validateAssistantInput({ action: null, note: 'Some note' }),
        (err) => err.name === 'ValidationError'
      );
    });

    test('should accept note at exactly 280 characters boundary', () => {
      const boundaryNote = 'b'.repeat(280);
      const result = validateAssistantInput({ action: 'resource', note: boundaryNote });
      assert.equal(result.note.length, 280);
    });
  });

  // ---------------------------------------------------------------------------
  // Suite 2: Response Generation & Formatting
  // ---------------------------------------------------------------------------
  describe('Response Generation & Formatting', () => {
    test('should generate structured support intervention response', async () => {
      const reply = await generateAssistantReply({
        action: 'support',
        note: 'I am experiencing a strong craving and panic',
      });

      assert.equal(typeof reply, 'string');
      assert.ok(reply.length > 20);
      assert.ok(
        reply.includes('Grounding') || reply.includes('Support') || reply.includes('Reassurance'),
        'Response should contain grounding or support section'
      );
    });

    test('should generate structured communication script response', async () => {
      const reply = await generateAssistantReply({
        action: 'script',
        note: 'Need to communicate with family member while stressed',
      });

      assert.equal(typeof reply, 'string');
      assert.ok(reply.length > 20);
      assert.ok(
        reply.includes('Script') || reply.includes('Spoken') || reply.includes('Tip'),
        'Response should contain spoken script or delivery tip section'
      );
    });

    test('should generate structured guidance/resource response', async () => {
      const reply = await generateAssistantReply({
        action: 'resource',
        note: 'What are immediate recovery steps for anxiety',
      });

      assert.equal(typeof reply, 'string');
      assert.ok(reply.length > 20);
      assert.ok(
        reply.includes('Guidance') || reply.includes('Steps') || reply.includes('Focus'),
        'Response should contain practical guidance or steps section'
      );
    });

    test('should use fallback reply when note is empty (zero-typing flow)', async () => {
      const reply = await generateAssistantReply({ action: 'support', note: '' });
      assert.equal(typeof reply, 'string');
      assert.ok(reply.length > 20, 'Fallback reply should have meaningful content');
    });
  });

  // ---------------------------------------------------------------------------
  // Suite 3: Response Parser Unit Tests
  // ---------------------------------------------------------------------------
  describe('parseResponseSections - Response Parsing Utility', () => {
    test('should return empty array for empty string input', () => {
      const sections = parseResponseSections('');
      assert.deepEqual(sections, []);
    });

    test('should return empty array for null input', () => {
      const sections = parseResponseSections(null);
      assert.deepEqual(sections, []);
    });

    test('should return single unsectioned block when no headings are found', () => {
      const text = 'Just a plain paragraph with no headings at all.';
      const sections = parseResponseSections(text);
      assert.equal(sections.length, 1);
      assert.equal(sections[0].heading, '');
      assert.equal(sections[0].body, text);
    });

    test('should parse a single known section heading correctly', () => {
      const text = 'Grounding Exercise: Take 3 deep breaths and focus on the present.';
      const sections = parseResponseSections(text);
      assert.equal(sections.length, 1);
      assert.equal(sections[0].heading, 'Grounding Exercise');
      assert.ok(sections[0].body.includes('Take 3 deep breaths'));
    });

    test('should parse multiple known section headings into separate sections', () => {
      const text = [
        'Grounding Exercise: Take 3 deep breaths.',
        'Reassurance: You are safe right now.',
        'Immediate Step: Drink a glass of water.',
      ].join('\n\n');

      const sections = parseResponseSections(text);
      assert.equal(sections.length, 3);
      assert.equal(sections[0].heading, 'Grounding Exercise');
      assert.equal(sections[1].heading, 'Reassurance');
      assert.equal(sections[2].heading, 'Immediate Step');
    });

    test('should capture preamble text appearing before the first heading', () => {
      const text = 'I hear you.\n\nGrounding Exercise: Focus on your breath.';
      const sections = parseResponseSections(text);
      const preamble = sections.find((s) => s.heading === '');
      assert.ok(preamble, 'Should include a preamble section');
      assert.ok(preamble.body.includes('I hear you'));
    });

    test('should handle Support Response heading from fallback reply', () => {
      const text = 'Support Response: I hear you regarding your situation. You are safe right now.';
      const sections = parseResponseSections(text);
      assert.equal(sections.length, 1);
      assert.equal(sections[0].heading, 'Support Response');
    });

    test('should be case-insensitive for heading detection', () => {
      const text = 'grounding exercise: Focus on your breathing slowly.';
      const sections = parseResponseSections(text);
      assert.equal(sections.length, 1);
      assert.ok(sections[0].heading.toLowerCase().includes('grounding'));
    });

    test('should return single block for text with no known headings but with colons', () => {
      const text = 'Note: This contains a colon but is not a known heading.';
      const sections = parseResponseSections(text);
      assert.equal(sections.length, 1);
      assert.equal(sections[0].heading, '');
    });
  });

});
