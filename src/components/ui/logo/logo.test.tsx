import { expect, test } from 'vitest';
import { Logo } from '@/components/ui/logo/logo';
import { render, screen } from '@/testing/render';

test('reads as the app name, without the mark', () => {
    render(
        <a href="/">
            <Logo />
        </a>,
    );
    expect(
        screen.getByRole('link', { name: 'Product Catalog' }),
    ).toBeInTheDocument();
});
