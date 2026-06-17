import { describe, it, expect } from 'vitest';
import { compilePrompt, evaluateOutput, mutatePrompt } from '../src/db/promptCompiler';

describe('Harness.io Business Logic Tests', () => {

  describe('compilePrompt()', () => {
    it('should compile system instruction with query simple block', () => {
      const system = 'You are a help assistant.';
      const query = 'Hello';
      const prompt = compilePrompt(system, [], query);

      expect(prompt).toContain('You are a help assistant.');
      expect(prompt).toContain('Input: Hello');
      expect(prompt).toContain('Output:');
    });

    it('should substitute variable placeholders in instructions', () => {
      const system = 'You write {{language}} code.';
      const variables = [{ name: 'language', defaultValue: 'Rust' }];
      const prompt = compilePrompt(system, [], 'Help', variables);

      expect(prompt).toContain('You write Rust code.');
      expect(prompt).not.toContain('{{language}}');
    });

    it('should append training few-shots pairs correct formatting', () => {
      const system = 'Be brief.';
      const fewShots = [
        { input: 'Ping', output: 'Pong' },
        { input: 'Hi', output: 'Hello' }
      ];
      const prompt = compilePrompt(system, fewShots, 'Greet');

      expect(prompt).toContain('FEW-SHOT EXAMPLES:');
      expect(prompt).toContain('Input: Ping\nOutput: Pong');
      expect(prompt).toContain('Input: Hi\nOutput: Hello');
      expect(prompt).toContain('Input: Greet\nOutput:');
    });
  });

  describe('evaluateOutput()', () => {
    it('should score 100% if all keywords are present', () => {
      const response = 'import React, { useMemo } from "react";';
      const keywords = ['React', 'useMemo'];
      const result = evaluateOutput(response, keywords);

      expect(result.score).toBe(100);
      expect(result.failedKeywords.length).toBe(0);
    });

    it('should score partially and identify failed keywords', () => {
      const response = 'function sum(a, b) { return a + b; }';
      const keywords = ['function', 'typescript', 'sum'];
      const result = evaluateOutput(response, keywords);

      expect(result.score).toBe(67); // 2 out of 3 matches (66.66% rounded)
      expect(result.failedKeywords).toContain('typescript');
      expect(result.failedKeywords).not.toContain('function');
    });

    it('should match case-insensitively', () => {
      const response = 'MEMOIZE this component';
      const keywords = ['memoize'];
      const result = evaluateOutput(response, keywords);

      expect(result.score).toBe(100);
    });

    it('should return 100% on empty keywords array list', () => {
      const result = evaluateOutput('anything', []);
      expect(result.score).toBe(100);
      expect(result.failedKeywords).toEqual([]);
    });
  });

  describe('mutatePrompt()', () => {
    it('should append clean feedback comments as list entries', () => {
      const base = 'You write clean code.';
      const feedback = [
        'use TypeScript generics',
        'handle parse errors'
      ];
      const mutated = mutatePrompt(base, feedback);

      expect(mutated).toContain('You write clean code.');
      expect(mutated).toContain('ADDITIONAL INSTRUCTIONS:');
      expect(mutated).toContain('- Ensure response handles: use TypeScript generics');
      expect(mutated).toContain('- Ensure response handles: handle parse errors');
    });

    it('should deduplicate repeating feedback items', () => {
      const base = 'Clean code.';
      const feedback = ['use memo', 'use memo', 'save memory'];
      const mutated = mutatePrompt(base, feedback);

      // Verify "use memo" appears only once in additional instructions
      const occurences = (mutated.match(/use memo/g) || []).length;
      expect(occurences).toBe(1);
    });

    it('should return base string unchanged on empty feedback inputs', () => {
      const base = 'Base instructions';
      expect(mutatePrompt(base, [])).toBe(base);
      expect(mutatePrompt(base, [' ', ''])).toBe(base);
    });
  });

});
