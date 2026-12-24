import { describe, it, expect } from 'vitest';
import { deepClone } from '../src/deepClone';

describe('deepClone', () => {
  it('should return null for null input', () => {
    expect(deepClone(null)).toBeNull();
  });

  it('should return undefined for undefined input', () => {
    expect(deepClone(undefined)).toBeUndefined();
  });

  it('should return primitives as-is', () => {
    expect(deepClone(42)).toBe(42);
    expect(deepClone('hello')).toBe('hello');
    expect(deepClone(true)).toBe(true);
    expect(deepClone(false)).toBe(false);
    expect(deepClone(0)).toBe(0);
  });

  it('should deep clone a simple object', () => {
    const obj = { a: 1, b: 'two', c: true };
    const cloned = deepClone(obj);
    expect(cloned).toEqual(obj);
    expect(cloned).not.toBe(obj);
  });

  it('should deep clone nested objects', () => {
    const obj = { a: { b: { c: 42 } } };
    const cloned = deepClone(obj);
    expect(cloned).toEqual(obj);
    expect(cloned.a).not.toBe(obj.a);
    expect(cloned.a.b).not.toBe(obj.a.b);
  });

  it('should deep clone arrays', () => {
    const arr = [1, 2, [3, 4]];
    const cloned = deepClone(arr);
    expect(cloned).toEqual(arr);
    expect(cloned).not.toBe(arr);
    expect(cloned[2]).not.toBe(arr[2]);
  });

  it('should deep clone objects with arrays', () => {
    const obj = { items: [{ id: 1 }, { id: 2 }] };
    const cloned = deepClone(obj);
    expect(cloned).toEqual(obj);
    expect(cloned.items).not.toBe(obj.items);
    expect(cloned.items[0]).not.toBe(obj.items[0]);
  });

  it('should not allow mutations to affect the original', () => {
    const obj = { name: 'test', nested: { value: 10 } };
    const cloned = deepClone(obj);
    cloned.name = 'modified';
    cloned.nested.value = 99;
    expect(obj.name).toBe('test');
    expect(obj.nested.value).toBe(10);
  });

  it('should handle empty objects', () => {
    expect(deepClone({})).toEqual({});
  });

  it('should handle empty arrays', () => {
    expect(deepClone([])).toEqual([]);
  });
});
