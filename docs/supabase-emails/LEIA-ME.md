# E-mails de autenticação (Supabase)

O Supabase Auth envia os e-mails de confirmação e recuperação com templates configurados no painel do projeto:

**Authentication → Email Templates**

| Arquivo | Template no painel | Assunto sugerido |
|---|---|---|
| `confirmacao.html` | **Confirm signup** | `Confirme seu e-mail no Daily Profit · Confirm your email` |
| `recuperacao.html` | **Reset password** | `Redefina sua senha · Reset your password` |

Cole o HTML de cada arquivo no template correspondente e salve.

Observações:
- Os templates usam `{{ .ConfirmationURL }}`, a variável do Supabase.
- O ícone vem de `https://dailyprofit.com.br/icon-192.png` (precisa estar publicado).
- O texto é bilíngue: português principal e uma linha curta em inglês.
- O remetente (SMTP via Resend) e o nome exibido são configurados em **Authentication → SMTP Settings**.
- Se mudar a URL do site, atualize **Authentication → URL Configuration** (Site URL e Redirect URLs), senão os links caem no lugar errado.
