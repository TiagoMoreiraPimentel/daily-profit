export type TicketStatus = 'aberto' | 'respondido' | 'fechado'

export type Ticket = {
  id: string
  tenant_id: string
  autor_id: string
  titulo: string
  descricao: string
  status: TicketStatus
  contato_email: string | null
  contato_telefone: string | null
  criado_em: string
  atualizado_em: string
}

export type TicketMensagem = {
  id: string
  ticket_id: string
  tenant_id: string
  autor_id: string
  autor_tipo: 'usuario' | 'super'
  mensagem: string
  criado_em: string
}
