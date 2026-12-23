import Link from 'next/link'

export function AssinaturaRetorno({
  emoji,
  titulo,
  texto,
}: {
  emoji: string
  titulo: string
  texto: string
}) {
  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm max-w-md w-full p-8 text-center">
        <p className="text-4xl mb-3" aria-hidden="true">
          {emoji}
        </p>
        <h1 className="text-xl font-bold text-zinc-900 tracking-tight">{titulo}</h1>
        <p className="text-sm text-zinc-500 mt-2">{texto}</p>
        <Link
          href="/dashboard"
          className="inline-flex mt-6 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
        >
          Voltar ao dashboard
        </Link>
      </div>
    </div>
  )
}
