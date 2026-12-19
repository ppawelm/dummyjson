/** The line above the list, such as "Showing 11–20 of 194 products". Without a range when all products are shown. */
export function countLabel(
    page: number,
    pageSize: number,
    rowCount: number,
    total: number,
): string {
    if (total === 0) {
        return 'No products';
    }
    const before = (page - 1) * pageSize;
    const shown =
        rowCount === total
            ? String(rowCount)
            : `${before + 1}–${before + rowCount}`;
    return `Showing ${shown} of ${total} ${total === 1 ? 'product' : 'products'}`;
}
