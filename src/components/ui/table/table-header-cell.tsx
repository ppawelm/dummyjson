import { cn } from '@/components/ui/cn/cn';
import {
    ArrowDownIcon,
    ArrowUpIcon,
    SortIcon,
} from '@/components/ui/icons/icons';

const icons = {
    none: SortIcon,
    ascending: ArrowUpIcon,
    descending: ArrowDownIcon,
};

type TableHeaderCellProps = {
    children: string;
    /** The current order. Leave it out if the column can't be sorted. */
    sort?: keyof typeof icons;
    onSort?: () => void;
    className?: string;
};

/** A column heading. If the column can be sorted, the heading is a button. */
function TableHeaderCell({
    children,
    sort,
    onSort,
    className,
}: TableHeaderCellProps) {
    const Icon = sort && icons[sort];

    return (
        <th
            scope="col"
            aria-sort={sort}
            className={cn(
                'h-10 px-2 text-left text-label first:pl-4 last:pr-4',
                className,
            )}
        >
            {Icon ? (
                <button
                    type="button"
                    onClick={onSort}
                    className="flex h-10 items-center gap-1 rounded-md underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                >
                    {children}
                    <Icon
                        aria-hidden
                        className={cn(
                            'size-4',
                            sort === 'none' && 'text-muted-foreground',
                        )}
                    />
                </button>
            ) : (
                children
            )}
        </th>
    );
}

export { TableHeaderCell };
