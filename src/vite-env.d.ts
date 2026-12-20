// The variables from .env that the app reads. See .env.example.
interface ViteTypeOptions {
    // Without this, any import.meta.env.VITE_… name type-checks, also a misspelled one.
    strictImportMetaEnv: unknown;
}

interface ImportMetaEnv {
    /** The address of the DummyJSON API. Missing when .env is missing: `request.ts` checks it when the app loads. */
    readonly VITE_API_BASE_URL?: string;
}
