import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useLocalStorage } from './useLocalStorage';

describe('useLocalStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns initial value when key is absent', () => {
    const { result } = renderHook(() => useLocalStorage('test-key', ['a']));
    expect(result.current[0]).toEqual(['a']);
  });

  it('reads existing value from localStorage on mount', () => {
    window.localStorage.setItem('test-key', JSON.stringify(['saved']));
    const { result } = renderHook(() => useLocalStorage<string[]>('test-key', []));
    expect(result.current[0]).toEqual(['saved']);
  });

  it('persists updates to localStorage and supports functional updates', () => {
    const { result } = renderHook(() => useLocalStorage<number>('counter', 1));

    act(() => {
      result.current[1](5);
    });
    expect(result.current[0]).toBe(5);
    expect(window.localStorage.getItem('counter')).toBe('5');

    act(() => {
      result.current[1]((prev) => prev + 2);
    });
    expect(result.current[0]).toBe(7);
    expect(window.localStorage.getItem('counter')).toBe('7');
  });

  it('falls back to initial value if stored JSON is corrupted', () => {
    window.localStorage.setItem('bad-json', '{not-valid-json');
    const { result } = renderHook(() => useLocalStorage('bad-json', 'fallback'));
    expect(result.current[0]).toBe('fallback');
  });
});
