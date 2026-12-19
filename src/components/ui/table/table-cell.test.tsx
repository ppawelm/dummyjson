import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, test } from 'vitest';
import { TableCell } from './table-cell';

function renderInRow(cell: ReactNode) {
    render(
        <table>
            <tbody>
                <tr>{cell}</tr>
            </tbody>
        </table>,
    );
}

test('is a table cell with padding', () => {
    renderInRow(<TableCell>Apple</TableCell>);

    expect(screen.getByRole('cell', { name: 'Apple' })).toHaveClass(
        'p-2',
        'first:pl-4',
        'last:pr-4',
    );
});

test("the caller's className wins", () => {
    renderInRow(<TableCell className="w-16 p-0">Apple</TableCell>);

    const cell = screen.getByRole('cell', { name: 'Apple' });

    expect(cell).toHaveClass('w-16', 'p-0');
    expect(cell).not.toHaveClass('p-2');
});
