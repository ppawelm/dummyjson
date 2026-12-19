import { cva, type VariantProps } from 'class-variance-authority';
import { useState } from 'react';
import { cn } from '@/components/ui/cn/cn';
import { ImageIcon } from '@/components/ui/icons/icons';

const thumbnailVariants = cva(
    'inline-flex shrink-0 align-middle items-center justify-center overflow-hidden border bg-muted text-muted-foreground',
    {
        variants: {
            size: {
                small: 'size-10 rounded-md',
                medium: 'size-18 rounded-md',
                large: 'size-60 rounded-lg',
            },
            selected: { true: 'border-2 border-ring' },
        },
    },
);

type ThumbnailProps = {
    /** The image address. Without one, or if it fails to load, an icon is shown. */
    src?: string;
    /** Describes the image. Use an empty string when the product's name is right next to it. */
    alt: string;
    /** `small` is for table rows, `medium` for cards and the gallery, `large` for the main image. */
    size?: NonNullable<VariantProps<typeof thumbnailVariants>['size']>;
    /** Marks the open image in a gallery. It's only visual, so the button around it needs `aria-pressed`. */
    selected?: boolean;
    className?: string;
};

/** A square product image. */
function Thumbnail({
    src,
    alt,
    size = 'small',
    selected = false,
    className,
}: ThumbnailProps) {
    // Keeps the address, not just true or false, so a new `src` gets its own try.
    const [failedSrc, setFailedSrc] = useState<string>();
    const showImage = src && src !== failedSrc;

    return (
        <span className={cn(thumbnailVariants({ size, selected }), className)}>
            {showImage ? (
                <img
                    src={src}
                    alt={alt}
                    loading="lazy"
                    className="size-full object-contain"
                    onError={() => setFailedSrc(src)}
                />
            ) : (
                <ImageIcon
                    className="size-4"
                    {...(alt
                        ? { role: 'img', 'aria-label': alt }
                        : { 'aria-hidden': true })}
                />
            )}
        </span>
    );
}

export { Thumbnail };
