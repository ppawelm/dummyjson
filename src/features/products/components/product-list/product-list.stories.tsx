import { useRef, useState } from 'react';
import { expect, fn } from 'storybook/test';
import preview from '../../../../../.storybook/preview';
import type { ProductListResult } from '../../hooks/use-products';
import type { ProductRow } from '../../model/product';
import { ProductList } from './product-list';

const names: Record<string, string> = {
    beauty: 'Beauty',
    fragrances: 'Fragrances',
    groceries: 'Groceries',
};

const product = (
    id: number,
    title: string,
    category: string,
    price: number,
): ProductRow => ({
    id,
    title,
    category,
    price,
    description: '',
    images: [],
    thumbnail: '',
});

/** DummyJSON's first ten products. */
const firstPage = [
    product(1, 'Essence Mascara Lash Princess', 'beauty', 9.99),
    product(2, 'Eyeshadow Palette with Mirror', 'beauty', 19.99),
    product(3, 'Powder Canister', 'beauty', 14.99),
    product(4, 'Red Lipstick', 'beauty', 12.99),
    product(5, 'Red Nail Polish', 'beauty', 8.99),
    product(6, 'Calvin Klein CK One', 'fragrances', 49.99),
    product(7, 'Chanel Coco Noir Eau De', 'fragrances', 129.99),
    product(8, "Dior J'adore", 'fragrances', 89.99),
    product(9, 'Dolce Shine Eau de', 'fragrances', 69.99),
    product(10, 'Gucci Bloom Eau de', 'fragrances', 79.99),
];

/** The same page after "Banana Bread" was created and "Red Lipstick" got a new price. */
const changedPage: ProductRow[] = [
    { ...product(-1, 'Banana Bread', 'groceries', 1.25), status: 'new' },
    ...firstPage
        .slice(0, 9)
        .map((row): ProductRow =>
            row.id === 4 ? { ...row, price: 10.99, status: 'edited' } : row,
        ),
];

const loaded: ProductListResult = {
    data: { rows: changedPage, total: 195, page: 1, pageCount: 20 },
    isPending: false,
    isError: false,
    error: null,
    refetchFailed: false,
    isPlaceholderData: false,
    refetch: fn(),
};

const meta = preview.meta({
    component: ProductList,
    args: {
        list: loaded,
        page: 1,
        pageSize: 10,
        sort: 'default',
        onSortChange: fn(),
        onPageChange: fn(),
        onPageSizeChange: fn(),
        onClearFilters: fn(),
        onDelete: fn(),
        categoryName: (slug) => names[slug] ?? slug,
        countRef: { current: null },
    },
    // The rows never change here: loading, sorting and deleting them is the page's job.
    render: function Render(args) {
        const [page, setPage] = useState(args.page);
        const [pageSize, setPageSize] = useState(args.pageSize);
        const [sort, setSort] = useState(args.sort);
        const countRef = useRef<HTMLParagraphElement>(null);

        return (
            <ProductList
                {...args}
                page={page}
                onPageChange={(next) => {
                    args.onPageChange(next);
                    setPage(next);
                }}
                pageSize={pageSize}
                onPageSizeChange={(next) => {
                    args.onPageSizeChange(next);
                    setPageSize(next);
                }}
                sort={sort}
                onSortChange={(next) => {
                    args.onSortChange(next);
                    setSort(next);
                }}
                countRef={countRef}
            />
        );
    },
});

export const Default = meta.story({
    play: async ({ args, canvas, userEvent }) => {
        await expect(
            canvas.getByText('Showing 1–10 of 195 products'),
        ).toHaveRole('status');
        const deleteButton = canvas.getByRole('button', {
            name: 'Delete Banana Bread',
        });
        await userEvent.click(deleteButton);
        await expect(args.onDelete).toHaveBeenCalledWith(changedPage[0]);
        deleteButton.blur();
    },
});

/** Nothing to show yet. The count line tells screen readers, so the table doesn't. */
export const Loading = meta.story({
    args: { list: { ...loaded, data: undefined, isPending: true } },
    play: async ({ canvas }) => {
        await expect(canvas.getByText('Loading products…')).toHaveRole(
            'status',
        );
        await expect(canvas.getAllByText(/Loading products/)).toHaveLength(1);
        await expect(
            canvas.queryByRole('navigation', { name: 'Pagination' }),
        ).toBeNull();
    },
});

/** The rows from before can't be used, but the headings and the page buttons can. */
export const Updating = meta.story({
    args: {
        list: {
            ...loaded,
            data: { rows: firstPage, total: 194, page: 1, pageCount: 20 },
            isPlaceholderData: true,
        },
    },
    play: async ({ args, canvas, userEvent }) => {
        await expect(canvas.getByText('Loading products…')).toHaveRole(
            'status',
        );
        await expect(
            canvas.getByText('Red Lipstick').closest('[inert]'),
        ).not.toBeNull();
        // Going back to page 1 leaves the story as it is in Figma.
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(args.onPageChange).toHaveBeenLastCalledWith(2);
        const previous = canvas.getByRole('button', { name: 'Previous' });
        await userEvent.click(previous);
        await expect(args.onPageChange).toHaveBeenLastCalledWith(1);
        previous.blur();
    },
});

/** "Clear filters" disappears when the filters are cleared, so it moves focus to the count line. */
export const NoMatch = meta.story({
    args: {
        list: {
            ...loaded,
            data: { rows: [], total: 0, page: 1, pageCount: 1 },
        },
    },
    play: async ({ args, canvas, userEvent }) => {
        const countLine = canvas.getByText('No products');
        await expect(countLine).toHaveRole('status');
        await expect(
            canvas.getByRole('heading', { name: 'No products match' }),
        ).toBeVisible();
        await expect(
            canvas.getByText('Try another title, or clear the filters.'),
        ).toBeVisible();
        await userEvent.click(
            canvas.getByRole('button', { name: 'Clear filters' }),
        );
        await expect(args.onClearFilters).toHaveBeenCalledOnce();
        await expect(countLine).toHaveFocus();
    },
});

/** "Try again" disappears while the products load, so it moves focus to the count line. In this story nothing loads. */
export const LoadError = meta.story({
    args: {
        list: {
            ...loaded,
            data: undefined,
            isError: true,
            error: new Error('Failed to fetch'),
        },
    },
    play: async ({ args, canvas, userEvent }) => {
        await expect(canvas.getByRole('alert')).toHaveTextContent(
            /^Could not load the productsCheck your connection and try again\.Try again$/,
        );
        await userEvent.click(
            canvas.getByRole('button', { name: 'Try again' }),
        );
        await expect(args.list.refetch).toHaveBeenCalled();
        const [countLine] = canvas.getAllByRole('status');
        await expect(countLine).toHaveFocus();
    },
});

export const RefreshFailed = meta.story({
    args: { list: { ...loaded, refetchFailed: true } },
    play: async ({ canvas }) => {
        await expect(
            canvas
                .getByText(
                    "Could not refresh the products. You're seeing the last loaded list.",
                )
                .closest('[role="status"]'),
        ).toBeVisible();
        await expect(
            canvas.getByText('Showing 1–10 of 195 products'),
        ).toHaveRole('status');
        await expect(
            canvas.getByRole('button', { name: 'Delete Banana Bread' }),
        ).toBeEnabled();
    },
});
