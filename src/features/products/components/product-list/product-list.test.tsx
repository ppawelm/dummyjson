import { within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ComponentProps } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';
import products from '@/testing/fixtures/products.json';
import { render, screen } from '@/testing/render';
import { setViewport } from '@/testing/viewport';
import type { ProductListResult } from '../../hooks/use-products';
import { ProductList } from './product-list';

const firstPage = {
    rows: products.slice(0, 10),
    total: 194,
    page: 1,
    pageCount: 20,
};

const loaded: ProductListResult = {
    data: firstPage,
    isPending: false,
    isError: false,
    error: null,
    refetchFailed: false,
    isPlaceholderData: false,
    refetch: () => {},
};

const pending: ProductListResult = {
    ...loaded,
    data: undefined,
    isPending: true,
};

const updating: ProductListResult = { ...loaded, isPlaceholderData: true };

const noMatch: ProductListResult = {
    ...loaded,
    data: { rows: [], total: 0, page: 1, pageCount: 1 },
};

const failed: ProductListResult = {
    ...loaded,
    data: undefined,
    isError: true,
    error: new Error('Failed to fetch'),
};

// jsdom has no `scrollIntoView`.
const scrollIntoView = vi.fn<(this: Element) => void>();

beforeEach(() => {
    scrollIntoView.mockReset();
    Element.prototype.scrollIntoView = scrollIntoView;
});

function setup(props: Partial<ComponentProps<typeof ProductList>> = {}) {
    const countRef = createRef<HTMLParagraphElement>();
    const ui = (changed: typeof props = {}) => (
        <ProductList
            list={loaded}
            page={1}
            pageSize={10}
            sort="default"
            onSortChange={() => {}}
            onPageChange={() => {}}
            onPageSizeChange={() => {}}
            onClearFilters={() => {}}
            onDelete={() => {}}
            categoryName={(slug) => slug}
            countRef={countRef}
            {...props}
            {...changed}
        />
    );
    const { rerender } = render(ui());

    return {
        user: userEvent.setup(),
        countLine: () => countRef.current!,
        update: (changed: typeof props) => rerender(ui(changed)),
    };
}

const button = (name: string) => screen.getByRole('button', { name });
const pagination = () =>
    screen.queryByRole('navigation', { name: 'Pagination' });

test('shows the count, the rows and the page buttons', () => {
    const { countLine } = setup();

    expect(countLine()).toHaveRole('status');
    expect(countLine()).toHaveTextContent(/^Showing 1–10 of 194 products$/);
    expect(screen.getAllByRole('row')).toHaveLength(11);
    expect(button('Page 1')).toHaveAttribute('aria-current', 'page');
    expect(button('Page 20')).toBeInTheDocument();
});

test('loading shows grey rows and no page buttons, and only the count line announces it', () => {
    const { countLine } = setup({ list: pending });

    expect(countLine()).toHaveTextContent(/^Loading products…$/);
    expect(countLine().children).toHaveLength(0);
    expect(screen.getAllByText(/Loading products/)).toEqual([countLine()]);
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(6);
    expect(pagination()).toBeNull();
});

test('a page past the end shows the loading state, not "No products match"', () => {
    const { countLine } = setup({
        page: 99,
        list: {
            ...loaded,
            data: { rows: [], total: 194, page: 20, pageCount: 20 },
            refetchFailed: true,
        },
    });

    expect(screen.queryByText('No products match')).toBeNull();
    expect(screen.queryByText(/Could not refresh/)).toBeNull();
    expect(countLine()).toHaveTextContent(/^Loading products…$/);
    expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(6);
    expect(pagination()).toBeNull();
});

test('updating says so, locks the old rows and keeps the page buttons working', async () => {
    const onPageChange = vi.fn();
    const { user, countLine } = setup({ list: updating, onPageChange });

    expect(countLine()).toHaveTextContent(/^Loading products…$/);
    expect(countLine().children).toHaveLength(0);
    expect(
        screen.getByText(products[0].title).closest('[inert]'),
    ).not.toBeNull();

    await user.click(button('Page 2'));
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2);
});

test('while updating, "Next" asks for the page after the one in the URL', async () => {
    const onPageChange = vi.fn();
    const { user, update } = setup({ list: updating, page: 2, onPageChange });

    expect(button('Page 2')).toHaveAttribute('aria-current', 'page');
    await user.click(button('Next'));
    expect(onPageChange).toHaveBeenLastCalledWith(3);

    update({ page: 99 });
    expect(button('Page 20')).toHaveAttribute('aria-current', 'page');
});

test('once loaded, the page buttons show the page of the data', () => {
    setup({ page: 99, list: { ...loaded, data: { ...firstPage, page: 20 } } });

    expect(button('Page 20')).toHaveAttribute('aria-current', 'page');
});

test('no match: "Clear filters" clears them and moves focus to the count line', async () => {
    const onClearFilters = vi.fn();
    const { user, countLine } = setup({ list: noMatch, onClearFilters });

    expect(countLine()).toHaveTextContent(/^No products$/);
    expect(
        screen.getByRole('heading', { name: 'No products match' }),
    ).toBeInTheDocument();
    expect(
        screen.getByText('Try another title, or clear the filters.'),
    ).toBeInTheDocument();
    expect(pagination()).toBeNull();

    await user.click(button('Clear filters'));
    expect(onClearFilters).toHaveBeenCalledOnce();
    expect(countLine()).toHaveFocus();
});

test('a load error replaces the table: "Try again" loads again and moves focus to the count line', async () => {
    const refetch = vi.fn();
    const { user, countLine, update } = setup({ list: { ...failed, refetch } });
    const line = countLine();

    const alert = screen.getByRole('alert');
    expect(
        within(alert).getByRole('heading', {
            name: 'Could not load the products',
        }),
    ).toBeInTheDocument();
    expect(alert).toHaveTextContent('Check your connection and try again.');
    expect(screen.queryByRole('table')).toBeNull();
    expect(pagination()).toBeNull();
    expect(line).toBeEmptyDOMElement();

    await user.click(button('Try again'));
    expect(refetch).toHaveBeenCalledOnce();
    expect(line).toHaveFocus();

    // The same element goes from empty to this text while it has focus, so screen readers hear it.
    update({ list: pending });
    expect(line).toHaveFocus();
    expect(line).toHaveTextContent(/^Loading products…$/);
});

test('a failed refresh is announced by a region that was already there, and the rows stay usable', async () => {
    const onDelete = vi.fn();
    const { user, countLine, update } = setup({ onDelete });
    const regions = screen.getAllByRole('status');
    expect(regions).toHaveLength(2);
    const region = regions.find((element) => element !== countLine())!;
    expect(region).toBeEmptyDOMElement();

    update({ list: { ...loaded, refetchFailed: true } });
    expect(region).toHaveTextContent(
        "Could not refresh the products. You're seeing the last loaded list.",
    );
    expect(screen.getAllByRole('status')).toEqual([countLine(), region]);

    await user.click(button(`Delete ${products[0].title}`));
    expect(onDelete).toHaveBeenCalledExactlyOnceWith(products[0]);
});

test('changing the page scrolls to the count line and leaves focus on the button', async () => {
    const onPageChange = vi.fn();
    const { user, countLine } = setup({ onPageChange });

    await user.click(button('Next'));

    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2);
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(scrollIntoView.mock.contexts[0]).toBe(countLine());
    expect(button('Next')).toHaveFocus();
});

test('changing the rows per page reports the new size and does not scroll', async () => {
    const onPageSizeChange = vi.fn();
    const { user } = setup({ onPageSizeChange });

    await user.selectOptions(screen.getByLabelText('Rows per page'), '50');

    expect(onPageSizeChange).toHaveBeenCalledExactlyOnceWith(50);
    expect(scrollIntoView).not.toHaveBeenCalled();
});

test('in the default order no heading is sorted, and Price asks for the lowest first', async () => {
    const onSortChange = vi.fn();
    const { user } = setup({ onSortChange });

    for (const name of ['Title', 'Price']) {
        expect(screen.getByRole('columnheader', { name })).toHaveAttribute(
            'aria-sort',
            'none',
        );
    }
    await user.click(button('Price'));
    expect(onSortChange).toHaveBeenCalledExactlyOnceWith('price-asc');
});

test.each(['desktop', 'phone'] as const)(
    'shows the readable category name on a %s',
    (viewport) => {
        setViewport(viewport);
        const shirt = products.find((p) => p.category === 'mens-shirts')!;
        setup({
            list: { ...loaded, data: { ...firstPage, rows: [shirt] } },
            categoryName: (slug) =>
                slug === 'mens-shirts' ? 'Mens Shirts' : slug,
        });

        expect(screen.getByText('Mens Shirts')).toBeInTheDocument();
        expect(screen.queryByText('mens-shirts')).toBeNull();
    },
);
