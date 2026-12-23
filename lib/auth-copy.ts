import type { Localidade } from './localidade'

export type AuthLocale = 'pt-BR' | 'en'

export function authLocale(localidade: Localidade): AuthLocale {
  return localidade === 'EUA' ? 'en' : 'pt-BR'
}

export type LoginCopy = {
  title: string
  description: string
  email: string
  emailPlaceholder: string
  password: string
  passwordPlaceholder: string
  signIn: string
  signingIn: string
  forgot: string
  noAccount: string
  createAccount: string
  erroNaoConfirmado: string
  erroCredenciais: string
  erroMuitasTentativas: string
  erroGenerico: (message: string) => string
  emailConfirmado: string
  linkExpirado: string
}

export type CadastroCopy = {
  title: string
  description: string
  businessName: string
  businessPlaceholder: string
  type: string
  tipos: { autonomo: string; mei: string; informal: string; outro: string }
  email: string
  telefone: string
  password: string
  passwordPlaceholder: string
  createAccount: string
  creatingAccount: string
  haveAccount: string
  signIn: string
  erroSenhaCurta: string
  erroTelefone: string
  erroEmailRegistrado: string
  erroEmailInvalido: string
  erroGenerico: (message: string) => string
  sucessoConfirmeEmail: string
}

export type EsqueciSenhaCopy = {
  title: string
  description: string
  email: string
  sendLink: string
  sending: string
  sent: string
  erroMuitasTentativas: string
  erroEnvio: string
  remembered: string
  signIn: string
}

export type AtualizarSenhaCopy = {
  title: string
  description: string
  newPassword: string
  confirmPassword: string
  passwordPlaceholder: string
  updatePassword: string
  updating: string
  success: string
  erroSenhaCurta: string
  erroNaoCoincide: string
  erroLinkInvalido: string
  validandoLink: string
  pedirNovoLink: string
}

const LOGIN: Record<AuthLocale, LoginCopy> = {
  'pt-BR': {
    title: 'Entrar no Daily Profit',
    description: 'Acesse sua conta',
    email: 'E-mail',
    emailPlaceholder: 'voce@email.com',
    password: 'Senha',
    passwordPlaceholder: 'Sua senha',
    signIn: 'Entrar',
    signingIn: 'Entrando...',
    forgot: 'Esqueci minha senha',
    noAccount: 'Ainda não tem conta?',
    createAccount: 'Criar conta',
    erroNaoConfirmado: 'Seu e-mail ainda não foi confirmado. Confira sua caixa de entrada.',
    erroCredenciais: 'E-mail ou senha incorretos. Tente novamente.',
    erroMuitasTentativas: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
    erroGenerico: (message) => `Erro ao entrar: ${message}`,
    emailConfirmado: 'E-mail confirmado! Entre com sua senha.',
    linkExpirado: 'O link expirou ou já foi usado. Entre ou solicite um novo e-mail.',
  },
  en: {
    title: 'Sign in to Daily Profit',
    description: 'Access your account',
    email: 'Email',
    emailPlaceholder: 'you@email.com',
    password: 'Password',
    passwordPlaceholder: 'Your password',
    signIn: 'Sign in',
    signingIn: 'Signing in...',
    forgot: 'Forgot my password',
    noAccount: 'Don\'t have an account?',
    createAccount: 'Create account',
    erroNaoConfirmado: 'Your email has not been confirmed yet. Please check your inbox.',
    erroCredenciais: 'Incorrect email or password. Please try again.',
    erroMuitasTentativas: 'Too many attempts. Please wait a few minutes and try again.',
    erroGenerico: (message) => `Sign-in error: ${message}`,
    emailConfirmado: 'Email confirmed! Sign in with your password.',
    linkExpirado: 'The link expired or was already used. Sign in or request a new email.',
  },
}

const CADASTRO: Record<AuthLocale, CadastroCopy> = {
  'pt-BR': {
    title: 'Crie sua conta no Daily Profit',
    description: 'Comece a entender quanto você realmente ganha por dia',
    businessName: 'Nome do seu negócio',
    businessPlaceholder: 'ex.: Barbearia do João',
    type: 'Tipo',
    tipos: {
      autonomo: 'Autônomo / freelancer',
      mei: 'Pequeno negócio (MEI)',
      informal: 'Informal',
      outro: 'Outro',
    },
    email: 'E-mail',
    telefone: 'Celular',
    password: 'Senha',
    passwordPlaceholder: 'Pelo menos 6 caracteres',
    createAccount: 'Criar conta',
    creatingAccount: 'Criando conta...',
    haveAccount: 'Já tem conta?',
    signIn: 'Entrar',
    erroSenhaCurta: 'A senha precisa ter pelo menos 6 caracteres.',
    erroTelefone: 'Informe um celular válido com DDD.',
    erroEmailRegistrado: 'Este e-mail já está cadastrado. Tente entrar.',
    erroEmailInvalido: 'E-mail inválido. Confira e tente novamente.',
    erroGenerico: (message) => `Erro ao criar conta: ${message}`,
    sucessoConfirmeEmail:
      'Conta criada! Confira seu e-mail para confirmar o cadastro antes de entrar.',
  },
  en: {
    title: 'Create your Daily Profit account',
    description: 'Start understanding how much you really earn per day',
    businessName: 'Your business name',
    businessPlaceholder: 'e.g. John\'s Barbershop',
    type: 'Type',
    tipos: {
      autonomo: 'Freelancer',
      mei: 'Small business (MEI)',
      informal: 'Informal',
      outro: 'Other',
    },
    email: 'Email',
    telefone: 'Phone',
    password: 'Password',
    passwordPlaceholder: 'At least 6 characters',
    createAccount: 'Create account',
    creatingAccount: 'Creating account...',
    haveAccount: 'Already have an account?',
    signIn: 'Sign in',
    erroSenhaCurta: 'Password must be at least 6 characters.',
    erroTelefone: 'Enter a valid phone number with area code.',
    erroEmailRegistrado: 'This email is already registered. Try signing in.',
    erroEmailInvalido: 'Invalid email. Please check and try again.',
    erroGenerico: (message) => `Error creating account: ${message}`,
    sucessoConfirmeEmail:
      'Account created! Check your email to confirm your signup before signing in.',
  },
}

const ESQUECI_SENHA: Record<AuthLocale, EsqueciSenhaCopy> = {
  'pt-BR': {
    title: 'Redefinir senha',
    description: 'Digite seu e-mail para receber o link de redefinição',
    email: 'E-mail',
    sendLink: 'Enviar link',
    sending: 'Enviando...',
    sent: 'Se este e-mail estiver cadastrado, enviamos um link para redefinir sua senha.',
    erroMuitasTentativas: 'Muitas tentativas de envio. Aguarde alguns minutos e tente de novo.',
    erroEnvio: 'Não foi possível enviar o e-mail agora. Tente novamente.',
    remembered: 'Lembrou a senha?',
    signIn: 'Entrar',
  },
  en: {
    title: 'Reset password',
    description: 'Enter your email to receive a reset link',
    email: 'Email',
    sendLink: 'Send link',
    sending: 'Sending...',
    sent: 'If this email is registered, we sent you a link to reset your password.',
    erroMuitasTentativas: 'Too many attempts. Please wait a few minutes and try again.',
    erroEnvio: 'Could not send the email right now. Please try again.',
    remembered: 'Remembered your password?',
    signIn: 'Sign in',
  },
}

const ATUALIZAR_SENHA: Record<AuthLocale, AtualizarSenhaCopy> = {
  'pt-BR': {
    title: 'Defina uma nova senha',
    description: 'Escolha uma nova senha para sua conta',
    newPassword: 'Nova senha',
    confirmPassword: 'Confirmar nova senha',
    passwordPlaceholder: 'Pelo menos 6 caracteres',
    updatePassword: 'Atualizar senha',
    updating: 'Atualizando...',
    success: 'Senha atualizada! Redirecionando para o login...',
    erroSenhaCurta: 'A senha precisa ter pelo menos 6 caracteres.',
    erroNaoCoincide: 'As senhas não coincidem.',
    erroLinkInvalido: 'Link inválido ou expirado. Peça um novo link de recuperação.',
    validandoLink: 'Validando o link...',
    pedirNovoLink: 'Pedir novo link',
  },
  en: {
    title: 'Set a new password',
    description: 'Choose a new password for your account',
    newPassword: 'New password',
    confirmPassword: 'Confirm new password',
    passwordPlaceholder: 'At least 6 characters',
    updatePassword: 'Update password',
    updating: 'Updating...',
    success: 'Password updated! Redirecting to sign in...',
    erroSenhaCurta: 'Password must be at least 6 characters.',
    erroNaoCoincide: 'Passwords do not match.',
    erroLinkInvalido: 'Invalid or expired link. Please request a new recovery link.',
    validandoLink: 'Validating the link...',
    pedirNovoLink: 'Request a new link',
  },
}

export function getLoginCopy(localidade: Localidade): LoginCopy {
  return LOGIN[authLocale(localidade)]
}

export function getCadastroCopy(localidade: Localidade): CadastroCopy {
  return CADASTRO[authLocale(localidade)]
}

export function getEsqueciSenhaCopy(localidade: Localidade): EsqueciSenhaCopy {
  return ESQUECI_SENHA[authLocale(localidade)]
}

export function getAtualizarSenhaCopy(localidade: Localidade): AtualizarSenhaCopy {
  return ATUALIZAR_SENHA[authLocale(localidade)]
}
