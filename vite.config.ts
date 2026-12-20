import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
    // `npm run analyze` builds in the mode "analyze", which also records the build, for the charts in Vite DevTools.
    devtools: { apply: mode === 'analyze' ? 'build' : 'serve' },
    plugins: [
        react(),
        // React Compiler, also in the tests and in Storybook (ADR 00017).
        babel({ presets: [reactCompilerPreset()] }),
        tailwindcss(),
    ],
    // Reads the `@/` alias from tsconfig.app.json, so it's defined in one place.
    resolve: { tsconfigPaths: true },
    // Component and integration tests (ADR 00011): jsdom, with a fake API set up in src/testing/setup.ts.
    test: {
        environment: 'jsdom',
        setupFiles: ['./src/testing/setup.ts'],
    },
}));
