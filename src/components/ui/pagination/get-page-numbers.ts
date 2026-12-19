/**
 * The page numbers to show: the first, the last, and the ones around the current page. `null` is a gap.
 * For example, page 10 of 20 gives 1, null, 9, 10, 11, null, 20.
 */
export function getPageNumbers(page: number, pageCount: number) {
    const numbers: (number | null)[] = [];

    for (let number = 1; number <= pageCount; number++) {
        const isEdge = number === 1 || number === pageCount;
        const isNear = Math.abs(number - page) <= 1;
        // A gap that hides a single page takes as much space as the page itself, so show the page.
        const isSingleGap =
            (number === 2 && page === 4) ||
            (number === pageCount - 1 && page === pageCount - 3);

        if (isEdge || isNear || isSingleGap) {
            numbers.push(number);
        } else if (numbers.at(-1) !== null) {
            numbers.push(null);
        }
    }

    return numbers;
}
