import { TableCell } from '@/components/ui/table/table-cell';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: TableCell,
    args: { children: 'Apple' },
    decorators: [
        (Story) => (
            <table className="rounded-xl border">
                <tbody>
                    <tr>
                        <Story />
                        <TableCell>groceries</TableCell>
                        <TableCell>$1.99</TableCell>
                    </tr>
                </tbody>
            </table>
        ),
    ],
});

/** The first cell gets 16 px on its left, the last 16 px on its right, and the rest 8 px. */
export const Row = meta.story({});
