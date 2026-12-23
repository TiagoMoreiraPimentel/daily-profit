/**
 * Marca do Daily Profit em SVG.
 * - `simples` (até ~32px): só o "D" e a seta, para não virar borrão em favicon/menu.
 * - completo: com as barras de crescimento.
 */
export function LogoIcone({
  tamanho = 32,
  simples = tamanho <= 32,
  className = '',
}: {
  tamanho?: number
  simples?: boolean
  className?: string
}) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="Daily Profit"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="64" height="64" rx="15" fill="#059669" />
      <path fill="#fff" d="M17 13h13.5c11.5 0 19.5 7.8 19.5 19S42 51 30.5 51H17V13Z" />
      {!simples && (
        <g fill="#059669">
          <rect x="26" y="34" width="4" height="8" rx="1.2" />
          <rect x="31.5" y="30" width="4" height="12" rx="1.2" />
          <rect x="37" y="25.5" width="4" height="16.5" rx="1.2" />
        </g>
      )}
      <path
        d="M17 50C33 50 47 40 48 18"
        fill="none"
        stroke="#059669"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path
        d="M17 50C33 50 47 40 48 18"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M52 8 L52.5 19.5 L42.5 13.5 Z" fill="#fff" />
    </svg>
  )
}

export function LogoMarca({
  tamanho = 32,
  className = '',
}: {
  tamanho?: number
  className?: string
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoIcone tamanho={tamanho} />
      <span className="font-extrabold tracking-tight text-zinc-900">
        Daily <span className="text-emerald-600">Profit</span>
      </span>
    </span>
  )
}
