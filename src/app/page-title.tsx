/**
 * Names the browser tab after the page. React moves the tag to the top of `<head>`, where it wins over the one in
 * `index.html`, and removes it together with the page.
 */
export function PageTitle({ title }: { title: string }) {
    return <title>{`${title} · Product Catalog`}</title>;
}
