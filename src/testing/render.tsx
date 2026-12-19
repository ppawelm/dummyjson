import { render as renderWithTestingLibrary } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';

/** Renders a component for a test, with the providers the app has around it: a router at `/`. */
function render(ui: ReactElement) {
    return renderWithTestingLibrary(ui, {
        wrapper: ({ children }) => <MemoryRouter>{children}</MemoryRouter>,
    });
}

export { screen, waitFor } from '@testing-library/react';
export { render };
