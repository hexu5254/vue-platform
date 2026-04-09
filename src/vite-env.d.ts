/// <reference types="vite/client" />

/** Vite 注入的环境变量；需在 .env 中 VITE_ 前缀才会暴露到客户端 */
interface ImportMetaEnv {
  readonly VITE_API_BASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
