import { zodResolver } from '@hookform/resolvers/zod';
import {
    useEffect,
    useEffectEvent,
    useId,
    useRef,
    useState,
    type FormEvent,
    type KeyboardEvent,
} from 'react';
import {
    useController,
    useFieldArray,
    useForm,
    type Control,
} from 'react-hook-form';
import type * as z from 'zod';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import { Button } from '@/components/ui/button/button';
import { Field } from '@/components/ui/field/field';
import { PlusIcon } from '@/components/ui/icons/icons';
import { ImageUrlRow } from '@/components/ui/image-url-row/image-url-row';
import { Input } from '@/components/ui/input/input';
import { Select } from '@/components/ui/select/select';
import { Text } from '@/components/ui/text/text';
import { Textarea } from '@/components/ui/textarea/textarea';
import type { ProductValues } from '../../model/product';
import { productFormSchema, toFormValues } from './product-form-schema';

type Category = { slug: string; name: string };

type ProductFormProps = {
    /** What the fields start with. Later changes are ignored. Left out: an empty form. */
    initialValues?: ProductValues;
    categories: Category[];
    categoriesPending?: boolean;
    /** Shows a hint under the category, with a "Try again" button. The other fields still work. */
    categoriesFailed?: boolean;
    onRetryCategories?: () => void;
    /** Such as "Create product". */
    submitLabel: string;
    /** Such as "Creating…". */
    savingLabel: string;
    /** The product is still being saved from before, so it can't be saved now. */
    saving?: boolean;
    /**
     * Called at most once, with checked values. `saving` going back to false doesn't change that: to save again, give
     * the form a new `key`.
     */
    onSubmit: (values: ProductValues) => void;
    /** The initial values were typed before and not saved, so they already count as a change. */
    unsaved?: boolean;
    /** Called once, the first time a change leaves every field valid. With `unsaved`, that can be at once. */
    onReadyToSave?: () => void;
    cancelHref: string;
};

/** The fields of a product, to create or change one. It's as wide as its parent. */
export function ProductForm({
    initialValues,
    categories,
    categoriesPending = false,
    categoriesFailed = false,
    onRetryCategories,
    submitLabel,
    savingLabel,
    saving = false,
    onSubmit,
    unsaved = false,
    onReadyToSave,
    cancelHref,
}: ProductFormProps) {
    const {
        control,
        register,
        handleSubmit,
        setFocus,
        setValue,
        getValues,
        subscribe,
        formState: { errors, defaultValues, isSubmitted },
    } = useForm({
        resolver: zodResolver(productFormSchema),
        defaultValues: toFormValues(initialValues),
    });
    // Set synchronously, because the state updates too late for a second submit in the same tick.
    const submitted = useRef(false);
    const [hasSubmitted, setHasSubmitted] = useState(false);
    const isSaving = saving || hasSubmitted;
    const imagesLabelId = useId();
    const imagesHintId = useId();

    // After a failed check, the library focuses the first wrong field in the order of these calls.
    const titleField = register('title');
    const priceField = register('price');
    // Not `register`, because a select that React doesn't control can lose its value when its options change.
    const { field: categoryField } = useController({
        control,
        name: 'category',
    });
    const categorySelect = useRef<HTMLSelectElement>(null);
    const images = useFieldArray({ control, name: 'images' });

    const isReported = useRef(false);
    // True when there is nothing left to wait for.
    const reportIfReady = useEffectEvent((values: unknown) => {
        if (
            !isReported.current &&
            productFormSchema.safeParse(values).success
        ) {
            isReported.current = true;
            onReadyToSave?.();
        }
        return isReported.current;
    });
    // Checks the values itself. The library's `isValid` would go on checking after every change, also when nothing
    // needs the answer any more.
    useEffect(() => {
        if (unsaved && reportIfReady(getValues())) {
            return;
        }
        const stop = subscribe({
            formState: { values: true },
            callback: ({ values }) => {
                if (reportIfReady(values)) {
                    stop();
                }
            },
        });
        return stop;
    }, [unsaved, getValues, subscribe]);

    // Checked again after validation, because validation is asynchronous and a second submit can get through the
    // first check.
    function save(values: z.output<typeof productFormSchema>) {
        if (submitted.current) {
            return;
        }
        submitted.current = true;
        setHasSubmitted(true);
        onSubmit(values);
    }

    // `handleSubmit` is called inside this handler and not in the JSX, because the lint rule `react-hooks/refs`
    // rejects `onSubmit={handleSubmit(save)}` when `save` reads a ref.
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving || submitted.current) {
            return;
        }
        void handleSubmit(save)(event);
    }

    // Enter held on "Remove image" goes on in the address field that gets focus, and would save the form there.
    function ignoreHeldEnter(event: KeyboardEvent<HTMLFormElement>) {
        if (
            event.key === 'Enter' &&
            event.repeat &&
            event.target instanceof HTMLInputElement
        ) {
            event.preventDefault();
        }
    }

    function retryCategories() {
        // The button disappears as soon as the retry starts, so focus moves first. The library's `setFocus` would move
        // it only after the retry.
        categorySelect.current?.focus();
        onRetryCategories?.();
    }

    function removeImage(index: number) {
        if (images.fields.length === 1) {
            setValue('images.0.url', '', { shouldValidate: isSubmitted });
            setFocus('images.0.url');
            return;
        }
        // Before the removal, while the numbers still fit: the row that moves up, or else the one before.
        const isLast = index === images.fields.length - 1;
        setFocus(`images.${isLast ? index - 1 : index + 1}.url`);
        images.remove(index);
    }

    return (
        <form
            noValidate
            onSubmit={submit}
            onKeyDown={ignoreHeldEnter}
            className="flex flex-col gap-6"
        >
            {/* ProductFormSkeleton has the same layout. */}
            <div className="grid gap-4 md:grid-cols-2 md:gap-x-6">
                <Field label="Title" required error={errors.title?.message}>
                    <Input {...titleField} autoComplete="off" />
                </Field>
                <div className="grid min-w-0 gap-4 md:grid-cols-[2fr_3fr]">
                    <Field
                        label="Price ($)"
                        required
                        error={errors.price?.message}
                    >
                        <Input
                            {...priceField}
                            prefix="$"
                            placeholder="0.00"
                            inputMode="decimal"
                            autoComplete="off"
                        />
                    </Field>
                    <div className="flex min-w-0 flex-col gap-1">
                        <Field
                            label="Category"
                            required
                            hint={
                                categoriesFailed
                                    ? 'Could not load the categories.'
                                    : undefined
                            }
                            error={errors.category?.message}
                        >
                            <Select
                                {...categoryField}
                                ref={(select) => {
                                    categoryField.ref(select);
                                    categorySelect.current = select;
                                }}
                                placeholder={
                                    categoriesPending
                                        ? 'Loading categories…'
                                        : 'Choose a category'
                                }
                            >
                                {withCodes(categories, [
                                    defaultValues?.category,
                                    categoryField.value,
                                ]).map(({ slug, name }) => (
                                    <option key={slug} value={slug}>
                                        {name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        {categoriesFailed && (
                            <Button
                                variant="link"
                                className="self-start"
                                onClick={retryCategories}
                            >
                                Try again
                            </Button>
                        )}
                    </div>
                </div>
                <Field label="Description">
                    {/* As tall as the images next to it. */}
                    <Textarea
                        {...register('description')}
                        className="md:min-h-40 md:grow"
                    />
                </Field>
                <div
                    role="group"
                    aria-labelledby={imagesLabelId}
                    aria-describedby={imagesHintId}
                    className="flex min-w-0 flex-col gap-1"
                >
                    <Text tag="div" variant="label">
                        <span id={imagesLabelId}>Images</span>
                        <span aria-hidden className="text-destructive">
                            {' *'}
                        </span>
                    </Text>
                    <div className="flex flex-col gap-2">
                        {images.fields.map(({ id }, index) => (
                            <ImageField
                                key={id}
                                control={control}
                                index={index}
                                onRemove={() => removeImage(index)}
                            />
                        ))}
                    </div>
                    <Text
                        id={imagesHintId}
                        variant="small"
                        className="text-muted-foreground"
                    >
                        The first image is the thumbnail in the list.
                    </Text>
                    {/* The library focuses the new field. */}
                    <Button
                        variant="link"
                        className="self-start"
                        onClick={() => images.append({ url: '' })}
                    >
                        <PlusIcon aria-hidden />
                        Add image
                    </Button>
                </div>
            </div>
            {/* The main button is last, as in a dialog: on phones the stack is reversed, so it shows on top. */}
            <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end md:border-t md:pt-6">
                <ButtonLink variant="outline" href={cancelHref}>
                    Cancel
                </ButtonLink>
                <Button type="submit" pending={isSaving}>
                    {isSaving ? savingLabel : submitLabel}
                </Button>
            </div>
        </form>
    );
}

/**
 * The categories, with the ones in `slugs` that aren't listed in front, under their code. A select can't hold a value
 * without an option, and the names can arrive late, fail to load, or not contain the product's category.
 */
function withCodes(
    categories: Category[],
    slugs: (string | undefined)[],
): Category[] {
    const unlisted = [...new Set(slugs)].filter(
        (slug): slug is string =>
            !!slug && !categories.some((category) => category.slug === slug),
    );
    return [...unlisted.map((slug) => ({ slug, name: slug })), ...categories];
}

type ImageFieldProps = {
    control: Control<
        z.input<typeof productFormSchema>,
        unknown,
        z.output<typeof productFormSchema>
    >;
    index: number;
    onRemove: () => void;
};

/** Connects one image row to the form. */
function ImageField({ control, index, onRemove }: ImageFieldProps) {
    const {
        field: { ref, value, onChange, onBlur },
        fieldState: { error },
    } = useController({
        control,
        name: `images.${index}.url`,
    });

    return (
        <ImageUrlRow
            ref={ref}
            position={index + 1}
            url={value}
            onUrlChange={onChange}
            onBlur={onBlur}
            onRemove={onRemove}
            error={error?.message}
        />
    );
}
