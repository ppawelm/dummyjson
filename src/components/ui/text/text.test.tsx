import { expect, test } from 'vitest';
import { Text } from '@/components/ui/text/text';
import { render, screen } from '@/testing/render';

test('is a paragraph of body text by default', () => {
    render(<Text>Fresh apples</Text>);

    const text = screen.getByText('Fresh apples');

    expect(text.tagName).toBe('P');
    expect(text).toHaveClass('text-body');
});

test('renders the chosen tag', () => {
    render(
        <Text tag="h2" variant="section-title">
            Details
        </Text>,
    );

    expect(
        screen.getByRole('heading', { level: 2, name: 'Details' }),
    ).toHaveClass('text-section-title');
});

test('page title grows from 768 px', () => {
    render(
        <Text tag="h1" variant="page-title">
            Edit product
        </Text>,
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveClass(
        'text-page-title',
        'md:text-page-title-desktop',
    );
});

test('a label names its control through htmlFor', () => {
    render(
        <>
            <Text tag="label" variant="label" htmlFor="q">
                Search
            </Text>
            <input id="q" />
        </>,
    );

    expect(screen.getByLabelText('Search')).toBe(document.getElementById('q'));
});

test('passes className, id and aria attributes on', () => {
    render(
        <Text className="text-muted-foreground" id="hint" aria-live="polite">
            Shown in the list
        </Text>,
    );

    const text = screen.getByText('Shown in the list');

    expect(text).toHaveClass('text-body', 'text-muted-foreground');
    expect(text).toHaveAttribute('id', 'hint');
    expect(text).toHaveAttribute('aria-live', 'polite');
});

// Type rules, checked by `tsc -b` and never run.
void (() => (
    <>
        {/* @ts-expect-error htmlFor only on label */}
        <Text tag="p" htmlFor="q">
            x
        </Text>
        {/* @ts-expect-error not an allowed tag */}
        <Text tag="section">x</Text>
        {/* @ts-expect-error not a Figma style */}
        <Text variant="huge">x</Text>
    </>
));
