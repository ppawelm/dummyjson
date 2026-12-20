import * as z from 'zod';
import { parsePrice } from '../../model/price';
import type { ProductValues } from '../../model/product';

// The first thing that's wrong with a price, so a field never shows two messages.
function priceError(text: string): string | undefined {
    if (text === '') {
        return 'Enter a price.';
    }
    // `parsePrice` takes no minus sign, but "-3" is a number, so it gets the message about its size.
    const isNegative = text.startsWith('-');
    const price = parsePrice(isNegative ? text.slice(1) : text);
    if (price === undefined) {
        return 'Enter the price as a number, such as 5 or 9.99.';
    }
    if (isNegative || price === 0) {
        return 'The price must be more than 0.';
    }
    if (/\.\d{3}/.test(text)) {
        return 'Use at most 2 decimals, such as 9.99.';
    }
}

// `URL` alone also accepts "https:example.com", and turns a space into "%20".
const isFullAddress = (text: string) =>
    /^https?:\/\/\S+$/.test(text) && URL.canParse(text);

/** Checks the text in the fields, and turns it into the values of a product. */
export const productFormSchema = z.object({
    title: z.string().trim().min(1, 'Enter a title.'),
    price: z
        .string()
        .trim()
        .superRefine((text, context) => {
            const message = priceError(text);
            if (message) {
                context.addIssue({ code: 'custom', message });
            }
        })
        .transform(Number),
    category: z.string().min(1, 'Choose a category.'),
    description: z.string().trim(),
    // A list in React Hook Form needs objects, so each address is in one.
    images: z.array(
        z
            .object({
                url: z
                    .string()
                    .trim()
                    .min(1, {
                        error: 'Enter an image address.',
                        abort: true,
                    })
                    .refine(
                        isFullAddress,
                        'Enter a full address that starts with https:// or http://.',
                    ),
            })
            .transform(({ url }) => url),
    ),
});

/** What the fields start with. There is always an image row, so the message about a missing image has its place. */
export function toFormValues(
    values?: ProductValues,
): z.input<typeof productFormSchema> {
    const images = values?.images.length ? values.images : [''];

    return {
        title: values?.title ?? '',
        price: values ? String(values.price) : '',
        category: values?.category ?? '',
        description: values?.description ?? '',
        images: images.map((url) => ({ url })),
    };
}
