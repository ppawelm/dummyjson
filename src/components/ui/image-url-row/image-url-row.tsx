import { useEffect, useState, type Ref } from 'react';
import { Field } from '@/components/ui/field/field';
import { IconButton } from '@/components/ui/icon-button/icon-button';
import { CloseIcon } from '@/components/ui/icons/icons';
import { Input } from '@/components/ui/input/input';
import { Thumbnail } from '@/components/ui/thumbnail/thumbnail';

type ImageUrlRowProps = {
    /** Counts from 1. Used in the labels, such as "Remove image 1". */
    position: number;
    url: string;
    onUrlChange: (url: string) => void;
    onRemove: () => void;
    error?: string;
    /** For the address field, so a form can focus it and track when it is left. */
    ref?: Ref<HTMLInputElement>;
    onBlur?: () => void;
};

const fullAddress = /^https?:\/\/[^/\s]/;
const previewDelay = 300;

/** One image in a form: a preview, its address and a remove button. */
function ImageUrlRow({
    position,
    url,
    onUrlChange,
    onRemove,
    error,
    ref,
    onBlur,
}: ImageUrlRowProps) {
    const isFull = fullAddress.test(url);
    // The picture follows the field after a pause, so a key press doesn't load one.
    const [settled, setSettled] = useState(isFull ? url : '');

    // An address that is not full drops the picture, so an older one never comes back.
    if (!isFull && settled !== '') {
        setSettled('');
    }

    useEffect(() => {
        if (!isFull || url === settled) {
            return;
        }
        const timer = setTimeout(() => setSettled(url), previewDelay);
        return () => clearTimeout(timer);
    }, [isFull, url, settled]);

    return (
        <div className="flex items-start gap-2">
            <span className="flex h-11 items-center md:h-10">
                <Thumbnail src={isFull ? settled : ''} alt="" />
            </span>
            <Field
                label={`Image ${position} address`}
                labelVisibility="never"
                required
                error={error}
                className="flex-1"
            >
                <Input
                    type="url"
                    placeholder="https://"
                    ref={ref}
                    value={url}
                    onBlur={onBlur}
                    onChange={(event) => onUrlChange(event.target.value)}
                />
            </Field>
            <IconButton
                icon={CloseIcon}
                label={`Remove image ${position}`}
                onClick={onRemove}
            />
        </div>
    );
}

export { ImageUrlRow };
