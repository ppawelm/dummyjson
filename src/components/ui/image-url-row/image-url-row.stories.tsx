import { useState } from 'react';
import { ImageUrlRow } from '@/components/ui/image-url-row/image-url-row';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: ImageUrlRow,
    args: {
        position: 1,
        url: 'https://cdn.dummyjson.com/product-images/groceries/apple/1.webp',
        onUrlChange: () => {},
        onRemove: () => {},
    },
    render: function Render(args) {
        const [url, setUrl] = useState(args.url);

        return <ImageUrlRow {...args} url={url} onUrlChange={setUrl} />;
    },
});

export const Filled = meta.story({});

export const Empty = meta.story({ args: { url: '' } });

export const Invalid = meta.story({
    args: {
        url: 'apple.webp',
        error: 'Enter a full address that starts with https:// or http://.',
    },
});
