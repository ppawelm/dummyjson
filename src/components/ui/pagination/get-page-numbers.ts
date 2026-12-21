/**
 * The page numbers to show: the first, the last, and the ones around the current page. `null` is a gap.
 * For example, page 10 of 20 gives 1, null, 9, 10, 11, null, 20.
 * It builds those few numbers directly, so a huge page count from the API costs no more than a small one.
 */
export function getPageNumbers(page: number, pageCount: number) {
    const candidates = [1, pageCount, page - 1, page, page + 1];
    // A gap that hides a single page takes as much space as the page itself, so show the page.
    if (page === 4) {
        candidates.push(2);
    }
    if (page === pageCount - 3) {
        candidates.push(pageCount - 1);
    }

    const shown = [...new Set(candidates)]
        .filter((number) => number >= 1 && number <= pageCount)
        .sort((a, b) => a - b);

    const numbers: (number | null)[] = [];
    for (const number of shown) {
        const previous = numbers.at(-1);
        if (typeof previous === 'number' && number !== previous + 1) {
            numbers.push(null);
        }
        numbers.push(number);
    }

    return numbers;
}
