import { useState } from 'react';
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

/** On phones, press "Filters" to open the category and price. From `md:` up, they're in one row. */
export const Default = meta.story({});
