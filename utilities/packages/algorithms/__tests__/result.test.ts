import { describe, expect, expectTypeOf, it } from 'vitest';
import { fail, succeed } from '../src/core/result.js';
import type { AlgorithmError, ErrorCode, Result } from '../src/index.js';

describe('succeed', () => {
  it("returns the caller's own object, not a copy", () => {
    const lecture = { title: 'Algebra', minutes: 60 };
    const result = succeed(lecture);
    expect(result).toEqual({ ok: true, value: lecture });
    expect(result.value).toBe(lecture);
  });

  it.each([undefined, null, 0, '', false])('keeps %o as a successful value', (value) => {
    expect(succeed(value)).toStrictEqual({ ok: true, value });
  });
});

describe('fail', () => {
  it.each<ErrorCode>(['INVALID_INPUT', 'NO_SOLUTION', 'LIMIT_EXCEEDED'])(
    'carries the code %s and its message',
    (code) => {
      expect(fail(code, 'Why it failed')).toStrictEqual({
        ok: false,
        error: { code, message: 'Why it failed' },
      });
    },
  );
});

describe('Result', () => {
  it('gives the value or the error once ok is checked', () => {
    const describeResult = (result: Result<number>): string => {
      if (result.ok) {
        expectTypeOf(result.value).toEqualTypeOf<number>();
        return `value ${result.value}`;
      }
      expectTypeOf(result.error).toEqualTypeOf<AlgorithmError>();
      return `error ${result.error.code}`;
    };

    expect(describeResult(succeed(7))).toBe('value 7');
    expect(describeResult(fail('NO_SOLUTION', 'No route'))).toBe('error NO_SOLUTION');
  });
});
