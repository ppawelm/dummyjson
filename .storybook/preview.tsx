import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { RouterLink } from '../src/app/router-link';
import { LinkProvider } from '../src/components/ui/link-provider/link-provider';
import { TooltipProvider } from '../src/components/ui/tooltip/tooltip';
import '../src/index.css';

export default definePreview({
    addons: [addonDocs(), addonA11y()],
    // The app's providers: a router, the router's link for TextLink and ButtonLink (ADR 00013), and tooltip timing.
    // Stories don't add their own router, because a router inside a router throws.
    decorators: [
        (Story) => (
            <MemoryRouter>
                <LinkProvider component={RouterLink}>
                    <TooltipProvider>
                        <Story />
                    </TooltipProvider>
                </LinkProvider>
            </MemoryRouter>
        ),
    ],
    // A docs page for every component.
    tags: ['autodocs'],
    // Styling is mobile-first, so stories open at phone size (320 px).
    initialGlobals: { viewport: { value: 'mobile1', isRotated: false } },
});
