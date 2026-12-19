import type { StoryContext } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import preview from '../../../../../.storybook/preview';
import { LoginForm } from './login-form';

const realFetch = globalThis.fetch;
const fakes: (typeof fetch)[] = [];

/**
 * Makes a `beforeEach` that answers every request with `respond`, so the story can't reach the real API.
 * The docs page shows all the stories at once, so the real `fetch` comes back only when the last one is gone.
 */
function fakeFetch(respond: typeof fetch) {
    return () => {
        fakes.push(respond);
        globalThis.fetch = respond;
        return () => {
            fakes.splice(fakes.indexOf(respond), 1);
            globalThis.fetch = fakes.at(-1) ?? realFetch;
        };
    };
}

const rejectLogin = () =>
    Promise.resolve(
        new Response('{"message":"Invalid credentials"}', { status: 400 }),
    );

async function fillIn({
    canvas,
    userEvent,
}: Pick<StoryContext, 'canvas' | 'userEvent'>) {
    await userEvent.type(canvas.getByLabelText('Username'), 'emilys');
    await userEvent.type(canvas.getByLabelText('Password'), 'emilyspass');
}

const meta = preview.meta({
    component: LoginForm,
    args: { onLoggedIn: () => {} },
    decorators: [
        // The form is as wide as its parent: 320 px on desktop, as in Figma.
        (Story) => (
            <div className="md:w-80">
                <Story />
            </div>
        ),
    ],
});

// This story doesn't sign in by itself, but you can still press "Sign in" in it. The same goes for SessionExpired.
export const Default = meta.story({ beforeEach: fakeFetch(rejectLogin) });

export const Pending = meta.story({
    beforeEach: fakeFetch(() => new Promise(() => {})),
    play: async ({ canvas, userEvent }) => {
        await fillIn({ canvas, userEvent });
        const button = canvas.getByRole('button', { name: 'Sign in' });
        await userEvent.click(button);
        await expect(button).toHaveTextContent('Signing in…');
        await expect(button).toHaveAttribute('aria-disabled', 'true');
        // A real mouse click shows no focus ring, but a simulated one does.
        button.blur();
    },
});

export const FieldErrors = meta.story({
    beforeEach: fakeFetch(rejectLogin),
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
        await expect(canvas.getByLabelText('Username')).toHaveFocus();
        await expect(canvas.getByText('Enter your username.')).toBeVisible();
        await expect(canvas.getByText('Enter your password.')).toBeVisible();
    },
});

export const WrongLogin = meta.story({
    beforeEach: fakeFetch(rejectLogin),
    play: async ({ canvas, userEvent }) => {
        await fillIn({ canvas, userEvent });
        await userEvent.keyboard('{Enter}');
        const alert = await canvas.findByRole('alert');
        await expect(alert).toHaveFocus();
        await expect(alert).toHaveTextContent(
            'Invalid username or password. Please try again.',
        );
    },
});

export const ServerUnreachable = meta.story({
    beforeEach: fakeFetch(() =>
        Promise.reject(new TypeError('Failed to fetch')),
    ),
    play: async ({ canvas, userEvent }) => {
        await fillIn({ canvas, userEvent });
        await userEvent.keyboard('{Enter}');
        const alert = await canvas.findByRole('alert');
        await expect(alert).toHaveFocus();
        await expect(alert).toHaveTextContent('Could not reach the server.');
    },
});

export const SessionExpired = meta.story({
    args: { sessionExpired: true },
    beforeEach: fakeFetch(rejectLogin),
});
