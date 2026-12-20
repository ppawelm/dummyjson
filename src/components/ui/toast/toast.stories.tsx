import { expect, within } from 'storybook/test';
import { Button } from '@/components/ui/button/button';
import { toast, Toaster } from '@/components/ui/toast/toast';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({ component: Toaster });

/** Press a button to see each toast. */
export const SuccessAndError = meta.story({
    args: {
        children: (
            <div className="flex flex-wrap gap-2">
                <Button
                    onClick={() =>
                        toast.success({
                            title: 'Product updated',
                            description:
                                'Saved for this session only. DummyJSON does not keep the change.',
                        })
                    }
                >
                    Show success
                </Button>
                <Button
                    variant="outline"
                    onClick={() =>
                        toast.error({
                            title: 'Product not updated',
                            description:
                                'The change was undone. Please try again.',
                        })
                    }
                >
                    Show error
                </Button>
            </div>
        ),
    },
});

/** An error toast with a button stays open until it is closed or the button is pressed. */
export const ErrorWithAction = meta.story({
    args: {
        children: (
            <Button
                variant="outline"
                onClick={() =>
                    toast.error({
                        title: 'Product not updated',
                        description:
                            'The changes to Apple were undone. "Try again" opens the form with what you typed.',
                        action: { label: 'Try again', onClick: () => {} },
                    })
                }
            >
                Show error with a button
            </Button>
        ),
    },
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(
            canvas.getByRole('button', { name: 'Show error with a button' }),
        );
        await expect(
            await within(document.body).findByRole('button', {
                name: 'Try again',
                hidden: true,
            }),
        ).toBeInTheDocument();
    },
});
