import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { onTestFinished, vi } from 'vitest';
import { logOut } from '@/app/log-out';
import { listenForSessionExpiry } from '@/app/session-expiry';
import type { ProductValues } from '@/features/products/model/product';
import { setAccessToken } from '@/lib/auth';
import { queryClient } from '@/lib/query-client';
import { createFakeDummyJson } from './fake-dummyjson';
import { renderApp } from './render-app';

type User = ReturnType<typeof userEvent.setup>;

/**
 * Opens the app, signed in, as it runs in the browser: with its own query client, and a 401 that ends the session. Use
 * `renderApp` when neither matters. Prepare `fake` first for an answer that is needed at once. Everything is undone when
 * the test ends.
 */
export function openApp(
    entries: string | string[],
    fake = createFakeDummyJson(),
) {
    vi.stubGlobal('fetch', (async (input, init) =>
        new URL(String(input)).pathname === '/auth/login'
            ? Response.json({
                  accessToken: 'second',
                  firstName: 'Emily',
                  lastName: 'Johnson',
              })
            : fake.fetch(input, init)) satisfies typeof fetch);
    setAccessToken('first');
    const user = userEvent.setup();
    const router = renderApp(entries, { client: queryClient });
    const stopListening = listenForSessionExpiry(router);
    onTestFinished(() => {
        stopListening();
        logOut();
        vi.unstubAllGlobals();
    });

    return {
        fake,
        router,
        user,
        url: () =>
            router.state.location.pathname + router.state.location.search,
        goBack: () => act(() => router.navigate(-1)),
        requests: (start: string) =>
            fake.requests.filter((request) => request.startsWith(start)),
    };
}

/** The product titles in the list, from top to bottom. */
export const listedTitles = () =>
    within(screen.getByRole('table', { name: 'Products' }))
        .getAllByRole('row')
        .map((row) => within(row).queryAllByRole('link')[0]?.textContent)
        .filter((title) => title !== undefined);

/** The toasts on screen, as "title: description". `hidden`, because an error toast is in no role tree until focused. */
export const toasts = () =>
    within(screen.getByLabelText('Notifications'))
        .queryAllByRole('heading', { hidden: true })
        .map(
            (title) =>
                `${title.textContent}: ${title.nextElementSibling?.textContent}`,
        );

/** "Try again" in the only toast that has it. */
export const toastButton = () =>
    within(screen.getByLabelText('Notifications')).getByRole('button', {
        name: 'Try again',
        hidden: true,
    });

/** Lets queued requests, timers and renders run, so a test can check that something did not happen. */
export const settle = () =>
    act(() => new Promise((resolve) => setTimeout(resolve, 30)));

const textField = (name: string) =>
    screen.getByRole<HTMLInputElement>('textbox', { name });
const categoryField = () =>
    screen.getByRole<HTMLSelectElement>('combobox', { name: 'Category' });

/** What the product form on screen holds. The price is the text in its field. */
export const formValues = () => ({
    title: textField('Title').value,
    price: textField('Price ($)').value,
    category: categoryField().value,
    description: textField('Description').value,
    images: screen
        .getAllByRole<HTMLInputElement>('textbox', {
            name: /^Image \d+ address$/,
        })
        .map((field) => field.value),
});

/** Types over the given fields of the product form. Only the first image can be changed. */
export async function fillForm(user: User, values: Partial<ProductValues>) {
    const texts = {
        Title: values.title,
        'Price ($)': values.price?.toString(),
        Description: values.description,
        'Image 1 address': values.images?.[0],
    };
    for (const [name, text] of Object.entries(texts)) {
        if (text !== undefined) {
            await user.clear(textField(name));
            await user.type(textField(name), text);
        }
    }
    if (values.category !== undefined) {
        await within(categoryField()).findByRole('option', {
            name: 'Groceries',
        });
        await user.selectOptions(categoryField(), values.category);
    }
}

/** Signs in on the login page. */
export async function signIn(user: User) {
    await user.type(await screen.findByLabelText('Username'), 'someone');
    await user.type(screen.getByLabelText('Password'), 'secret');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
}
