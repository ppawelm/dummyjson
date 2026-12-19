import { useState } from 'react';
import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/empty-state/empty-state';
import { NoResultsIcon } from '@/components/ui/icons/icons';
import preview from '../../../../../.storybook/preview';
import { ProductTable } from './product-table';

const image = (name: string) =>
    `https://cdn.dummyjson.com/product-images/groceries/${name}/thumbnail.webp`;

const meta = preview.meta({
    component: ProductTable,
    args: {
        items: [],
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
        items: [
            {
                product: {
                    id: 30,
                    title: 'Lemon',
                    category: 'groceries',
                    price: 0.79,
                    thumbnail: image('lemon'),
                },
            },
            {
                product: {
                    id: -1,
                    title: 'Banana Bread',
                    category: 'groceries',
                    price: 1.25,
                    thumbnail: '',
                },
                status: 'new',
            },
            {
                product: {
                    id: 16,
                    title: 'Apple',
                    category: 'groceries',
                    price: 1.99,
                    thumbnail: image('apple'),
                },
                status: 'edited',
            },
            {
                product: {
                    id: 25,
                    title: 'Organic Free-Range Extra Large Brown Eggs from Happy Hens, Family Pack of Thirty',
                    category: 'groceries',
                    price: 12.49,
                    thumbnail: '',
                },
            },
        ],
    },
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
