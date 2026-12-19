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
};

/** One image in a form: a preview, its address and a remove button. */
function ImageUrlRow({
    position,
    url,
    onUrlChange,
    onRemove,
    error,
}: ImageUrlRowProps) {
    return (
        <div className="flex items-start gap-2">
            <span className="flex h-11 items-center md:h-10">
                <Thumbnail src={url} alt="" />
            </span>
            <Field
                label={`Image ${position} address`}
                labelVisibility="never"
                error={error}
                className="flex-1"
            >
                <Input
                    type="url"
                    placeholder="https://"
                    value={url}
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
