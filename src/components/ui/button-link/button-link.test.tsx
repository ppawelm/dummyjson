import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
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

// The app's link is tested in src/app/navigation/router-link.test.tsx.
describe('a plain link', () => {
    // jsdom follows a link only to another hash.
    beforeEach(() => window.history.replaceState(null, '', '/'));

    test('aria-disabled stops a click and Enter, but keeps focus', async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();
        render(
            <ButtonLink href="#edit" aria-disabled onClick={onClick}>
                Edit
            </ButtonLink>,
        );
        const link = screen.getByRole('link', { name: 'Edit' });
        expect(link).toHaveAttribute('aria-disabled', 'true');

        await user.tab();
        expect(link).toHaveFocus();
        await user.click(link);
        await user.keyboard('{Enter}');

        expect(window.location.hash).toBe('');
        expect(onClick).not.toHaveBeenCalled();
        expect(link).toHaveFocus();
    });

    test('aria-disabled={false} does not block it', async () => {
        const onClick = vi.fn();
        render(
            <ButtonLink href="#edit" aria-disabled={false} onClick={onClick}>
                Edit
            </ButtonLink>,
        );

        await userEvent.click(screen.getByRole('link', { name: 'Edit' }));

        expect(window.location.hash).toBe('#edit');
        expect(onClick).toHaveBeenCalledOnce();
    });
});
