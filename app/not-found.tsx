// SOX 22/12: página não encontrada no visual do app (antes aparecia a tela genérica do Next, em inglês até para conta brasileira).
import Link from 'next/link'

export const metadata = { title: 'Página não encontrada' }

export default function NaoEncontrada() {
  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center px-6">
      <div className="max-w-sm w-full text-center bg-white border border-zinc-200 rounded-2xl p-8 shadow-sm">
        <p className="text-4xl font-bold text-emerald-600" data-no-translate>404</p>
        <h1 className="text-lg font-semibold text-zinc-900 mt-3">Página não encontrada</h1>
        <p className="text-sm text-zinc-500 mt-2">O endereço pode ter mudado ou estar digitado errado.</p>
        <div className="mt-6 flex flex-col gap-2">
          <Link
            href="/dashboard"
            className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold py-2.5 transition-colors"
          >
            Ir para o app
          </Link>
          <Link
            href="/"
            className="w-full rounded-xl border border-zinc-200 text-zinc-700 hover:bg-zinc-50 text-sm font-medium py-2.5 transition-colors"
          >
            Página inicial
          </Link>
        </div>
      </div>
    </div>
  )
}
