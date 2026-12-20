import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { onTestFinished, vi } from 'vitest';
import { logOut } from '@/app/session/log-out';
import { listenForSessionExpiry } from '@/app/session/session-expiry';
import type { ProductValues } from '@/features/products/model/product';
import { setAccessToken } from '@/lib/auth';
import { queryClient } from '@/lib/query-client';
import { createFakeDummyJson } from './fake-dummyjson';
import { renderApp } from './render-app';

type User = ReturnType<typeof userEvent.setup>;

/**
 * Opens the app, signed in, as it runs in the browser: with its own query client, and a 401 that ends the session.
 * Use `renderApp` when neither matters. Prepare `fake` first for an answer that is needed at once. Everything is undone
 * when the test ends.
 */
export function openApp(
    entries: string | string[],
    fake = createFakeDummyJson(),
) {
    vi.stubGlobal('fetch', fake.fetch);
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
        requests: fake.requestsTo,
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

/** Records if `text` is added to the page, also when it's gone again before the test could look. */
export function watchFor(text: string) {
    let seen = false;
    const look = (records: MutationRecord[]) => {
        seen ||= records.some(({ addedNodes }) =>
            [...addedNodes].some((node) => node.textContent?.includes(text)),
        );
    };
    const observer = new MutationObserver(look);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
        look(observer.takeRecords());
        observer.disconnect();
        return seen;
    };
}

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

/**
 * Replaces the text in the given fields of the product form. Only the first image can be changed. Each text goes in at
 * once, because every key renders the form. `product-form.test.tsx` types letter by letter.
 */
export async function fillForm(user: User, values: Partial<ProductValues>) {
    const texts = {
        Title: values.title,
        'Price ($)': values.price?.toString(),
        Description: values.description,
        'Image 1 address': values.images?.[0],
    };
    for (const [name, text] of Object.entries(texts)) {
        if (text !== undefined) {
            const field = textField(name);
            // Also moves focus to the field, which is where the text is pasted.
            await user.clear(field);
            await user.paste(text);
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
