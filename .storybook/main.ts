import { defineMain } from '@storybook/react-vite/node';

export default defineMain({
    framework: '@storybook/react-vite',
    stories: ['../src/**/*.stories.tsx'],
    addons: [
        '@storybook/addon-docs',
        '@storybook/addon-a11y',
        '@storybook/addon-mcp',
    ],
    // Storybook reads vite.config.ts, but the Vite DevTools in it don't load here.
    viteFinal: (config) => ({ ...config, devtools: false }),
});
