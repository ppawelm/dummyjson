import { expect, test } from 'vitest';
import { PageHeader } from '@/components/layouts/page-header/page-header';
import { render, screen } from '@/testing/render';

test('the back link goes back, and the title is the page heading', () => {
    render(
        <PageHeader
            title="Edit Apple"
            back={{ to: '/?page=2', label: 'Back to products' }}
        />,
    );

    expect(
        screen.getByRole('link', { name: 'Back to products' }),
    ).toHaveAttribute('href', '/?page=2');
    expect(
        screen.getByRole('heading', { level: 1, name: 'Edit Apple' }),
    ).toBeInTheDocument();
});

test('a badge shows beside the title, and is not part of the heading', () => {
    render(<PageHeader title="Apple" badge={<span>Edited</span>} />);

    expect(screen.getByText('Edited')).toBeInTheDocument();
    // A string matches the whole name, so "Apple Edited" would fail.
    expect(
        screen.getByRole('heading', { level: 1, name: 'Apple' }),
    ).toBeInTheDocument();
});
