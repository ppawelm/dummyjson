import type { Key, ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton/skeleton';
import { TableCell } from './table-cell';
import { TableHeaderCell } from './table-header-cell';
import { TableMobileList } from './table-mobile';
import { skeletons, type TableSkeletonShape } from './table-skeletons';
import { useMediaQuery } from './use-media-query';

// Class names are written in full, so Tailwind finds them. The padding of the cell is included.
const widths = {
    auto: '',
    fit: 'w-px',
    thumbnail: 'w-16',
    /** 144 px, for a badge. */
    badge: 'w-36',
    /** 106 px, for a price or another short value. */
    'short-text': 'w-26.5',
    /** 222 px, for three compact buttons. */
    buttons: 'w-55.5',
};

type TableColumnWidth = keyof typeof widths;

/** Where a column goes in the phone card. */
type TableMobileRole = 'media' | 'title' | 'detail' | 'actions' | 'hidden';

type TableSort<TId extends string = string> = {
    column: TId;
    direction: 'ascending' | 'descending';
};

type TableColumn<T, TId extends string = string> = {
    /** A stable key, and what `sort.column` refers to. */
    id: TId;
    header: string;
    cell: (row: T) => ReactNode;
    /** The heading becomes a button that asks for this column's order. */
    sortable?: boolean;
    /** In the table, screen readers still announce the heading. In a phone card, a `detail` shows only its value. */
    hideHeader?: boolean;
    /**
     * Default `auto`: as wide as the content, plus a share of the space that's left. The columns stay in place when the
     * rows change if only one of them is `auto`, and none is `fit`.
     */
    width?: TableColumnWidth;
    /** The shape of this column's cell while loading. Default `text`. */
    skeleton?: TableSkeletonShape;
    /**
     * Where this column goes in the phone card when there's no `mobileItemRenderer`. Default `detail`: a line under
     * the title, with the header in front of the value unless `hideHeader` is set. An empty cell (`null`, `undefined`,
     * `false` or `''`) is left out. The children of an `actions` cell share the row's width equally, so return a
     * fragment of buttons for equal-width buttons.
     */
    mobile?: TableMobileRole;
};

type TableProps<T, TId extends string> = {
    /** Shown to screen readers only. */
    caption: string;
    columns: readonly TableColumn<T, TId>[];
    rows: readonly T[];
    getRowKey: (row: T) => Key;
    /** Replaces the rows with skeleton rows. */
    loading?: boolean;
    /** How many skeleton rows to show. Default 5. */
    loadingRows?: number;
    /** Tells screen readers about `loading`. Default `true`. Turn it off when the page has its own live region for it. */
    announceLoading?: boolean;
    /**
     * The rows are from before and new ones are loading: they're faded and can't be used. The headings and the `empty`
     * slot stay usable. Ignored while `loading`.
     */
    updating?: boolean;
    /**
     * Shown when there are no rows and the table isn't loading: in one full-width row of the table, or in a bordered
     * box on phones.
     */
    empty?: ReactNode;
    sort?: TableSort<NoInfer<TId>>;
    onSortChange?: (sort: TableSort<NoInfer<TId>>) => void;
    /**
     * Below `md`, each row renders as this instead of the default card. There are no headings on phones, so the page
     * provides any sort control.
     */
    mobileItemRenderer?: (row: T) => ReactNode;
    /** Below `md`, what each loading row shows instead of the default skeleton card. */
    mobileItemSkeleton?: ReactNode;
};

const rowClasses = 'border-b last:border-b-0';

/**
 * Renders rows from a column config. It never sorts, filters or paginates. It reports the heading the user clicked
 * through `onSortChange`. Below `md` (768 px) it renders a list of cards instead of a table.
 */
function Table<T, TId extends string>({
    caption,
    columns,
    rows,
    getRowKey,
    loading = false,
    loadingRows = 5,
    announceLoading = true,
    updating = false,
    empty,
    sort,
    onSortChange,
    mobileItemRenderer,
    mobileItemSkeleton,
}: TableProps<T, TId>) {
    const desktop = useMediaQuery('isDesktop');

    if (!desktop) {
        return (
            <TableMobileList
                caption={caption}
                columns={columns}
                rows={rows}
                getRowKey={getRowKey}
                loading={loading}
                loadingRows={loadingRows}
                announceLoading={announceLoading}
                updating={updating}
                empty={empty}
                mobileItemRenderer={mobileItemRenderer}
                mobileItemSkeleton={mobileItemSkeleton}
            />
        );
    }

    const heading = (column: TableColumn<T, TId>) => {
        const className = widths[column.width ?? 'auto'];

        if (column.hideHeader) {
            return (
                <th key={column.id} scope="col" className={className}>
                    <span className="sr-only">{column.header}</span>
                </th>
            );
        }

        if (!column.sortable) {
            return (
                <TableHeaderCell key={column.id} className={className}>
                    {column.header}
                </TableHeaderCell>
            );
        }

        const direction = sort?.column === column.id ? sort.direction : 'none';

        return (
            <TableHeaderCell
                key={column.id}
                className={className}
                sort={direction}
                onSort={() =>
                    onSortChange?.({
                        column: column.id,
                        direction:
                            direction === 'ascending'
                                ? 'descending'
                                : 'ascending',
                    })
                }
            >
                {column.header}
            </TableHeaderCell>
        );
    };

    const body = () => {
        if (loading) {
            return Array.from({ length: loadingRows }, (_, index) => (
                <tr key={index} aria-hidden className={rowClasses}>
                    {columns.map((column) => (
                        <TableCell
                            key={column.id}
                            className={widths[column.width ?? 'auto']}
                        >
                            <Skeleton
                                className={skeletons[column.skeleton ?? 'text']}
                            />
                        </TableCell>
                    ))}
                </tr>
            ));
        }

        if (rows.length === 0) {
            return (
                empty && (
                    <tr>
                        <TableCell colSpan={columns.length}>{empty}</TableCell>
                    </tr>
                )
            );
        }

        return rows.map((row) => (
            <tr key={getRowKey(row)} className={rowClasses}>
                {columns.map((column) => (
                    <TableCell
                        key={column.id}
                        className={widths[column.width ?? 'auto']}
                    >
                        {column.cell(row)}
                    </TableCell>
                ))}
            </tr>
        ));
    };

    // Only rows fade and lock. With no rows, `empty` stays usable.
    const stale = updating && !loading && rows.length > 0;

    return (
        <div className="overflow-x-auto rounded-xl border">
            {announceLoading && (
                <p role="status" className="sr-only">
                    {loading ? `Loading ${caption.toLowerCase()}` : ''}
                </p>
            )}
            <table className="w-full" aria-busy={loading || stale || undefined}>
                <caption className="sr-only">{caption}</caption>
                <thead className="border-b">
                    <tr>{columns.map(heading)}</tr>
                </thead>
                <tbody
                    inert={stale || undefined}
                    className={stale ? 'opacity-50' : undefined}
                >
                    {body()}
                </tbody>
            </table>
        </div>
    );
}

export { Table };
export type {
    TableColumn,
    TableColumnWidth,
    TableMobileRole,
    TableProps,
    TableSkeletonShape,
    TableSort,
};
