import { useState } from 'react';
import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/empty-state/empty-state';
import { NoResultsIcon } from '@/components/ui/icons/icons';
import preview from '../../../../../.storybook/preview';
import { ProductTable } from './product-table';

const image = (name: string) =>
    `https://cdn.dummyjson.com/product-images/groceries/${name}/thumbnail.webp`;

const groceries = {
    description: '',
    category: 'groceries',
    images: [],
    thumbnail: '',
};

const meta = preview.meta({
    component: ProductTable,
    args: {
        rows: [],
        categoryName: (slug) => (slug === 'groceries' ? 'Groceries' : slug),
        sort: 'price-asc',
        onSortChange: () => {},
        onDelete: () => {},
    },
    // Only the headings change here. Sorting the rows is the page's job. Stories open at phone width (320 px), where
    // each product is a ProductCard; pick a viewport of 768 px or wider to see the table.
    render: function Render(args) {
        const [sort, setSort] = useState(args.sort);

        return <ProductTable {...args} sort={sort} onSortChange={setSort} />;
    },
});

export const WithProducts = meta.story({
    args: {
        rows: [
            {
                ...groceries,
                id: 30,
                title: 'Lemon',
                price: 0.79,
                thumbnail: image('lemon'),
            },
            {
                ...groceries,
                id: -1,
                title: 'Banana Bread',
                price: 1.25,
                status: 'new',
            },
            {
                ...groceries,
                id: 16,
                title: 'Apple',
                price: 1.99,
                thumbnail: image('apple'),
                status: 'edited',
            },
            {
                ...groceries,
                id: 25,
                title: 'Organic Free-Range Extra Large Brown Eggs from Happy Hens, Family Pack of Thirty',
                price: 12.49,
            },
        ],
    },
});

/** A write to Apple is running: its Edit and Delete are `aria-disabled`. Open at 768 px or wider to see the table. */
export const Saving = meta.story({
    args: {
        rows: [
            WithProducts.input.args.rows[0],
            { ...WithProducts.input.args.rows[2], saving: true },
        ],
    },
});

/** The rows are from before and new ones are loading. They can't be used, but the headings can. */
export const Updating = meta.story({
    args: { ...WithProducts.input.args, updating: true },
});

export const Loading = meta.story({ args: { loading: true } });

export const Empty = meta.story({
    args: {
        empty: (
            <EmptyState
                icon={NoResultsIcon}
                title="No products match"
                description="Try another title, or clear the filters."
                action={<Button variant="outline">Clear filters</Button>}
            />
        ),
    },
});
