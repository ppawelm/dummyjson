import { useState } from 'react';
import { expect, fn } from 'storybook/test';
import preview from '../../../../../.storybook/preview';
import { FilterBar } from './filter-bar';

const empty = { search: '', category: '', minPrice: '', maxPrice: '' };

const meta = preview.meta({
    component: FilterBar,
    args: {
        filters: { ...empty, category: 'groceries', maxPrice: '5' },
        sort: 'price-asc',
        categories: [
            { slug: 'beauty', name: 'Beauty' },
            { slug: 'groceries', name: 'Groceries' },
        ],
        onFiltersChange: () => {},
        onClear: () => {},
        onSortChange: () => {},
    },
    render: function Render(args) {
        const [filters, setFilters] = useState(args.filters);
        const [sort, setSort] = useState(args.sort);

        return (
            <FilterBar
                {...args}
                filters={filters}
                onFiltersChange={(change) =>
                    setFilters({ ...filters, ...change })
                }
                onClear={() => setFilters(empty)}
                sort={sort}
                onSortChange={setSort}
            />
        );
    },
});

/** On phones, press "Filters" to open the category and price. From `md:` up, all fields are side by side. */
export const Default = meta.story({});

/** The typed prices aren't applied, so "Filters" doesn't count them. On phones, the message is in the panel. */
export const PriceError = meta.story({
    args: {
        filters: {
            ...empty,
            category: 'groceries',
            minPrice: '10',
            maxPrice: '5',
        },
        priceError: "The minimum can't be higher than the maximum.",
    },
    play: async ({ canvas }) => {
        await expect(
            canvas.getByLabelText('Minimum'),
        ).toHaveAccessibleDescription(
            "The minimum can't be higher than the maximum.",
        );
    },
});

/** "Try again" moves focus to the category. In this story the retry never succeeds. */
export const CategoriesFailed = meta.story({
    args: {
        filters: empty,
        sort: 'default',
        categories: [],
        categoriesFailed: true,
        onRetryCategories: fn(),
    },
    play: async ({ canvas }) => {
        await expect(
            canvas.getByLabelText('Category'),
        ).toHaveAccessibleDescription('Could not load the categories.');
    },
});
