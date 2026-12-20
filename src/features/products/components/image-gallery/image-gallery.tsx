import { useState } from 'react';
import { Thumbnail } from '@/components/ui/thumbnail/thumbnail';

type ImageGalleryProps = {
    images: string[];
    /** Describes the images, such as "Apple, image 2 of 3". */
    productTitle: string;
};

/**
 * A large image, with small ones under it to switch between. The small ones are hidden if there's only one. It's as
 * wide as its parent, up to 480 px.
 */
export function ImageGallery({ images, productTitle }: ImageGalleryProps) {
    const [selected, setSelected] = useState(0);
    // An edit can remove images, so the selected one may be gone.
    const current = selected < images.length ? selected : 0;

    return (
        <div className="flex w-full max-w-120 flex-col gap-2">
            <Thumbnail
                src={images[current]}
                size="large"
                alt={
                    images.length > 1
                        ? `${productTitle}, image ${current + 1} of ${images.length}`
                        : productTitle
                }
            />
            {images.length > 1 && (
                <ul className="flex flex-wrap gap-2">
                    {images.map((image, index) => (
                        <li key={`${index}-${image}`}>
                            <button
                                type="button"
                                aria-label={`Show image ${index + 1}`}
                                aria-pressed={index === current}
                                onClick={() => setSelected(index)}
                                className="flex rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                            >
                                <Thumbnail
                                    src={image}
                                    alt=""
                                    size="medium"
                                    selected={index === current}
                                />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
