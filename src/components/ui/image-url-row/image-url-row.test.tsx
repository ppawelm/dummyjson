import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { ImageUrlRow } from '@/components/ui/image-url-row/image-url-row';
import { render, screen } from '@/testing/render';

test('the remove button is named "Remove image N", shows that name on hover, and calls onRemove', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(
        <ImageUrlRow
            position={2}
            url=""
            onUrlChange={() => {}}
            onRemove={onRemove}
        />,
    );
    const remove = screen.getByRole('button', { name: 'Remove image 2' });

    await user.hover(remove);
    expect(await screen.findByText('Remove image 2')).toBeVisible();
    await user.click(remove);

    expect(onRemove).toHaveBeenCalledOnce();
});
