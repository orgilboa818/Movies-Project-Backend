import { describe, expect, it } from '@jest/globals';
import { nonEmptyString, nonEmptyStringArray } from '../../src/validators/string.schemas';

describe('shared string schemas', () => {
  describe('nonEmptyString', () => {
    const schema = nonEmptyString('title', 5);

    it('trims surrounding whitespace', () => {
      expect(schema.parse('  movie  ')).toBe('movie');
    });

    it('rejects empty or whitespace-only strings', () => {
      expect(schema.safeParse('').success).toBe(false);
      expect(schema.safeParse('   ').success).toBe(false);
    });

    it('rejects strings longer than the configured maximum after trimming', () => {
      expect(schema.safeParse('  movies  ').success).toBe(false);
    });
  });

  describe('nonEmptyStringArray', () => {
    const schema = nonEmptyStringArray('genre', 8);

    it('trims each item', () => {
      expect(schema.parse(['  drama  ', 'comedy'])).toEqual(['drama', 'comedy']);
    });

    it('rejects empty arrays and empty or whitespace-only items', () => {
      expect(schema.safeParse([]).success).toBe(false);
      expect(schema.safeParse(['']).success).toBe(false);
      expect(schema.safeParse(['   ']).success).toBe(false);
    });

    it('rejects items longer than the configured maximum after trimming', () => {
      expect(schema.safeParse(['  animation  ']).success).toBe(false);
    });
  });
});