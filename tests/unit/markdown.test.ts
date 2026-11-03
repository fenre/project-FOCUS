import { describe, expect, it } from 'vitest';
import { splitInlineSteps } from '../../src/features/plan/Markdown';

describe('splitInlineSteps', () => {
  it('puts inline numbered steps on their own lines', () => {
    expect(splitInlineSteps('1. Do this. 2. Then that. 3. Done.')).toBe(
      '1. Do this.\n2. Then that.\n3. Done.',
    );
  });
  it('leaves version numbers and existing line breaks alone', () => {
    expect(splitInlineSteps('Use Splunk 9.2 or v2. later')).toBe('Use Splunk 9.2 or v2. later');
    expect(splitInlineSteps('1. A\n2. B')).toBe('1. A\n2. B');
  });
});
