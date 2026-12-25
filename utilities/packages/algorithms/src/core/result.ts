/**
 * Why an algorithm could not give an answer.
 *
 * - `INVALID_INPUT`: the input breaks a rule of the algorithm, such as a negative distance.
 * - `NO_SOLUTION`: the input is fine, but no answer exists, such as two places with no route.
 * - `LIMIT_EXCEEDED`: the problem is larger than the limit the algorithm accepts.
 */
export type ErrorCode = 'INVALID_INPUT' | 'NO_SOLUTION' | 'LIMIT_EXCEEDED';

export interface AlgorithmError {
  readonly code: ErrorCode;
  /** Explains the problem to a developer. The wording can change, so test `code` instead. */
  readonly message: string;
}

export interface Success<T> {
  readonly ok: true;
  readonly value: T;
}

export interface Failure {
  readonly ok: false;
  readonly error: AlgorithmError;
}

/** What every algorithm returns. Check `ok` before reading `value` or `error`. */
export type Result<T> = Success<T> | Failure;

export function succeed<T>(value: T): Success<T> {
  return { ok: true, value };
}

export function fail(code: ErrorCode, message: string): Failure {
  return { ok: false, error: { code, message } };
}
