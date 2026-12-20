// The import rules from .ADL/00003-architecture-linter.md.
// Every import is an error unless a policy below allows it.
import boundaries from 'eslint-plugin-boundaries';

const FEATURE_UI = ['feature-components', 'feature-hooks', 'feature-stores'];
const FEATURE = [...FEATURE_UI, 'feature-api', 'feature-model'];
const EVERYTHING = [
    'app',
    'route',
    ...FEATURE,
    'components',
    'lib',
    'config',
    'testing',
];

// What can be imported.
const folders = (...types) => ({ to: { element: { types } } });
const sameFeature = (...types) => ({
    to: {
        element: {
            types,
            captured: { feature: '{{ from.element.captured.feature }}' },
        },
    },
});
const files = (category) => ({ to: { file: { categories: category } } });
const npmPackages = { to: { module: { origin: ['external', 'core'] } } };

// Who is importing.
const inFolders = (...types) => ({ element: { types } });
const inFiles = (category) => ({ file: { categories: category } });

// The last policy that matches an import wins, so exceptions go after the general policies.
const policies = [
    {
        from: inFolders(...FEATURE),
        disallow: folders(...FEATURE),
        message:
            'A feature may not import another feature. Connect them in a route file instead.',
    },
    {
        from: inFiles('entry'),
        allow: [npmPackages, folders('app'), files('asset')],
    },
    {
        from: inFolders('app', 'route'),
        allow: [
            npmPackages,
            folders('app', ...FEATURE, 'components', 'lib', 'config'),
            files('asset'),
        ],
    },
    {
        from: inFolders(...FEATURE_UI),
        allow: [
            npmPackages,
            sameFeature(...FEATURE),
            folders('components', 'lib', 'config'),
        ],
    },
    {
        from: inFolders('feature-api'),
        allow: [npmPackages, sameFeature(...FEATURE), folders('lib', 'config')],
    },
    {
        from: inFolders('feature-api'),
        disallow: sameFeature('feature-components'),
        message: "api/ may not import the feature's components.",
    },
    // A feature's hooks/ is its public face: pages and components never see the server layer or the store.
    {
        from: inFolders('route', 'feature-components'),
        disallow: folders('feature-api', 'feature-stores'),
        message:
            "Pages and components use the feature's hooks/, not its api/ or stores/.",
    },
    {
        from: inFolders('feature-api'),
        disallow: sameFeature('feature-stores', 'feature-hooks'),
        message:
            'api/ talks to the server only. Local changes are combined in hooks/.',
    },
    {
        from: inFolders('feature-model'),
        allow: sameFeature('feature-model'),
    },
    {
        from: inFolders('components'),
        allow: [npmPackages, folders('components')],
    },
    {
        from: inFolders('feature-components', 'components'),
        allow: files('asset'),
    },
    {
        from: inFolders('lib'),
        allow: [npmPackages, folders('lib', 'config')],
    },
    {
        from: inFolders('config'),
        allow: folders('config'),
    },
    {
        from: inFolders('feature-model', 'config'),
        disallow: npmPackages,
        message:
            'model/ and config/ are plain TypeScript and may not import npm packages.',
    },
    {
        from: inFolders('app', 'route', ...FEATURE_UI, 'components'),
        disallow: files('api-client'),
        message: "Only a feature's api/ folder may import the API client.",
    },
    {
        from: inFolders('app', 'route'),
        disallow: folders('route'),
        message:
            'Only router.tsx may import route files, and only with import().',
    },
    {
        from: inFiles('router'),
        allow: {
            ...folders('route'),
            dependency: { nodeKind: 'dynamic-import' },
        },
    },
    // Stories may import Storybook's preview config.
    {
        from: inFiles('story'),
        allow: files('storybook-preview'),
    },
    // Tests and test helpers may import anything.
    {
        from: inFolders('testing'),
        allow: [npmPackages, folders(...EVERYTHING), files('asset')],
    },
    {
        from: inFiles('test'),
        allow: [npmPackages, folders(...EVERYTHING), files('asset')],
    },
];

export default {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
        // Editors may start ESLint in another folder, so these two paths must not depend on it.
        'boundaries/root-path': import.meta.dirname,
        // Follows `@/` imports. Without it, most of the rules can't work.
        'import/resolver': {
            typescript: { project: `${import.meta.dirname}/tsconfig.app.json` },
        },
        'boundaries/legacy-templates': false,
        // The first matching folder wins, so `src/app/routes` comes before `src/app`.
        'boundaries/elements': [
            { type: 'route', pattern: 'src/app/routes' },
            ...['api', 'components', 'hooks', 'model', 'stores'].map(
                (folder) => ({
                    type: `feature-${folder}`,
                    pattern: `src/features/*/${folder}`,
                    capture: ['feature'],
                }),
            ),
            ...['app', 'components', 'lib', 'config', 'testing'].map(
                (folder) => ({
                    type: folder,
                    pattern: `src/${folder}`,
                }),
            ),
        ],
        // `**/` is for Windows, where `e:\` and `E:\` don't match and the full path is compared instead.
        'boundaries/files': [
            { category: 'entry', pattern: '**/src/main.tsx' },
            // The types of the variables in .env.
            { category: 'env-types', pattern: '**/src/vite-env.d.ts' },
            { category: 'router', pattern: '**/src/app/router.tsx' },
            { category: 'api-client', pattern: '**/src/lib/api-client/**' },
            { category: 'test', pattern: '**/src/**/*.test.{ts,tsx}' },
            { category: 'story', pattern: '**/src/**/*.stories.tsx' },
            {
                category: 'storybook-preview',
                pattern: '**/.storybook/preview.tsx',
            },
            { category: 'asset', pattern: '**/src/**/*.{css,svg,png}' },
        ],
    },
    rules: {
        // A file in a folder that isn't listed above is an error.
        'boundaries/no-unknown-files': 'error',
        'boundaries/dependencies': [
            'error',
            {
                default: 'disallow',
                // Also check npm packages, and imports from folders that aren't listed above.
                checkAllOrigins: true,
                checkUnknownLocals: true,
                policies,
            },
        ],
    },
};
