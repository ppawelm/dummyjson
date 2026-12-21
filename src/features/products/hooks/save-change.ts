import type { LocalChange } from '@/features/products/model/local-changes';
import {
    finishSaving,
    getLocalChange,
    getSessionId,
    recordChange,
    startSaving,
} from '@/features/products/stores/local-changes-store';

/** A write refused because another write to the same product is still running. Nothing was recorded or sent. */
export class AlreadySavingError extends Error {
    constructor() {
        super('This product is already being saved.');
        this.name = 'AlreadySavingError';
    }
}

/**
 * Records the change at once, then sends the request. A failure restores only this product's previous entry, so
 * another product's write that succeeded meanwhile is kept. A product created this session exists only in the store,
 * so editing or deleting it sends no request. DummyJSON's response is ignored: it saves nothing.
 */
export async function saveChange(
    id: number,
    toChange: (current: LocalChange | undefined) => LocalChange | null,
    send: () => Promise<unknown>,
): Promise<void> {
    if (!startSaving(id)) {
        throw new AlreadySavingError();
    }
    const session = getSessionId();
    // After a log-out the store belongs to a new session, which this write must not touch.
    const sameSession = () => getSessionId() === session;
    try {
        const current = getLocalChange(id);
        recordChange(id, toChange(current));
        if (current?.kind === 'created') {
            return;
        }
        try {
            await send();
        } catch (error) {
            if (sameSession()) {
                recordChange(id, current ?? null);
            }
            throw error;
        }
    } finally {
        // Also when recording the change throws, so the product is never left locked.
        if (sameSession()) {
            finishSaving(id);
        }
    }
}
