/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_WS_URL: string;
  readonly VITE_MONITORING_ENDPOINT?: string;
  readonly VITE_LOGGING_ENDPOINT?: string;
  readonly VITE_ERROR_TRACKING_ENDPOINT?: string;
  readonly VITE_USE_REAL_API?: string;
  readonly VITE_ENABLE_WEBSOCKETS?: string;
  readonly VITE_ENABLE_MONITORING?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
