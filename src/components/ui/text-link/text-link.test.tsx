import { render as renderBare, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, test } from 'vitest';
import { TextLink } from '@/components/ui/text-link/text-link';

test('without a provider it is a plain link with the link styles', () => {
    renderBare(<TextLink href="/products/1">Apple</TextLink>);

    const link = screen.getByRole('link', { name: 'Apple' });

    expect(link).toHaveAttribute('href', '/products/1');
    expect(link).toHaveClass(
        'underline',
        'decoration-input',
        'underline-offset-4',
    );
});

test("the caller's className is added, and wins over the defaults", () => {
    renderBare(
        <TextLink href="/" className="text-label rounded-md">
            Back
        </TextLink>,
    );

    const link = screen.getByRole('link', { name: 'Back' });

    expect(link).toHaveClass('text-label', 'rounded-md');
    expect(link).not.toHaveClass('rounded-sm');
});

test('a ref reaches the anchor', () => {
    const ref = createRef<HTMLAnchorElement>();
    renderBare(
        <TextLink href="/" ref={ref}>
            Home
        </TextLink>,
    );

    expect(ref.current).toBe(screen.getByRole('link', { name: 'Home' }));
});
