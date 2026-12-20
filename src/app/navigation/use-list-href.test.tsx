import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { expect, test } from 'vitest';
import { useListHref } from './use-list-href';

const LIST = '/?category=groceries&sortBy=price&page=2';

function listHrefAt(address: string, state?: unknown) {
    const [pathname, search] = address.split('?');
    const entry = { pathname, search: search && `?${search}`, state };
    const wrapper = ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
    );
    return renderHook(() => useListHref(), { wrapper }).result.current;
}

test.each([
    ['without a state', undefined],
    ['also when its entry received another list', { from: '/?page=3' }],
])('on the list, it is the address with the query, %s', (_, state) => {
    expect(listHrefAt(LIST, state)).toBe(LIST);
});

test.each(['/products/16', '/products/16?tab=1', '/products/16/edit', '/nope'])(
    'on %s, it is the list that the history entry received',
    (address) => {
        expect(listHrefAt(address, { from: LIST })).toBe(LIST);
    },
);

test.each([
    ['no state', undefined],
    ['null', null],
    ['a text', 'x'],
    ['a number', 5],
    ['an array', [LIST]],
    ['a state without from', { other: 1 }],
    ['a from that is not text', { from: 5 }],
    ['a from that is null', { from: null }],
    ['a from that is an array', { from: [LIST] }],
    ['another page of the app', { from: '/products/16' }],
    ['the login page', { from: '/login?from=%2F' }],
    ['another site', { from: 'https://evil.example/' }],
    ['another site without a protocol', { from: '//evil.example/' }],
    ['another site behind a dot', { from: '/.//evil.example/' }],
])('%s leads to /', (_, state) => {
    expect(listHrefAt('/products/16', state)).toBe('/');
});
