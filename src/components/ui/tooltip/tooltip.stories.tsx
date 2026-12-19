import { Button } from '@/components/ui/button/button';
import { CloseIcon } from '@/components/ui/icons/icons';
import { Tooltip } from '@/components/ui/tooltip/tooltip';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: Tooltip,
    args: {
        label: 'Remove image 1',
        defaultOpen: true,
        children: (
            <Button variant="outline" size="square" aria-label="Remove image 1">
                <CloseIcon aria-hidden />
            </Button>
        ),
    },
});

/** Above the button, with 8 px between the arrow's tip and the button. */
export const Open = meta.story({
    decorators: [
        (Story) => (
            <div className="pt-12">
                <Story />
            </div>
        ),
    ],
});

/** With no room above, it flips below the button, and the arrow points up. */
export const NearTopEdge = meta.story({
    parameters: { layout: 'fullscreen' },
});
