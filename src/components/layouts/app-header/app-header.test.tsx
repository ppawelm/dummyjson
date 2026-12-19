import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { AppHeader } from '@/components/layouts/app-header/app-header';
import { render, screen } from '@/testing/render';

test('the logo leads home', () => {
    render(<AppHeader homeTo="/" />);
    expect(
        screen.getByRole('link', { name: 'Product Catalog' }),
    ).toHaveAttribute('href', '/');
});

test('a signed-in user can sign out', async () => {
    const onLogOut = vi.fn();
    render(<AppHeader homeTo="/" userName="emilys" onLogOut={onLogOut} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(onLogOut).toHaveBeenCalledOnce();
});
