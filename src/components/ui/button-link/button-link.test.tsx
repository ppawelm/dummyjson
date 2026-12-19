import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ButtonLink } from '@/components/ui/button-link/button-link';

test('is a link to href, styled as a button', () => {
    render(<ButtonLink href="/products/new">New product</ButtonLink>);

    const link = screen.getByRole('link', { name: 'New product' });

    expect(link).toHaveAttribute('href', '/products/new');
    expect(link).toHaveClass('h-11');
});

test('takes the variant and size', () => {
    render(
        <ButtonLink href="/products/1/edit" variant="outline" size="compact">
            Edit
        </ButtonLink>,
    );

    expect(screen.getByRole('link', { name: 'Edit' })).toHaveClass(
        'border',
        'h-8',
    );
});
