import type { ComponentPropsWithRef } from 'react';
import { cn } from '@/components/ui/cn/cn';

/**
 * A cell in a table body. 8 px padding, and 16 px on the outer side of the row's first and last cell, taken from the
 * cell's position, so the table's edge has the same space as a card.
 */
function TableCell({ className, ...props }: ComponentPropsWithRef<'td'>) {
    return (
        <td className={cn('p-2 first:pl-4 last:pr-4', className)} {...props} />
    );
}

export { TableCell };
