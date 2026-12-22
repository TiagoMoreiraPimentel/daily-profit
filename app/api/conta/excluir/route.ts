import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

/**
 * Excluir a própria conta (pedido das lojas de app, LGPD e CCPA).
 * Exige digitar EXCLUIR (ou DELETE). Apaga os dados do negócio e o login.
 * Se a conta tiver outros usuários no mesmo negócio, apaga só este login.
 * Pendência para quando a Paddle entrar: cancelar a assinatura ativa antes de apagar.
 */
export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const body = (await request.json().catch(() => ({}))) as { confirmacao?: string }
  const conf = (body.confirmacao ?? '').trim().toUpperCase()
  if (conf !== 'EXCLUIR' && conf !== 'DELETE') {
    return NextResponse.json({ error: 'Digite EXCLUIR para confirmar.' }, { status: 400 })
  }

  const { data: perfil } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
  if (!perfil?.tenant_id) return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })

  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: colegas, error: colegasErr } = await admin.from('users').select('id').eq('tenant_id', perfil.tenant_id)
  if (colegasErr || !colegas) {
    console.error('Excluir conta: erro ao listar usuários do tenant', colegasErr)
    return NextResponse.json(
      { error: 'Não foi possível excluir a conta agora. Tente novamente.' },
      { status: 500 }
    )
  }
  const sozinho = colegas.every((c: { id: string }) => c.id === user.id)

  if (sozinho) {
    // A cascata do banco já apaga os filhos; apagar antes deixa explícito e não depende dela.
    for (const t of ['meta_aportes', 'metas', 'recurring', 'transferencias', 'cartoes', 'transactions', 'categorias', 'carteiras', 'subscriptions', 'users']) {
      const { error } = await admin.from(t).delete().eq('tenant_id', perfil.tenant_id)
      if (error) console.error(`Excluir conta: erro em ${t}`, error)
    }
    const { error } = await admin.from('tenants').delete().eq('id', perfil.tenant_id)
    if (error) {
      console.error('Excluir conta: erro ao apagar tenant', error)
      return NextResponse.json({ error: 'Não foi possível excluir a conta. Fale com o suporte.' }, { status: 500 })
    }
  } else {
    await admin.from('users').delete().eq('id', user.id)
  }

  const { error: authErr } = await admin.auth.admin.deleteUser(user.id)
  if (authErr) {
    console.error('Excluir conta: dados apagados, login não', authErr)
    return NextResponse.json({ error: 'Seus dados foram apagados, mas o login não. Fale com o suporte.' }, { status: 500 })
  }
  await supabase.auth.signOut()
  return NextResponse.json({ ok: true })
}
