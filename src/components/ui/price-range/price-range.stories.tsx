import { useState } from 'react';
import { PriceRange } from '@/components/ui/price-range/price-range';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: PriceRange,
    args: { label: 'Price ($)', min: '', max: '5', onChange: () => {} },
    render: function Render(args) {
        const [range, setRange] = useState({ min: args.min, max: args.max });

        return <PriceRange {...args} {...range} onChange={setRange} />;
    },
});

export const Default = meta.story({});

export const Invalid = meta.story({
    args: { min: '10', error: 'The minimum is higher than the maximum' },
});
