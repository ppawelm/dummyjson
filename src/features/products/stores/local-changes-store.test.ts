import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test } from 'vitest';
import {
    finishSaving,
    getLocalChange,
    getSessionId,
    recordChange,
    resetLocalChanges,
    startSaving,
    takeCreatedId,
    useIsSaving,
    useLocalChange,
} from './local-changes-store';

beforeEach(() => {
    resetLocalChanges();
});

describe('local changes store', () => {
    test('recordChange returns the previous entry and null removes it', () => {
        expect(recordChange(1, { kind: 'deleted' })).toBeUndefined();
        expect(recordChange(1, { kind: 'deleted' })).toEqual({
            kind: 'deleted',
        });
        expect(recordChange(1, null)).toEqual({ kind: 'deleted' });
        expect(getLocalChange(1)).toBeUndefined();
    });

    test('startSaving refuses a second call for the same id', () => {
        expect(startSaving(1)).toBe(true);
        expect(startSaving(1)).toBe(false);
        expect(startSaving(2)).toBe(true);
        finishSaving(1);
        expect(startSaving(1)).toBe(true);
    });

    test('takeCreatedId counts down from -1', () => {
        expect([takeCreatedId(), takeCreatedId(), takeCreatedId()]).toEqual([
            -1, -2, -3,
        ]);
    });

    test('resetLocalChanges clears changes, saving and created ids', () => {
        recordChange(1, { kind: 'deleted' });
        startSaving(1);
        takeCreatedId();
        resetLocalChanges();
        expect(getLocalChange(1)).toBeUndefined();
        expect(startSaving(1)).toBe(true);
        expect(takeCreatedId()).toBe(-1);
    });

    test('resetLocalChanges starts a new session', () => {
        const session = getSessionId();
        recordChange(1, { kind: 'deleted' });
        expect(getSessionId()).toBe(session);
        resetLocalChanges();
        expect(getSessionId()).not.toBe(session);
    });

    test('hooks re-render after changes', () => {
        const change = renderHook(() => useLocalChange(5));
        const saving = renderHook(() => useIsSaving(5));
        expect(change.result.current).toBeUndefined();
        expect(saving.result.current).toBe(false);
        act(() => {
            recordChange(5, { kind: 'deleted' });
            startSaving(5);
        });
        expect(change.result.current).toEqual({ kind: 'deleted' });
        expect(saving.result.current).toBe(true);
    });
});
