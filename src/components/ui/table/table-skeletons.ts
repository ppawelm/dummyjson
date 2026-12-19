// The shape of a column's cell while loading, as `Skeleton` classes. Class names are written in full, so Tailwind
// finds them. Shared by the table rows and the phone cards.
export const skeletons = {
    text: 'w-4/5',
    'short-text': 'w-15',
    badge: 'w-20',
    thumbnail: 'size-10',
    buttons: 'h-8 w-30',
};

export type TableSkeletonShape = keyof typeof skeletons;
