import { within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { render, screen } from '@/testing/render';
import { setViewport } from '@/testing/viewport';
import { Table, type TableColumn, type TableSort } from './table';

type Person = { id: number; name: string; role: string; age: number };

const people: Person[] = [
    { id: 1, name: 'Ada', role: 'Engineer', age: 36 },
    { id: 2, name: 'Linus', role: 'Maintainer', age: 54 },
];

type PersonColumnId = 'avatar' | 'name' | 'role' | 'age';

const columns: TableColumn<Person, PersonColumnId>[] = [
    {
        id: 'avatar',
        header: 'Avatar',
        hideHeader: true,
        width: 'thumbnail',
        skeleton: 'thumbnail',
        cell: () => null,
    },
    { id: 'name', header: 'Name', sortable: true, cell: (p) => p.name },
    { id: 'role', header: 'Role', skeleton: 'badge', cell: (p) => p.role },
    {
        id: 'age',
        header: 'Age',
        sortable: true,
        skeleton: 'short-text',
        cell: (p) => p.age,
    },
];

type Props = Partial<Parameters<typeof Table<Person, PersonColumnId>>[0]>;

function renderTable(props: Props = {}) {
    return render(
        <Table
            caption="People"
            columns={columns}
            rows={people}
            getRowKey={(p) => p.id}
            {...props}
        />,
    );
}

const heading = (name: string) => screen.getByRole('columnheader', { name });

test('renders a heading per column and a cell per column per row, in order', () => {
    renderTable();

    expect(
        screen.getAllByRole('columnheader').map((th) => th.textContent),
    ).toEqual(['Avatar', 'Name', 'Role', 'Age']);
    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(
        within(rows[1])
            .getAllByRole('cell')
            .map((td) => td.textContent),
    ).toEqual(['', 'Ada', 'Engineer', '36']);
});

test('is named by its caption', () => {
    renderTable();

    expect(screen.getByRole('table', { name: 'People' })).toBeInTheDocument();
});

test('a hidden heading is announced but not shown', () => {
    renderTable();

    expect(within(heading('Avatar')).getByText('Avatar')).toHaveClass(
        'sr-only',
    );
    expect(within(heading('Name')).getByText('Name')).not.toHaveClass(
        'sr-only',
    );
});

test("a column that isn't sortable has no button", () => {
    renderTable();

    expect(within(heading('Role')).queryByRole('button')).toBeNull();
    expect(within(heading('Avatar')).queryByRole('button')).toBeNull();
});

test('with no sort, sortable headings are unsorted, and clicking one asks for ascending', async () => {
    const onSortChange = vi.fn();
    renderTable({ onSortChange });

    expect(heading('Name')).toHaveAttribute('aria-sort', 'none');
    expect(heading('Age')).toHaveAttribute('aria-sort', 'none');
    expect(heading('Role')).not.toHaveAttribute('aria-sort');

    await userEvent.click(screen.getByRole('button', { name: 'Name' }));

    expect(onSortChange).toHaveBeenCalledWith({
        column: 'name',
        direction: 'ascending',
    });
});

test('clicking the sorted heading flips it', async () => {
    const onSortChange = vi.fn();
    const { rerender } = renderTable({
        sort: { column: 'name', direction: 'ascending' },
        onSortChange,
    });

    expect(heading('Name')).toHaveAttribute('aria-sort', 'ascending');
    expect(heading('Age')).toHaveAttribute('aria-sort', 'none');
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(onSortChange).toHaveBeenLastCalledWith({
        column: 'name',
        direction: 'descending',
    });

    rerender(
        <Table
            caption="People"
            columns={columns}
            rows={people}
            getRowKey={(p) => p.id}
            sort={{ column: 'name', direction: 'descending' }}
            onSortChange={onSortChange}
        />,
    );
    expect(heading('Name')).toHaveAttribute('aria-sort', 'descending');
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(onSortChange).toHaveBeenLastCalledWith({
        column: 'name',
        direction: 'ascending',
    });
});

test('clicking another heading asks for that column ascending', async () => {
    const onSortChange = vi.fn();
    renderTable({
        sort: { column: 'name', direction: 'descending' },
        onSortChange,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Age' }));

    expect(onSortChange).toHaveBeenCalledWith({
        column: 'age',
        direction: 'ascending',
    });
});

test('a sort heading works with the keyboard', async () => {
    const onSortChange = vi.fn();
    renderTable({ onSortChange });

    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Name' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');

    expect(onSortChange).toHaveBeenCalledTimes(1);
});

test('loading hides the data rows and shows skeleton rows', () => {
    const { rerender } = renderTable({ loading: true });

    expect(screen.queryByText('Ada')).toBeNull();
    expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(1 + 5);
    expect(screen.getByRole('table', { name: 'People' })).toHaveAttribute(
        'aria-busy',
        'true',
    );

    rerender(
        <Table
            caption="People"
            columns={columns}
            rows={people}
            getRowKey={(p) => p.id}
            loading
            loadingRows={2}
        />,
    );
    expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(1 + 2);
});

test.each([
    ['thumbnail', 'w-16'],
    ['badge', 'w-49'],
    ['short-text', 'w-26.5'],
    ['buttons', 'w-38.5'],
    ['fit', 'w-px'],
] as const)(
    'the %s width reaches the heading, with rows and while loading',
    (width, className) => {
        const widthColumns = columns.map((column) =>
            column.id === 'role' ? { ...column, width } : column,
        );
        const { unmount } = renderTable({ columns: widthColumns });
        expect(heading('Role')).toHaveClass(className);
        unmount();

        renderTable({ columns: widthColumns, loading: true });
        expect(heading('Role')).toHaveClass(className);
    },
);

test('loading is announced', () => {
    const { rerender } = renderTable({ loading: true });

    expect(screen.getByRole('status')).toHaveTextContent(/loading people/i);

    rerender(
        <Table
            caption="People"
            columns={columns}
            rows={people}
            getRowKey={(p) => p.id}
        />,
    );
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

test('with announceLoading off, the page announces the loading, and the table is still busy', () => {
    renderTable({ loading: true, announceLoading: false });

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText('Loading people')).toBeNull();
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
});

test("empty shows when there are no rows and the table isn't loading", () => {
    const { rerender } = renderTable({
        rows: [],
        empty: <p>No people</p>,
    });

    const cell = screen.getByText('No people').closest('td');
    expect(cell).toHaveAttribute('colspan', '4');
    expect(screen.getAllByRole('columnheader')).toHaveLength(4);

    rerender(
        <Table
            caption="People"
            columns={columns}
            rows={[]}
            getRowKey={(p) => p.id}
            empty={<p>No people</p>}
            loading
        />,
    );
    expect(screen.queryByText('No people')).toBeNull();
});

test('no rows and no empty slot renders no body rows', () => {
    renderTable({ rows: [] });

    expect(screen.getAllByRole('row')).toHaveLength(1);
});

test('while updating, the rows are inert and the headings still work', async () => {
    const onSortChange = vi.fn();
    renderTable({ updating: true, onSortChange });

    const body = screen.getByText('Ada').closest('tbody');
    expect(body).toHaveAttribute('inert');
    expect(body).toHaveClass('opacity-50');
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(onSortChange).toHaveBeenCalledOnce();
    expect(screen.getByRole('table').querySelector('thead')).not.toHaveClass(
        'opacity-50',
    );
});

test('without updating, the table has no inert, aria-busy or fade', () => {
    renderTable();

    const body = screen.getByText('Ada').closest('tbody');
    expect(body).not.toHaveAttribute('inert');
    expect(body).not.toHaveClass('opacity-50');
    expect(screen.getByRole('table')).not.toHaveAttribute('aria-busy');
});

test('updating with no rows keeps the empty slot usable', async () => {
    const onClick = vi.fn();
    renderTable({
        rows: [],
        updating: true,
        empty: <button onClick={onClick}>Clear filters</button>,
    });

    const body = screen
        .getByRole('button', { name: 'Clear filters' })
        .closest('tbody');
    expect(body).not.toHaveAttribute('inert');
    expect(body).not.toHaveClass('opacity-50');
    expect(screen.getByRole('table')).not.toHaveAttribute('aria-busy');
    await userEvent.click(
        screen.getByRole('button', { name: 'Clear filters' }),
    );
    expect(onClick).toHaveBeenCalledOnce();
});

test('updating together with loading behaves like loading', () => {
    renderTable({ loading: true, updating: true });

    expect(screen.queryByText('Ada')).toBeNull();
    const body = screen.getByRole('table').querySelector('tbody');
    expect(body).not.toHaveAttribute('inert');
    expect(body).not.toHaveClass('opacity-50');
    expect(screen.getByRole('status')).toHaveTextContent(/loading people/i);
    expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(1 + 5);
});

// Phones: below `md`, the rows are cards.

type PhoneColumnId = PersonColumnId | 'actions';

const phoneColumns: TableColumn<Person, PhoneColumnId>[] = [
    ...columns.map((column): TableColumn<Person, PhoneColumnId> =>
        column.id === 'avatar'
            ? {
                  ...column,
                  mobile: 'media',
                  cell: () => <img alt="avatar" src="a.png" />,
              }
            : column.id === 'name'
              ? { ...column, mobile: 'title' }
              : column,
    ),
    {
        id: 'actions',
        header: 'Actions',
        hideHeader: true,
        mobile: 'actions',
        cell: (p) => (
            <>
                <button type="button">Edit {p.name}</button>
                <button type="button">Delete {p.name}</button>
            </>
        ),
    },
];

type PhoneProps = Partial<Parameters<typeof Table<Person, PhoneColumnId>>[0]>;

function renderPhone(props: PhoneProps = {}) {
    setViewport('phone');
    return render(
        <Table
            caption="People"
            columns={phoneColumns}
            rows={people}
            getRowKey={(p) => p.id}
            {...props}
        />,
    );
}

const withColumn = (
    id: PhoneColumnId,
    change: Partial<TableColumn<Person, PhoneColumnId>>,
) =>
    phoneColumns.map((column) =>
        column.id === id ? { ...column, ...change } : column,
    );

test('phone renders a list of cards, not a table', () => {
    renderPhone();

    const list = screen.getByRole('list', { name: 'People' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByRole('table')).toBeNull();
});

test('phone card shows the title, details with their headers, media and actions', () => {
    renderPhone();

    const card = within(screen.getAllByRole('listitem')[0]);
    for (const text of ['Ada', 'Role', 'Engineer', 'Age', '36']) {
        expect(card.getByText(text)).toBeInTheDocument();
    }
    expect(card.getByRole('img', { name: 'avatar' })).toBeInTheDocument();
    expect(card.getByRole('button', { name: 'Edit Ada' })).toBeInTheDocument();
    expect(
        card.getByRole('button', { name: 'Delete Ada' }),
    ).toBeInTheDocument();
});

test('phone card leaves out hidden columns', () => {
    renderPhone({ columns: withColumn('age', { mobile: 'hidden' }) });

    const card = within(screen.getAllByRole('listitem')[0]);
    expect(card.queryByText('Age')).toBeNull();
    expect(card.queryByText('36')).toBeNull();
});

test('phone card leaves out empty details', () => {
    // A detail with a visible header, whose cell renders nothing.
    renderPhone({
        columns: withColumn('avatar', {
            mobile: undefined,
            hideHeader: false,
            cell: () => null,
        }),
    });

    expect(screen.getAllByRole('listitem')[0]).not.toHaveTextContent('Avatar');
});

test('phone card shows only the value for a hidden-header detail', () => {
    renderPhone({ columns: withColumn('role', { hideHeader: true }) });

    const card = within(screen.getAllByRole('listitem')[0]);
    expect(card.getByText('Engineer')).toBeInTheDocument();
    expect(card.queryByText('Role')).toBeNull();
});

test('mobileItemRenderer replaces the default card', () => {
    const mobileItemRenderer = vi.fn((p: Person) => <span>card {p.name}</span>);
    renderPhone({ mobileItemRenderer });

    expect(mobileItemRenderer).toHaveBeenCalledTimes(2);
    expect(screen.getByText('card Ada')).toBeInTheDocument();
    expect(screen.queryByText('Role')).toBeNull();
});

test('phone loading hides the cards', () => {
    const { rerender } = renderPhone({ loading: true });

    expect(screen.getAllByRole('listitem', { hidden: true })).toHaveLength(5);
    expect(screen.queryByText('Ada')).toBeNull();
    expect(
        screen.getByRole('list', { name: 'People', hidden: true }),
    ).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Loading people');

    rerender(
        <Table
            caption="People"
            columns={phoneColumns}
            rows={people}
            getRowKey={(p) => p.id}
            loading
            loadingRows={3}
            mobileItemSkeleton={<span>sk</span>}
        />,
    );
    expect(screen.getAllByText('sk')).toHaveLength(3);
});

test('phone with announceLoading off does not announce the loading, and the list is still busy', () => {
    renderPhone({ loading: true, announceLoading: false });

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('list', { name: 'People' })).toHaveAttribute(
        'aria-busy',
        'true',
    );
});

test('phone, while updating, the list is inert and faded', () => {
    renderPhone({ updating: true });

    const list = screen.getByRole('list', { name: 'People' });
    expect(list).toHaveAttribute('inert');
    expect(list).toHaveAttribute('aria-busy', 'true');
    expect(list).toHaveClass('opacity-50');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

test('phone without updating has no inert, aria-busy or fade', () => {
    renderPhone();

    const list = screen.getByRole('list', { name: 'People' });
    expect(list).not.toHaveAttribute('inert');
    expect(list).not.toHaveAttribute('aria-busy');
    expect(list).not.toHaveClass('opacity-50');
});

test('phone updating with no rows keeps the empty slot usable', async () => {
    const onClick = vi.fn();
    renderPhone({
        rows: [],
        updating: true,
        empty: <button onClick={onClick}>Clear filters</button>,
    });

    const button = screen.getByRole('button', { name: 'Clear filters' });
    expect(button.closest('[inert]')).toBeNull();
    expect(button.closest('.opacity-50')).toBeNull();
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
});

test('phone updating together with loading behaves like loading', () => {
    renderPhone({ loading: true, updating: true });

    const list = screen.getByRole('list', { name: 'People', hidden: true });
    expect(list).not.toHaveAttribute('inert');
    expect(list).not.toHaveClass('opacity-50');
    expect(list).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Loading people');
});

test('phone empty shows the empty slot with no list', () => {
    renderPhone({ rows: [], empty: <p>Nobody</p> });

    expect(screen.getByText('Nobody')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
});

test('switches layout when the viewport changes', () => {
    renderPhone();
    expect(screen.getByRole('list', { name: 'People' })).toBeInTheDocument();

    setViewport('desktop');
    expect(screen.getByRole('table', { name: 'People' })).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();

    setViewport('phone');
    expect(screen.getByRole('list', { name: 'People' })).toBeInTheDocument();
});

// Type checks: `tsc -b` fails if the typing loosens.
export const typeChecks = () => {
    const sort: TableSort<PersonColumnId> = {
        column: 'name',
        direction: 'ascending',
    };
    return [
        <Table
            key="1"
            caption="People"
            columns={columns}
            rows={people}
            getRowKey={(p) => p.id}
            sort={sort}
        />,
        <Table
            key="2"
            caption="People"
            columns={columns}
            rows={people}
            getRowKey={(p) => p.id}
            // @ts-expect-error: not a column id
            sort={{ column: 'nope', direction: 'ascending' }}
        />,
        <Table
            key="3"
            caption="People"
            rows={people}
            getRowKey={(p) => p.id}
            columns={[
                {
                    id: 'name',
                    header: 'Name',
                    // @ts-expect-error: widths are names, not classes
                    width: 'w-16',
                    cell: (p) => p.name,
                },
            ]}
        />,
    ];
};
