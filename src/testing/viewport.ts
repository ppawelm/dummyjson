import { act } from 'react';

// jsdom has no `matchMedia`. This stub answers `min-width` queries from a pretend viewport, so components that switch
// layout by screen width can be tested on both sides. Every other query answers `false`.

type Viewport = 'phone' | 'desktop';

let viewport: Viewport = 'desktop';
const listeners = new Set<() => void>();

const matches = (query: string) =>
    query.startsWith('(min-width') && viewport === 'desktop';

function matchMedia(query: string): MediaQueryList {
    return {
        media: query,
        get matches() {
            return matches(query);
        },
        onchange: null,
        addEventListener: (_type: string, listener: () => void) => {
            listeners.add(listener);
        },
        removeEventListener: (_type: string, listener: () => void) => {
            listeners.delete(listener);
        },
        addListener: (listener: () => void) => listeners.add(listener),
        removeListener: (listener: () => void) => listeners.delete(listener),
        dispatchEvent: () => false,
    } as unknown as MediaQueryList;
}

/** Installs the stub on `window.matchMedia`. Called once, from the test setup. */
export function installMatchMedia() {
    Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: matchMedia,
    });
}

/** Changes the pretend viewport and tells every listener, inside React's `act`. Desktop is the default. */
export function setViewport(next: Viewport) {
    act(() => {
        viewport = next;
        listeners.forEach((listener) => listener());
    });
}

/** Back to desktop, without notifying anyone. Called after each test, once everything is unmounted. */
export function resetViewport() {
    viewport = 'desktop';
    listeners.clear();
}
