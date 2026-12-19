import { TableHeaderCell } from '@/components/ui/table/table-header-cell';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: TableHeaderCell,
    args: { children: 'Price' },
    decorators: [
        (Story) => (
            <table>
                <thead>
                    <tr>
                        <Story />
                    </tr>
                </thead>
            </table>
        ),
    ],
});

export const NotSortable = meta.story({ args: { children: 'Category' } });

export const Unsorted = meta.story({ args: { sort: 'none' } });

export const Ascending = meta.story({ args: { sort: 'ascending' } });

export const Descending = meta.story({ args: { sort: 'descending' } });
