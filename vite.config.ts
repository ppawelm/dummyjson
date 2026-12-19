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
    test: { environment: 'jsdom' },
});
