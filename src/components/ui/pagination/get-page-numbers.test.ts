import { expect, test } from 'vitest';
import { getPageNumbers } from './get-page-numbers';

// The first version, which looped over every page. It is the reference for the output.
function slowPageNumbers(page: number, pageCount: number) {
    const numbers: (number | null)[] = [];

    for (let number = 1; number <= pageCount; number++) {
        const isEdge = number === 1 || number === pageCount;
        const isNear = Math.abs(number - page) <= 1;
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

test('matches the old loop for every page of up to 30 pages', () => {
    for (let pageCount = 1; pageCount <= 30; pageCount++) {
        for (let page = 0; page <= pageCount + 2; page++) {
            expect(getPageNumbers(page, pageCount)).toEqual(
                slowPageNumbers(page, pageCount),
            );
        }
    }
});

test('the example in the doc comment', () => {
    expect(getPageNumbers(10, 20)).toEqual([1, null, 9, 10, 11, null, 20]);
});

// Vitest fails a test that runs past its timeout, also one that blocks the thread the whole time. A loop over every
// page takes about a minute for a billion pages, so it fails this test.
const billionPages = 'a billion pages take no longer than a few';
test(billionPages, () => {
    expect(getPageNumbers(1, 1e9)).toEqual([1, 2, null, 1e9]);
});

// Past 2^53, `pageCount - 1` equals `pageCount`, and a loop over every page never ends. So this runs only after the
// test above has shown that the numbers aren't built by such a loop.
test('a page count past 2^53 shows each number once', ({ task, skip }) => {
    const previous = task.file.tasks.find(({ name }) => name === billionPages);
    skip(
        previous?.result?.state !== 'pass',
        'the page numbers may loop over every page',
    );

    expect(getPageNumbers(1, 1e300)).toEqual([1, 2, null, 1e300]);
    expect(getPageNumbers(1e300, 1e300)).toEqual([1, null, 1e300]);
    expect(getPageNumbers(5e8, 1e9)).toEqual([
        1,
        null,
        5e8 - 1,
        5e8,
        5e8 + 1,
        null,
        1e9,
    ]);
});
