export function ErrorScreen() {
    return (
        <main role="alert">
            <h1>Something went wrong</h1>
            <p>This page could not be loaded.</p>
            <button type="button" onClick={() => window.location.reload()}>
                Reload the page
            </button>
        </main>
    );
}
