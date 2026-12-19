import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import boundariesConfig from './eslint.boundaries.js';

const ICONS_FILE = 'src/components/ui/icons/icons.ts';

// ADR 00010: icons come from one file, under the Figma names.
const iconPackage = {
    name: 'lucide-react',
    message:
        'Import icons from @/components/ui/icons/icons, which uses the Figma names. To add an icon, add it there and in Figma.',
};
const iconSubpaths = {
    group: ['lucide-react/*'],
    message: 'Import icons from @/components/ui/icons/icons.',
};
const cnPackage = {
    name: 'cn',
    message:
        'Import cn from @/components/ui/cn/cn, which knows the text styles from ADR 00012. The bare package treats text-body as a color.',
};
const queryPackage = {
    name: '@tanstack/react-query',
    message:
        'Only lib/, app/ and features/*/api may import TanStack Query (ADR 00002).',
};
// ADR 00013: components/ui stays free of the router. Links get the router's link from LinkProvider.
const routerPackage = {
    name: 'react-router',
    message:
        "ADR 00013: components/ui doesn't import the router. Use TextLink or ButtonLink with href; the app provides the router link.",
};
const routerSubpaths = {
    group: ['react-router/*'],
    message: "components/ui doesn't import the router (ADR 00013).",
};

const restrictImports = (paths, patterns) => ({
    'no-restricted-imports': ['error', { paths, patterns }],
});

export default defineConfig([
    globalIgnores(['dist', 'storybook-static']),
    {
        files: ['**/*.{ts,tsx}'],
        extends: [
            js.configs.recommended,
            tseslint.configs.recommended,
            reactHooks.configs.flat.recommended,
            reactRefresh.configs.vite,
        ],
        languageOptions: {
            globals: globals.browser,
        },
    },
    boundariesConfig,
    // A later no-restricted-imports replaces an earlier one, so each block repeats the ones that still apply.
    {
        files: ['src/**/*.{ts,tsx}'],
        ignores: [ICONS_FILE],
        rules: restrictImports([iconPackage, cnPackage], [iconSubpaths]),
    },
    {
        files: [
            'src/features/*/{components,hooks,stores,model}/**',
            'src/components/**',
        ],
        ignores: ['**/*.test.{ts,tsx}', ICONS_FILE],
        rules: restrictImports(
            [iconPackage, cnPackage, queryPackage],
            [iconSubpaths],
        ),
    },
    {
        files: ['src/components/ui/**/*.{ts,tsx}'],
        ignores: [ICONS_FILE],
        rules: restrictImports(
            [iconPackage, cnPackage, queryPackage, routerPackage],
            [iconSubpaths, routerSubpaths],
        ),
    },
    // Turns off ESLint rules that conflict with Prettier, so only the exceptions below may follow it.
    eslintConfigPrettier,
    {
        // eslint-config-prettier turns this off, but `all` is safe with Prettier.
        files: ['**/*.{ts,tsx}'],
        rules: { curly: ['error', 'all'] },
    },
    {
        // UI files also export their variants, and stories export objects. This rule only affects hot reloading.
        files: ['src/components/ui/**/*.tsx', '**/*.stories.tsx'],
        rules: { 'react-refresh/only-export-components': 'off' },
    },
]);
