import preview from '../../../../../.storybook/preview';
import { DetailsRow } from './details-row';

const meta = preview.meta({
    component: DetailsRow,
    args: { label: 'Stock', value: '8 left' },
    decorators: [
        (Story) => (
            <dl>
                <Story />
            </dl>
        ),
    ],
});

export const Default = meta.story({});

/** The second row has no value, so it isn't shown. */
export const Several = meta.story({
    render: () => (
        <>
            <DetailsRow label="Rating" value="4.19 / 5" />
            <DetailsRow label="Warranty" value={undefined} />
            <DetailsRow label="Shipping" value="Ships in 2 weeks" />
        </>
    ),
});
