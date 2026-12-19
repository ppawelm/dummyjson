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
