import { expect, test } from 'vitest';
import { EmptyState } from '@/components/ui/empty-state/empty-state';
import { render, screen } from '@/testing/render';

const description =
    'We checked every shelf, but there is nothing at this address.';

test('the title is a heading at the level asked for', () => {
    const { unmount } = render(
        <EmptyState
            title="Page not found"
            titleAs="h1"
            description={description}
        />,
    );
    expect(
        screen.getByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
    unmount();

    render(<EmptyState title="No products match" description={description} />);
    expect(
        screen.getByRole('heading', { level: 2, name: 'No products match' }),
    ).toBeInTheDocument();
});

test('shows the code and the description', () => {
    render(
        <EmptyState
            code="404"
            title="Page not found"
            description={description}
        />,
    );

    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText(description)).toBeInTheDocument();
});
