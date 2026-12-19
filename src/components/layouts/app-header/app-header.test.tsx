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
    render(<AppHeader homeTo="/" userName="Emily" onLogOut={onLogOut} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(onLogOut).toHaveBeenCalledOnce();
});

test('someone without a stored name can still sign out', async () => {
    const onLogOut = vi.fn();
    render(<AppHeader homeTo="/" onLogOut={onLogOut} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(onLogOut).toHaveBeenCalledOnce();
    expect(screen.queryByText('Signed in as')).not.toBeInTheDocument();
});

test('signed out shows no button', () => {
    render(<AppHeader homeTo="/" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('the name is shown with its label when given', () => {
    render(<AppHeader homeTo="/" userName="Emily" onLogOut={vi.fn()} />);
    expect(screen.getByText('Signed in as')).toBeInTheDocument();
    expect(screen.getByText('Emily')).toBeInTheDocument();
});
