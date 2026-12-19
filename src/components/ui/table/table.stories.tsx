import { useState } from 'react';
import { Button } from '@/components/ui/button/button';
import { Card } from '@/components/ui/card/card';
import { EmptyState } from '@/components/ui/empty-state/empty-state';
import { NoResultsIcon } from '@/components/ui/icons/icons';
import { Skeleton } from '@/components/ui/skeleton/skeleton';
import { Table, type TableColumn } from '@/components/ui/table/table';
import { Text } from '@/components/ui/text/text';
import preview from '../../../../.storybook/preview';

type Person = { id: number; name: string; role: string; age: number };

type PersonColumnId = 'name' | 'role' | 'age';

const people: Person[] = [
    { id: 1, name: 'Ada Lovelace', role: 'Engineer', age: 36 },
    { id: 2, name: 'Linus Torvalds', role: 'Maintainer', age: 54 },
    { id: 3, name: 'Grace Hopper', role: 'Admiral', age: 85 },
];

const columns: TableColumn<Person, PersonColumnId>[] = [
    {
        id: 'name',
        header: 'Name',
        sortable: true,
        mobile: 'title',
        cell: (p) => p.name,
    },
    { id: 'role', header: 'Role', skeleton: 'badge', cell: (p) => p.role },
    {
        id: 'age',
        header: 'Age',
        sortable: true,
        skeleton: 'short-text',
        cell: (p) => p.age,
    },
];

const meta = preview.meta({
    component: Table<Person, PersonColumnId>,
    args: {
        caption: 'People',
        columns,
        rows: people,
        getRowKey: (p) => p.id,
    },
    // Only the headings change here. Sorting the rows is the page's job.
    render: function Render(args) {
        const [sort, setSort] = useState(args.sort);

        return <Table {...args} sort={sort} onSortChange={setSort} />;
    },
});

// No story fixes the viewport, so the device picker stays free. Stories open at phone width (320 px), the project's
// default, where each row is a card. Pick a viewport of 768 px or wider to see the table.
export const Default = meta.story({});

export const Sorted = meta.story({
    args: { sort: { column: 'name', direction: 'ascending' } },
});

export const Loading = meta.story({
    args: { loading: true },
});

/** The rows are from before and new ones are loading. The rows fade and can't be used. The headings still work. */
export const Updating = meta.story({
    args: { updating: true, sort: { column: 'name', direction: 'ascending' } },
});

export const Empty = meta.story({
    args: {
        rows: [],
        empty: (
            <EmptyState
                icon={NoResultsIcon}
                title="No people match"
                description="Try another name, or clear the filters."
                action={<Button variant="outline">Clear filters</Button>}
            />
        ),
    },
});

/** With no rows, `updating` changes nothing: the empty content stays usable. */
export const UpdatingEmpty = meta.story({
    args: { ...Empty.input.args, updating: true },
});

/** On phones, a feature can pass its own card and loading card instead of the default ones. */
export const CustomMobileItem = meta.story({
    args: {
        mobileItemRenderer: (p) => (
            <Card className="flex items-baseline justify-between gap-2">
                <Text variant="section-title">{p.name}</Text>
                <Text variant="small" className="text-muted-foreground">
                    {p.age}
                </Text>
            </Card>
        ),
        mobileItemSkeleton: (
            <Card>
                <Skeleton className="w-4/5" />
            </Card>
        ),
    },
});
