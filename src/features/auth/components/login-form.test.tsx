import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { getAccessToken, setAccessToken } from '@/lib/auth';
import { renderWithQuery } from '@/testing/render-with-query';
import { LoginForm } from './login-form';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
    cleanup();
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    setAccessToken(null);
});

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status });

function renderForm() {
    const onLoggedIn = vi.fn();
    renderWithQuery(<LoginForm onLoggedIn={onLoggedIn} />);
    return onLoggedIn;
}

function fillIn(username: string, password: string) {
    fireEvent.change(screen.getByLabelText('Username'), {
        target: { value: username },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: password },
    });
}

const submitButton = () => screen.getByRole('button', { name: 'Log in' });
const submit = () => fireEvent.submit(submitButton().closest('form')!);

function expectFieldError(label: string, message: string) {
    const field = screen.getByLabelText(label);
    expect(field).toHaveProperty('ariaInvalid', 'true');
    const describedBy = field.getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(describedBy)?.textContent).toBe(message);
}

test('empty fields show messages tied to their fields', () => {
    renderForm();
    submit();
    expectFieldError('Username', 'Enter your username.');
    expectFieldError('Password', 'Enter your password.');
    expect(fetchMock).not.toHaveBeenCalled();
});

test('a username of only spaces counts as empty', () => {
    renderForm();
    fillIn('   ', 'emilyspass');
    submit();
    expectFieldError('Username', 'Enter your username.');
    expect(fetchMock).not.toHaveBeenCalled();
});

test('a wrong password shows the API message', async () => {
    fetchMock.mockResolvedValue(json({ message: 'Invalid credentials' }, 400));
    const onLoggedIn = renderForm();
    fillIn('emilys', 'wrong');
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe(
        'Invalid credentials',
    );
    expect(onLoggedIn).not.toHaveBeenCalled();
    expect(getAccessToken()).toBeNull();
});

test('a successful login stores the token and calls onLoggedIn', async () => {
    fetchMock.mockResolvedValue(
        json({
            accessToken: 'abc',
            refreshToken: 'r',
            firstName: 'Emily',
            lastName: 'Johnson',
        }),
    );
    const onLoggedIn = renderForm();
    fillIn(' emilys ', 'emilyspass');
    submit();
    await waitFor(() => expect(onLoggedIn).toHaveBeenCalledOnce());
    expect(getAccessToken()).toBe('abc');
    expect(Object.values(sessionStorage)).not.toContain('r');
    expect(fetchMock.mock.calls[0][1]?.body).toBe(
        JSON.stringify({ username: 'emilys', password: 'emilyspass' }),
    );
});

test('a second submit while pending sends one request', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderForm();
    fillIn('emilys', 'emilyspass');
    submit();
    submit();
    await waitFor(() =>
        expect(submitButton().getAttribute('aria-disabled')).toBe('true'),
    );
    expect(fetchMock).toHaveBeenCalledOnce();
});

test('the button keeps keyboard focus while pending', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderForm();
    fillIn('emilys', 'emilyspass');
    submitButton().focus();
    submit();
    await waitFor(() =>
        expect(submitButton().getAttribute('aria-disabled')).toBe('true'),
    );
    expect(submitButton()).toHaveProperty('disabled', false);
    expect(document.activeElement).toBe(submitButton());
});

test('the first invalid field gets focus', () => {
    renderForm();
    submit();
    expect(document.activeElement).toBe(screen.getByLabelText('Username'));
    fillIn('emilys', '');
    submit();
    expect(document.activeElement).toBe(screen.getByLabelText('Password'));
});

test('a validation error clears an old API error', async () => {
    fetchMock.mockResolvedValue(json({ message: 'Invalid credentials' }, 400));
    renderForm();
    fillIn('emilys', 'wrong');
    submit();
    await screen.findByRole('alert');
    fillIn('emilys', '');
    submit();
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expectFieldError('Password', 'Enter your password.');
});

test('the fields are labelled and the demo credentials are shown', () => {
    renderForm();
    expect(screen.getByLabelText('Username')).toHaveProperty('type', 'text');
    expect(screen.getByLabelText('Password')).toHaveProperty(
        'type',
        'password',
    );
    expect(screen.getByText(/emilys \/ emilyspass/)).toBeTruthy();
});
