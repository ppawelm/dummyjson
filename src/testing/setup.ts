import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from '@/testing/server';
import { installMatchMedia, resetViewport } from '@/testing/viewport';

installMatchMedia();

// jsdom has no layout, so nothing ever changes size.
window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

// jsdom can't scroll, and prints an error when the router does it on a navigation.
window.scrollTo = () => {};

// A request with no fake response is an error, so no test reaches the real API by accident.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));

afterEach(() => {
    cleanup();
    resetViewport();
    server.resetHandlers();
});

afterAll(() => server.close());
