import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button/button';
import { cn } from '@/components/ui/cn/cn';
import { Field } from '@/components/ui/field/field';
import { SearchIcon } from '@/components/ui/icons/icons';
import { Input } from '@/components/ui/input/input';
import { PriceRange } from '@/components/ui/price-range/price-range';
import { Select } from '@/components/ui/select/select';
import {
    countHiddenFilters,
    sortOptions,
    type FilterFormValues,
    type ProductSort,
} from '../../model/filter-form';

type FilterBarProps = {
    filters: FilterFormValues;
    /** Called on every key press, with only what changed. Debouncing the search is up to the caller. */
    onFiltersChange: (change: Partial<FilterFormValues>) => void;
    onClear: () => void;
    sort: ProductSort;
    onSortChange: (sort: ProductSort) => void;
    categories: { slug: string; name: string }[];
    /** Shows a hint under the category, with a "Try again" button. The other filters still work. */
    categoriesFailed?: boolean;
    onRetryCategories?: () => void;
    /** Says why the typed prices aren't applied. */
    priceError?: string;
};

/** Search, filters and sorting. On phones, the category and price fold behind a button. */
export function FilterBar({
    filters,
    onFiltersChange,
    onClear,
    sort,
    onSortChange,
    categories,
    categoriesFailed = false,
    onRetryCategories,
    priceError,
}: FilterBarProps) {
    const [isOpen, setIsOpen] = useState(false);
    const panelId = useId();
    const categoryRef = useRef<HTMLSelectElement>(null);
    const hiddenFilters = countHiddenFilters(filters, priceError !== undefined);
    const isCategoryListed =
        filters.category === '' ||
        categories.some(({ slug }) => slug === filters.category);

    function retryCategories() {
        // The button disappears as soon as the retry starts, so focus moves first.
        categoryRef.current?.focus();
        onRetryCategories?.();
    }

    return (
        <div
            role="search"
            className="grid grid-cols-[auto_1fr] gap-2 md:flex md:flex-wrap md:items-start md:gap-4"
        >
            {/* An item wraps before it shrinks, so this one starts small and grows into the space that's left. */}
            <Field
                label="Title"
                labelVisibility="desktop"
                className="col-span-2 md:max-w-65 md:grow md:basis-50"
            >
                <Input
                    type="search"
                    icon={SearchIcon}
                    placeholder="Search by title…"
                    value={filters.search}
                    onChange={(event) =>
                        onFiltersChange({ search: event.target.value })
                    }
                />
            </Field>
            <Button
                variant="outline"
                className="md:hidden"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setIsOpen(!isOpen)}
            >
                Filters{hiddenFilters > 0 && ` (${hiddenFilters})`}
            </Button>
            {/* On larger screens the panel disappears as a box, and its fields join the row. */}
            <div
                id={panelId}
                className={cn(
                    'col-span-2 row-start-3 flex-col gap-4 rounded-lg border p-4 md:contents',
                    isOpen ? 'flex' : 'hidden',
                )}
            >
                <div className="flex flex-col gap-1 md:w-45">
                    <Field
                        label="Category"
                        hint={
                            categoriesFailed
                                ? 'Could not load the categories.'
                                : undefined
                        }
                    >
                        <Select
                            ref={categoryRef}
                            value={filters.category}
                            onChange={(event) =>
                                onFiltersChange({
                                    category: event.target.value,
                                })
                            }
                        >
                            <option value="">All categories</option>
                            {/* From the URL, while the names are loading or after they failed to load. */}
                            {!isCategoryListed && (
                                <option value={filters.category}>
                                    {filters.category}
                                </option>
                            )}
                            {categories.map(({ slug, name }) => (
                                <option key={slug} value={slug}>
                                    {name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    {categoriesFailed && (
                        <Button
                            variant="link"
                            className="self-start"
                            onClick={retryCategories}
                        >
                            Try again
                        </Button>
                    )}
                </div>
                <div className="md:w-52">
                    <PriceRange
                        label="Price ($)"
                        min={filters.minPrice}
                        max={filters.maxPrice}
                        onChange={({ min, max }) =>
                            onFiltersChange({ minPrice: min, maxPrice: max })
                        }
                        error={priceError}
                    />
                </div>
                <Button
                    variant="link"
                    className="self-start md:hidden"
                    onClick={onClear}
                >
                    Clear filters
                </Button>
            </div>
            <Field
                label="Sort by"
                labelVisibility="desktop"
                className="md:w-48"
            >
                <Select
                    value={sort}
                    onChange={(event) =>
                        onSortChange(event.target.value as ProductSort)
                    }
                >
                    {sortOptions.map(({ value, label }) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </Select>
            </Field>
            {/* Lined up with the fields, below the height of their labels. */}
            <Button
                variant="link"
                className="mt-6 hidden md:inline-flex"
                onClick={onClear}
            >
                Clear filters
            </Button>
        </div>
    );
}
