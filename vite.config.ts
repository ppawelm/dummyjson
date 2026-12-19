import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig({
    devtools: {
        // Remove this `apply` property to enable devtools for build as well
        apply: 'serve',
    },
    plugins: [react(), tailwindcss()],
    // Reads the `@/` alias from tsconfig.app.json, so it's defined in one place.
    resolve: { tsconfigPaths: true },
    // Component and integration tests (ADR 00011): jsdom, with a fake API set up in src/testing/setup.ts.
    test: {
        environment: 'jsdom',
        setupFiles: ['./src/testing/setup.ts'],
    },
});
