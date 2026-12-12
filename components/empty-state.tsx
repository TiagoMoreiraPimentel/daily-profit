import Link from 'next/link'

export function EmptyState({
  icone,
  titulo,
  descricao,
  acao,
  ajudaHref,
}: {
  icone: string
  titulo: string
  descricao: string
  acao?: React.ReactNode
  ajudaHref?: string
}) {
  return (
    <div className="text-center py-10 px-4">
      <p className="text-4xl mb-3" aria-hidden="true">
        {icone}
      </p>
      <p className="text-sm font-medium text-zinc-900">{titulo}</p>
      <p className="text-sm text-zinc-500 mt-1 max-w-sm mx-auto">{descricao}</p>
      {(acao || ajudaHref) && (
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
          {acao}
          {ajudaHref && (
            <Link
              href={ajudaHref}
              className="text-xs font-medium text-emerald-600 hover:underline"
            >
              Ver como funciona
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
