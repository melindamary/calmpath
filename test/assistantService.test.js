import assert from 'node:assert/strict';
import { test, describe } from 'node:test';
import { validateAssistantInput, generateAssistantReply } from '../server/assistantService.js';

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
  });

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
  });

});
