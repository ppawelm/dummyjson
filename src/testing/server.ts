import { setupServer } from 'msw/node';

/**
 * The fake API for tests. It starts with no handlers, so every request fails until a test adds one with
 * `server.use(...)`.
 */
export const server = setupServer();
