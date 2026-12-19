import { Fragment, type Key, type ReactNode } from 'react';
import { cn } from '@/components/ui/cn/cn';
import { Card } from '@/components/ui/card/card';
import { Skeleton } from '@/components/ui/skeleton/skeleton';
import { Text } from '@/components/ui/text/text';
import type { TableColumn, TableMobileRole } from './table';
import { skeletons } from './table-skeletons';

type TableMobileListProps<T, TId extends string> = {
    caption: string;
    columns: readonly TableColumn<T, TId>[];
    rows: readonly T[];
    getRowKey: (row: T) => Key;
    loading: boolean;
    loadingRows: number;
    announceLoading: boolean;
    updating: boolean;
    empty?: ReactNode;
    mobileItemRenderer?: (row: T) => ReactNode;
    mobileItemSkeleton?: ReactNode;
};

const isEmpty = (node: ReactNode) =>
    node === null || node === undefined || node === false || node === '';

const withRole = <T, TId extends string>(
    columns: readonly TableColumn<T, TId>[],
    role: TableMobileRole,
) => columns.filter((column) => (column.mobile ?? 'detail') === role);

/** The phone layout of `Table`: one card per row. Only `Table` uses it. */
export function TableMobileList<T, TId extends string>({
    caption,
    columns,
    rows,
    getRowKey,
    loading,
    loadingRows,
    announceLoading,
    updating,
    empty,
    mobileItemRenderer,
    mobileItemSkeleton,
}: TableMobileListProps<T, TId>) {
    const list = () => {
        if (loading) {
            return (
                <ul
                    aria-label={caption}
                    aria-busy
                    className="flex flex-col gap-4"
                >
                    {Array.from({ length: loadingRows }, (_, index) => (
                        <li key={index} aria-hidden>
                            {mobileItemSkeleton ?? (
                                <DefaultSkeletonCard columns={columns} />
                            )}
                        </li>
                    ))}
                </ul>
            );
        }

        if (rows.length === 0) {
            return empty && <div className="rounded-xl border">{empty}</div>;
        }

        return (
            <ul
                aria-label={caption}
                aria-busy={updating || undefined}
                inert={updating || undefined}
                className={cn('flex flex-col gap-4', updating && 'opacity-50')}
            >
                {rows.map((row) => (
                    <li key={getRowKey(row)}>
                        {mobileItemRenderer ? (
                            mobileItemRenderer(row)
                        ) : (
                            <DefaultCard columns={columns} row={row} />
                        )}
                    </li>
                ))}
            </ul>
        );
    };

    return (
        <div>
            {announceLoading && (
                <p role="status" className="sr-only">
                    {loading ? `Loading ${caption.toLowerCase()}` : ''}
                </p>
            )}
            {list()}
        </div>
    );
}

type CardLayoutProps = {
    media: ReactNode[];
    title: ReactNode[];
    details: ReactNode[];
    actions: ReactNode[];
};

/** Media on the left; the title and details beside it; the actions in a full-width row below. */
function CardLayout({ media, title, details, actions }: CardLayoutProps) {
    const hasTop = media.length + title.length + details.length > 0;

    return (
        <Card className="flex flex-col gap-4">
            {hasTop && (
                <div className="flex gap-4">
                    {media}
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                        {title}
                        {details}
                    </div>
                </div>
            )}
            {actions.length > 0 && (
                <div className="flex gap-2 *:flex-1">{actions}</div>
            )}
        </Card>
    );
}

function DefaultCard<T, TId extends string>({
    columns,
    row,
}: {
    columns: readonly TableColumn<T, TId>[];
    row: T;
}) {
    const cells = (role: TableMobileRole) =>
        withRole(columns, role)
            .map((column) => ({ column, content: column.cell(row) }))
            .filter(({ content }) => !isEmpty(content));

    return (
        <CardLayout
            media={cells('media').map(({ column, content }) => (
                <div key={column.id} className="shrink-0">
                    {content}
                </div>
            ))}
            title={cells('title').map(({ column, content }) => (
                <Text
                    key={column.id}
                    variant="section-title"
                    className="wrap-break-word"
                >
                    {content}
                </Text>
            ))}
            details={cells('detail').map(({ column, content }) => (
                <p key={column.id} className="flex items-baseline gap-2">
                    {!column.hideHeader && (
                        <Text
                            tag="span"
                            variant="small"
                            className="text-muted-foreground"
                        >
                            {column.header}
                        </Text>
                    )}
                    <span className="min-w-0 wrap-break-word">{content}</span>
                </p>
            ))}
            actions={cells('actions').map(({ column, content }) => (
                <Fragment key={column.id}>{content}</Fragment>
            ))}
        />
    );
}

function DefaultSkeletonCard<T, TId extends string>({
    columns,
}: {
    columns: readonly TableColumn<T, TId>[];
}) {
    const shapes = (role: TableMobileRole) =>
        withRole(columns, role).map((column) => (
            <Skeleton
                key={column.id}
                className={skeletons[column.skeleton ?? 'text']}
            />
        ));

    return (
        <CardLayout
            media={shapes('media').map((shape) => (
                <div key={shape.key} className="shrink-0">
                    {shape}
                </div>
            ))}
            title={shapes('title')}
            details={shapes('detail')}
            actions={shapes('actions')}
        />
    );
}
