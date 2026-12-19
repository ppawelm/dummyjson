import {
    act,
    cleanup,
    fireEvent,
    screen,
    waitFor,
} from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { getAccessToken, setAccessToken } from '@/lib/auth';
import { renderWithQuery } from '@/testing/render-with-query';
import { LoginForm } from './login-form';

const WRONG_LOGIN = 'Invalid username or password. Please try again.';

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

function renderForm(
    props: Partial<Omit<ComponentProps<typeof LoginForm>, 'onLoggedIn'>> = {},
) {
    const onLoggedIn = vi.fn();
    renderWithQuery(<LoginForm onLoggedIn={onLoggedIn} {...props} />);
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

const submitButton = () =>
    screen.getByRole('button', { name: /^Sign(ing)? in/ });
const submit = () => fireEvent.submit(submitButton().closest('form')!);

/** Submits a login that the server rejects, and returns the alert. */
async function failToSignIn() {
    fetchMock.mockResolvedValueOnce(
        json({ message: 'Invalid credentials' }, 400),
    );
    fillIn('emilys', 'wrong');
    submit();
    return screen.findByRole('alert');
}

function expectFieldError(label: string, message: string) {
    return waitFor(() => {
        const field = screen.getByLabelText(label);
        expect(field).toHaveProperty('ariaInvalid', 'true');
        const describedBy = field.getAttribute('aria-describedby') ?? '';
        expect(document.getElementById(describedBy)?.textContent).toBe(message);
    });
}

test('empty fields show messages tied to their fields', async () => {
    renderForm();
    submit();
    await expectFieldError('Username', 'Enter your username.');
    await expectFieldError('Password', 'Enter your password.');
    expect(fetchMock).not.toHaveBeenCalled();
});

test('a username of only spaces counts as empty', async () => {
    renderForm();
    fillIn('   ', 'emilyspass');
    submit();
    await expectFieldError('Username', 'Enter your username.');
    expect(fetchMock).not.toHaveBeenCalled();
});

test.each([400, 401])(
    'a wrong password (%i) shows our message',
    async (status) => {
        fetchMock.mockResolvedValue(
            json({ message: 'Invalid credentials' }, status),
        );
        const onLoggedIn = renderForm();
        fillIn('emilys', 'wrong');
        submit();
        expect((await screen.findByRole('alert')).textContent).toBe(
            WRONG_LOGIN,
        );
        expect(onLoggedIn).not.toHaveBeenCalled();
        expect(getAccessToken()).toBeNull();
    },
);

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

/** Signs in, with an `onLoggedIn` that does nothing, like a next page whose code is still loading. */
async function signIn() {
    fetchMock.mockResolvedValue(
        json({ accessToken: 'abc', firstName: 'Emily', lastName: 'Johnson' }),
    );
    const onLoggedIn = renderForm();
    fillIn('emilys', 'emilyspass');
    submit();
    await waitFor(() => expect(onLoggedIn).toHaveBeenCalledOnce());
}

test('the button stays pending after a successful login', async () => {
    await signIn();
    expect(submitButton().textContent).toBe('Signing in…');
    expect(submitButton().getAttribute('aria-disabled')).toBe('true');
});

test('a submit after a successful login sends no second request', async () => {
    await signIn();
    // Lets a second request start, if there is one.
    await act(async () => {
        submit();
    });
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

test('the first invalid field gets focus', async () => {
    renderForm();
    submit();
    await waitFor(() =>
        expect(document.activeElement).toBe(screen.getByLabelText('Username')),
    );
    fillIn('emilys', '');
    submit();
    await waitFor(() =>
        expect(document.activeElement).toBe(screen.getByLabelText('Password')),
    );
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
    await expectFieldError('Password', 'Enter your password.');
});

test('a message goes away as soon as the value is valid', async () => {
    renderForm();
    submit();
    await expectFieldError('Username', 'Enter your username.');
    fireEvent.change(screen.getByLabelText('Username'), {
        target: { value: 'emilys' },
    });
    await waitFor(() =>
        expect(screen.queryByText('Enter your username.')).toBeNull(),
    );
    await expectFieldError('Password', 'Enter your password.');
    expect(fetchMock).not.toHaveBeenCalled();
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

test.each(['Username', 'Password'])(
    'phone keyboards do not capitalize the %s',
    (label) => {
        renderForm();
        expect(
            screen.getByLabelText(label).getAttribute('autocapitalize'),
        ).toBe('none');
    },
);

test('the error alert takes focus, also the second time', async () => {
    renderForm();
    const first = await failToSignIn();
    await waitFor(() => expect(document.activeElement).toBe(first));
    submitButton().focus();
    await failToSignIn();
    await waitFor(() =>
        expect(document.activeElement).toBe(screen.getByRole('alert')),
    );
});

test.each([
    [500, 'Server is down'],
    [429, 'Too many requests'],
])('a %i shows its own message', async (status, message) => {
    fetchMock.mockResolvedValue(json({ message }, status));
    renderForm();
    fillIn('emilys', 'emilyspass');
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe(message);
});

test('an unreachable server is not called a wrong password', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    renderForm();
    fillIn('emilys', 'emilyspass');
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe(
        'Could not reach the server.',
    );
});

test('a failed sign-in replaces the session warning for good', async () => {
    renderForm({ sessionExpired: true });
    expect(screen.getByRole('status').textContent).toBe(
        'Your session expired. Sign in again. Changes made in this session were lost.',
    );
    await failToSignIn();
    expect(screen.queryByRole('status')).toBeNull();
    fetchMock.mockReturnValue(new Promise(() => {}));
    submit();
    await screen.findByText('Signing in…');
    expect(screen.queryByRole('status')).toBeNull();
});

test('Show reveals the password without submitting', () => {
    renderForm();
    fillIn('emilys', 'secret');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password')).toHaveProperty('type', 'text');
    expect(screen.getByLabelText('Password')).toHaveProperty('value', 'secret');
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(screen.getByLabelText('Password')).toHaveProperty(
        'type',
        'password',
    );
    expect(fetchMock).not.toHaveBeenCalled();
});
