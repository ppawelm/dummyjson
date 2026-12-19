import { useId, useState } from 'react';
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
    priceError,
}: FilterBarProps) {
    const [isOpen, setIsOpen] = useState(false);
    const panelId = useId();
    const hiddenFilters = countHiddenFilters(filters);

    return (
        <div
            role="search"
            className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-start md:gap-4"
        >
            <Field
                label="Title"
                labelVisibility="desktop"
                className="col-span-2 md:w-65"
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
                <Field label="Category" className="md:w-45">
                    <Select
                        value={filters.category}
                        onChange={(event) =>
                            onFiltersChange({ category: event.target.value })
                        }
                    >
                        <option value="">All categories</option>
                        {categories.map(({ slug, name }) => (
                            <option key={slug} value={slug}>
                                {name}
                            </option>
                        ))}
                    </Select>
                </Field>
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
