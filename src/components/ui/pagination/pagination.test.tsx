import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Pagination } from '@/components/ui/pagination/pagination';
import { render, screen } from '@/testing/render';

test('page buttons are named "Page N", mark the current page, and change the page', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
        <Pagination
            page={2}
            pageCount={3}
            onPageChange={onPageChange}
            pageSize={10}
            onPageSizeChange={() => {}}
        />,
    );

    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute(
        'aria-current',
        'page',
    );
    expect(screen.getByRole('button', { name: 'Page 1' })).not.toHaveAttribute(
        'aria-current',
    );
    await user.click(screen.getByRole('button', { name: 'Page 3' }));

    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(3);
});
