import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import '../src/index.css';

export default definePreview({
    addons: [addonDocs(), addonA11y()],
    // The app's providers: a router.
    // Stories don't add their own router, because a router inside a router throws.
    decorators: [
        (Story) => (
            <MemoryRouter>
                <Story />
            </MemoryRouter>
        ),
    ],
    // A docs page for every component.
    tags: ['autodocs'],
    // Styling is mobile-first, so stories open at phone size (320 px).
    initialGlobals: { viewport: { value: 'mobile1', isRotated: false } },
});
