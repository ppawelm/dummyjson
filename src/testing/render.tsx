import { render as renderWithTestingLibrary } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { RouterLink } from '@/app/navigation/router-link';
import { LinkProvider } from '@/components/ui/link-provider/link-provider';
import { TooltipProvider } from '@/components/ui/tooltip/tooltip-provider';

/**
 * Renders a component for a test, with the providers the app has around it: a router at `/`, the router's link for
 * `TextLink` and `ButtonLink`, and tooltips. Tooltips open without the hover delay, so tests don't wait.
 */
function render(ui: ReactElement) {
    return renderWithTestingLibrary(ui, {
        wrapper: ({ children }) => (
            <MemoryRouter>
                <LinkProvider component={RouterLink}>
                    <TooltipProvider delay={0}>{children}</TooltipProvider>
                </LinkProvider>
            </MemoryRouter>
        ),
    });
}

export { screen, waitFor } from '@testing-library/react';
export { render };
