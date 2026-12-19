import { render as renderWithTestingLibrary } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { RouterLink } from '@/app/router-link';
import { LinkProvider } from '@/components/ui/link-provider/link-provider';

/**
 * Renders a component for a test, with the providers the app has around it: a router at `/`, and the router's link for
 * `TextLink` and `ButtonLink`.
 */
function render(ui: ReactElement) {
    return renderWithTestingLibrary(ui, {
        wrapper: ({ children }) => (
            <MemoryRouter>
                <LinkProvider component={RouterLink}>{children}</LinkProvider>
            </MemoryRouter>
        ),
    });
}

export { screen, waitFor } from '@testing-library/react';
export { render };
