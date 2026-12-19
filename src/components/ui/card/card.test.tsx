import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Card } from '@/components/ui/card/card';

test('is a div by default, with the card surface', () => {
    render(<Card>Apple</Card>);

    const card = screen.getByText('Apple');

    expect(card.tagName).toBe('DIV');
    expect(card).toHaveClass('rounded-xl', 'border', 'bg-background', 'p-4');
});

test('renders the chosen tag', () => {
    render(
        <Card tag="article" aria-label="Apple">
            Fresh
        </Card>,
    );

    expect(screen.getByRole('article', { name: 'Apple' })).toBeInTheDocument();
});

test("adds the caller's layout classes", () => {
    render(<Card className="flex flex-col gap-4">Apple</Card>);

    expect(screen.getByText('Apple')).toHaveClass(
        'flex',
        'flex-col',
        'gap-4',
        'p-4',
    );
});

test('padding 2xl replaces the default padding', () => {
    render(<Card padding="2xl">Apple</Card>);
    const card = screen.getByText('Apple');
    expect(card).toHaveClass('p-12');
    expect(card).not.toHaveClass('p-4');
});

test('a padding class in className wins over the padding prop', () => {
    render(
        <Card padding="2xl" className="p-6">
            Apple
        </Card>,
    );
    const card = screen.getByText('Apple');
    expect(card).toHaveClass('p-6');
    expect(card).not.toHaveClass('p-12');
});

// Type rules, checked by `tsc -b` and never run.
void (() => (
    <>
        {/* @ts-expect-error not an allowed tag */}
        <Card tag="span">x</Card>
    </>
));
