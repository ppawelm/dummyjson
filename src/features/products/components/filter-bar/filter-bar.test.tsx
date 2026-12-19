import { within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ComponentProps } from 'react';
import { expect, test, vi } from 'vitest';
import { FilterBar } from '@/features/products/components/filter-bar/filter-bar';
import { render, screen } from '@/testing/render';

// jsdom applies no CSS, so both "Clear filters" buttons and the closed "Filters" panel are always found here. What shows
// at which width is checked in the browser.

type FilterBarProps = ComponentProps<typeof FilterBar>;

const noFilters = { search: '', category: '', minPrice: '', maxPrice: '' };
const categories = [
    { slug: 'groceries', name: 'Groceries' },
    { slug: 'mens-shirts', name: 'Mens Shirts' },
];
const failedHint = 'Could not load the categories.';

const defaultProps: FilterBarProps = {
    filters: noFilters,
    onFiltersChange: () => {},
    onClear: () => {},
    sort: 'default',
    onSortChange: () => {},
    categories,
};

const renderFilterBar = (props: Partial<FilterBarProps> = {}) =>
    render(<FilterBar {...defaultProps} {...props} />);

const getCategory = () =>
    screen.getByRole<HTMLSelectElement>('combobox', { name: 'Category' });

const getOptions = (select: HTMLElement) =>
    within(select)
        .getAllByRole('option')
        .map((option) => option.textContent);

test('"Sort by" offers the five orders, with the default one first', () => {
    renderFilterBar();

    expect(
        getOptions(screen.getByRole('combobox', { name: 'Sort by' })),
    ).toEqual([
        'Default order',
        'Title, A to Z',
        'Title, Z to A',
        'Price, low to high',
        'Price, high to low',
    ]);
});

test('without a failure, the category has no hint and no "Try again"', () => {
    renderFilterBar();

    expect(getCategory()).not.toHaveAccessibleDescription();
    expect(
        screen.queryByRole('button', { name: 'Try again' }),
    ).not.toBeInTheDocument();
});

test('when the categories failed, the hint describes the select', () => {
    renderFilterBar({ categories: [], categoriesFailed: true });

    expect(getCategory()).toHaveAccessibleDescription(failedHint);
});

test('"Try again" focuses the category at once, and focus stays there when the categories load', async () => {
    const user = userEvent.setup();
    const onRetryCategories = vi.fn();
    // Like the data layer: the error is gone as soon as the retry starts, and the categories come later.
    function Page() {
        const [status, setStatus] = useState('failed');

        return (
            <FilterBar
                {...defaultProps}
                categories={status === 'loaded' ? categories : []}
                categoriesFailed={status === 'failed'}
                onRetryCategories={() => {
                    onRetryCategories();
                    setStatus('loading');
                    setTimeout(() => setStatus('loaded'));
                }}
            />
        );
    }
    render(<Page />);

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetryCategories).toHaveBeenCalledOnce();
    expect(
        screen.queryByRole('button', { name: 'Try again' }),
    ).not.toBeInTheDocument();
    expect(getCategory()).toHaveFocus();

    expect(
        await screen.findByRole('option', { name: 'Mens Shirts' }),
    ).toBeInTheDocument();
    expect(getCategory()).toHaveFocus();
});

test('a category that is not in the list shows its slug, until its name has loaded', () => {
    const filters = { ...noFilters, category: 'mens-shirts' };
    const { rerender } = renderFilterBar({ filters, categories: [] });

    expect(getCategory()).toHaveValue('mens-shirts');
    expect(getCategory()).toHaveDisplayValue('mens-shirts');

    rerender(<FilterBar {...defaultProps} filters={filters} />);

    expect(getCategory()).toHaveValue('mens-shirts');
    expect(getCategory()).toHaveDisplayValue('Mens Shirts');
    expect(getOptions(getCategory())).toEqual([
        'All categories',
        'Groceries',
        'Mens Shirts',
    ]);
});

test('the price message describes both prices', () => {
    const priceError = "The minimum can't be higher than the maximum.";
    renderFilterBar({
        filters: { ...noFilters, minPrice: '10', maxPrice: '5' },
        priceError,
    });

    for (const name of ['Minimum', 'Maximum']) {
        const price = screen.getByRole('textbox', { name });
        expect(price).toBeInvalid();
        expect(price).toHaveAccessibleDescription(priceError);
    }
});

test('"Filters" does not count a price of only spaces', () => {
    renderFilterBar({ filters: { ...noFilters, minPrice: ' ' } });
    expect(screen.getByRole('button', { name: 'Filters' })).toBeInTheDocument();
});

test('"Filters" counts the category and the price range, but not a wrong price range', () => {
    const filters = {
        ...noFilters,
        category: 'groceries',
        minPrice: '10',
        maxPrice: '5',
    };
    const { rerender } = renderFilterBar({ filters });

    expect(
        screen.getByRole('button', { name: 'Filters (2)' }),
    ).toBeInTheDocument();

    rerender(
        <FilterBar
            {...defaultProps}
            filters={filters}
            priceError="The minimum can't be higher than the maximum."
        />,
    );

    expect(
        screen.getByRole('button', { name: 'Filters (1)' }),
    ).toBeInTheDocument();
});
