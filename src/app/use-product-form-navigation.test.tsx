import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { expect, test } from 'vitest';
import type { ProductValues } from '@/features/products/model/product';
import { useProductFormNavigation } from './use-product-form-navigation';

const LIST = '/?category=groceries&sortBy=price&page=2';
const PATH = '/products/16/edit';

const typed: ProductValues = {
    title: 'Apple pie',
    description: '',
    category: 'groceries',
    price: 4.5,
    images: ['https://example.com/pie.webp'],
};

/** Opens a form as the second page of a history that starts with the details page of product 1. */
function open(state?: unknown) {
    const wrapper = ({ children }: { children: ReactNode }) => (
        <MemoryRouter
            initialEntries={['/products/1', { pathname: PATH, state }]}
            initialIndex={1}
        >
            {children}
        </MemoryRouter>
    );
    const { result } = renderHook(
        () => ({
            form: useProductFormNavigation(),
            location: useLocation(),
            navigate: useNavigate(),
        }),
        { wrapper },
    );
    return {
        form: () => result.current.form,
        url: () =>
            result.current.location.pathname + result.current.location.search,
        state: () => result.current.location.state as unknown,
        goBack: () => act(async () => result.current.navigate(-1)),
    };
}

test('the list comes from the state, with its filters, sorting and page', () => {
    const { form } = open({ from: LIST });
    expect(form().listHref).toBe(LIST);
    expect(form().restoredValues).toBeUndefined();
});

test.each([
    ['no state', undefined],
    ['a state that is not an object', 'x'],
    ['a state without from', { other: 1 }],
    ['a from that is not text', { from: 5 }],
    ['another page of the app', { from: '/products/16' }],
    ['the login page', { from: '/login?from=%2F' }],
    ['another site', { from: 'https://evil.example/' }],
    ['another site without a protocol', { from: '//evil.example/' }],
    ['another site behind a dot', { from: '/.//evil.example/' }],
])('%s leads to /', (_, state) => {
    expect(open(state).form().listHref).toBe('/');
});

test('the typed values come from the state', () => {
    expect(open({ from: LIST, values: typed }).form()).toMatchObject({
        listHref: LIST,
        restoredValues: typed,
    });
});

test.each([
    ['a missing field', { ...typed, images: undefined }],
    ['a price as text', { ...typed, price: '4.5' }],
    ['text', 'Apple pie'],
])(
    'values of another shape are ignored, and the list stays: %s',
    (_, values) => {
        const { form } = open({ from: LIST, values });
        expect(form().restoredValues).toBeUndefined();
        expect(form().listHref).toBe(LIST);
    },
);

test('goToList replaces the form', async () => {
    const { form, url, goBack } = open({ from: LIST });
    act(() => form().goToList());
    expect(url()).toBe(LIST);
    await goBack();
    expect(url()).toBe('/products/1');
});

test('reopen adds a step, and passes the list and the values on', async () => {
    const { form, url, state, goBack } = open({ from: LIST });
    const { reopen } = form();
    act(() => form().goToList());
    act(() => reopen(PATH, typed));
    expect(url()).toBe(PATH);
    expect(state()).toEqual({ from: LIST, values: typed });
    expect(form().restoredValues).toEqual(typed);
    await goBack();
    expect(url()).toBe(LIST);
});

test('signInAgain replaces the page with the login page, with the form to return to', async () => {
    const { form, url, state, goBack } = open({ from: LIST });
    act(() => form().signInAgain(PATH, typed));
    expect(url()).toBe('/login?from=%2Fproducts%2F16%2Fedit&reason=expired');
    expect(state()).toEqual({ from: LIST, values: typed });
    await goBack();
    expect(url()).toBe('/products/1');
});
