/// <reference types="vite/client" />
// Adds Vite client types to the frontend TypeScript project.

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
