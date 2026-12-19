type DetailsRowProps = {
    label: string;
    /** The row is left out if this is missing or empty. */
    value?: string | number | null;
};

/** One fact about a product. Put it in a `<dl>`. */
export function DetailsRow({ label, value }: DetailsRowProps) {
    if (value === undefined || value === null || value === '') {
        return null;
    }

    return (
        <div className="flex gap-4 border-b py-2">
            <dt className="w-30 shrink-0 text-muted-foreground">{label}</dt>
            <dd className="min-w-0 wrap-break-word">{value}</dd>
        </div>
    );
}
