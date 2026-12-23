/**
 * Versão exibida no app.
 * - `VERSAO` vem do package.json (muda em releases).
 * - `COMMIT` vem do deploy (Vercel) e muda a cada commit.
 */
export const VERSAO = process.env.NEXT_PUBLIC_VERSAO ?? '1.3.0'
export const COMMIT = process.env.NEXT_PUBLIC_COMMIT ?? 'dev'

export const VERSAO_COMPLETA = `v${VERSAO} · ${COMMIT}`
