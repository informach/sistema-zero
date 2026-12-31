'use client'

import { Input } from '@sistemazero/ui/input'
import { PasswordInput } from '@sistemazero/ui/password-input'
import { brLocalDigits, formatTelefone, phoneDigits } from '@sistemazero/ui/phone'
import { Spinner } from '@sistemazero/ui/spinner'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { FIELD_CONTROL, PASSWORD_CONTROL, ProfileField } from '@/components/community/profile/field'
import { ContaGaveta } from '@/components/familia/account/conta-gaveta'
import { apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import type { UserView } from '@/lib/types'
import { useInterativo } from '@/lib/use-interativo'

const ProfileSchema = z.object({
  firstName: z.string().trim().min(1, 'Informe seu nome.').max(100, 'Use até 100 caracteres.'),
  lastName: z.string().trim().min(1, 'Informe seu sobrenome.').max(100, 'Use até 100 caracteres.'),
  // Obrigatório: todo comprador cadastra telefone na compra (o funil exige) —
  // mesmas regras/mensagens do ContactSchema do funil (BR: DDD + número).
  phone: z
    .string()
    .min(1, 'Informe seu telefone.')
    .refine((v) => {
      const n = phoneDigits(v).length
      return n === 10 || n === 11
    }, 'Telefone inválido. Use DDD + número.'),
})

/** A frase da gaveta "Senha" (a senha é opcional desde 15/11/2026). */
const SENHA_APOIO = 'Alterar a senha ou recuperar o acesso pelo e-mail.'

const PasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a senha atual'),
    newPassword: z.string().min(10, 'A nova senha precisa de ao menos 10 caracteres'),
    confirm: z.string(),
  })
  .refine((d) => d.newPassword === d.confirm, {
    message: 'As senhas não coincidem',
    path: ['confirm'],
  })

/**
 * "Dados pessoais": nome, sobrenome e telefone. O e-mail é o vínculo com as compras e não muda.
 * Mesa da família, lote 6 (prancha `Conta`): três campos numa linha, o e-mail embaixo e a frase do
 * certificado e do apelido ao lado do botão.
 */
export function PersonalDataSection({
  user,
  readOnly,
  apelido = null,
}: {
  user: UserView
  readOnly: boolean
  /** O apelido público (Auth), para a frase "o apelido … é o que aparece nas publicações". */
  apelido?: string | null
}) {
  const router = useRouter()
  const [feedback, avisar] = useState<'ok' | 'erro' | null>(null)
  const [firstName, setFirstName] = useState(user.firstName)
  const [lastName, setLastName] = useState(user.lastName)
  // O auth guarda só dígitos (o funil grava DDD+número na compra); dado legado
  // pode vir com DDI/formato livre → normaliza e exibe com a máscara BR.
  const [phone, setPhone] = useState(formatTelefone(brLocalDigits(user.phone ?? '')))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const pronto = useInterativo()
  const [saving, setSaving] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (readOnly || saving) return
    avisar(null)
    const parsed = ProfileSchema.safeParse({ firstName, lastName, phone })
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) next[String(issue.path[0])] = issue.message
      setErrors(next)
      document.getElementById(Object.keys(next)[0] ?? '')?.focus()
      return
    }
    setErrors({})
    setSaving(true)
    try {
      await apiSend('/api/auth/me', 'PATCH', {
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        // Persiste SÓ DÍGITOS (consistente com o que o funil grava no auth).
        phone: phoneDigits(parsed.data.phone),
      })
      setFirstName(parsed.data.firstName)
      setLastName(parsed.data.lastName)
      avisar('ok')
      router.refresh()
    } catch {
      avisar('erro')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section
      id="dados"
      aria-labelledby="perfil-dados"
      className="@container sz-card scroll-mt-28 p-6 md:p-7"
    >
      <form
        onSubmit={onSubmit}
        onChange={() => avisar(null)}
        noValidate
        className="flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="perfil-dados" className="sz-h2">
            Dados pessoais
          </h2>
        </div>
        <p className="text-muted-foreground text-[0.93rem]">
          Confira o nome que vai no seu certificado. Na Comunidade, seu nome e seu telefone ficam
          privados.
        </p>
        <div className="grid gap-4 @min-[34rem]:grid-cols-3">
          <ProfileField id="firstName" label="Nome" error={errors.firstName}>
            <Input
              disabled={!pronto || readOnly || saving}
              id="firstName"
              autoComplete="given-name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className={FIELD_CONTROL}
            />
          </ProfileField>
          <ProfileField id="lastName" label="Sobrenome" error={errors.lastName}>
            <Input
              disabled={!pronto || readOnly || saving}
              id="lastName"
              autoComplete="family-name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className={FIELD_CONTROL}
            />
          </ProfileField>
          <ProfileField id="phone" label="Telefone" error={errors.phone}>
            <Input
              disabled={!pronto || readOnly || saving}
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="(11) 99999-9999"
              value={phone}
              onChange={(e) => setPhone(formatTelefone(e.target.value))}
              className={FIELD_CONTROL}
            />
          </ProfileField>
        </div>
        <ProfileField
          id="email"
          label="E-mail"
          hint={
            <>
              Use este e-mail para entrar e encontrar suas compras. Para mudar o endereço,{' '}
              <a href="/ajuda?fila=acesso_conta_compra#falar" className="sz-link">
                peça ajuda com sua conta
              </a>
              .
            </>
          }
        >
          <output
            id="email"
            className={cn(
              FIELD_CONTROL,
              'flex h-auto min-h-[2.8rem] items-center bg-(--chao-2) py-2 wrap-anywhere text-muted-foreground',
            )}
          >
            {user.email}
          </output>
        </ProfileField>
        {readOnly ? (
          <p className="text-[0.9rem] text-muted-foreground">
            Esta sessão de suporte permite apenas consultar os dados.
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 flex-1 basis-[18rem] text-[0.85rem] text-muted-foreground">
            {apelido ? `Seu apelido público é “${apelido}”. ` : ''}
            <a
              href="#conteudo-identidade"
              aria-controls="identidade"
              className="sz-link min-h-11 text-left"
            >
              Ver o que aparece na Comunidade
            </a>
          </p>
          {!readOnly ? (
            <button type="submit" disabled={!pronto || saving} className="sz-btn min-h-11">
              {!pronto ? 'Preparando…' : saving ? 'Salvando…' : 'Salvar dados'}
            </button>
          ) : null}
        </div>
        {feedback === 'ok' ? (
          <p role="status" className="font-bold text-(--ok)">
            Dados salvos.
          </p>
        ) : null}
        {feedback === 'erro' ? (
          <p role="alert" className="text-destructive">
            Não foi possível salvar. Mantivemos o que você digitou. Tente de novo.
          </p>
        ) : null}
      </form>
    </section>
  )
}

/**
 * "Alterar senha": a troca encerra todas as sessões, e a pessoa entra de novo com a senha nova.
 * A senha é opcional (15/11/2026): quem entra só pelo código do e-mail e nunca criou uma vê
 * "Criar senha", que leva ao código do e-mail ("Esqueci minha senha"), o caminho que prova o
 * e-mail de novo. Nunca se cria a senha sem a atual por aqui.
 */
export function PasswordSection({
  impersonating,
  passwordSet = true,
}: {
  impersonating: boolean
  passwordSet?: boolean
}) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const pronto = useInterativo()
  const [saving, setSaving] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (impersonating || saving) return
    const parsed = PasswordSchema.safeParse({ currentPassword, newPassword, confirm })
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) next[String(issue.path[0])] = issue.message
      setErrors(next)
      document.getElementById(Object.keys(next)[0] ?? '')?.focus()
      return
    }
    setErrors({})
    setSaving(true)
    try {
      const res = await fetch('/api/auth/me/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          currentPassword: parsed.data.currentPassword,
          newPassword: parsed.data.newPassword,
        }),
      })
      if (res.ok) {
        // A troca revoga TODAS as sessões (segurança) → re-login com a senha nova.
        // Navegação de DOCUMENTO: cookies HttpOnly mudaram e `router.replace +
        // router.refresh` corre um contra o outro (vercel/next.js#54766); o full
        // load também descarta o router cache com dados RSC da sessão revogada.
        toast.success('Senha alterada! Entre novamente com a nova senha.')
        window.location.replace('/login')
        return
      }
      const data = (await res.json().catch(() => null)) as { error?: { code?: string } } | null
      toast.error(
        data?.error?.code === 'INVALID_CREDENTIALS'
          ? 'Senha atual incorreta.'
          : 'Não foi possível alterar a senha.',
      )
    } catch {
      toast.error('Falha de rede. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  if (impersonating)
    return (
      <ContaGaveta id="senha" titulo="Senha" apoio="Proteção do acesso à sua conta">
        <p>Apenas o titular pode criar ou trocar a senha fora da sessão de suporte.</p>
      </ContaGaveta>
    )
  if (!passwordSet)
    return (
      <ContaGaveta
        id="senha"
        titulo="Senha"
        apoio="Você entra com o código do e-mail. Criar uma senha é opcional."
      >
        <h3 className="sz-h3">Criar senha</h3>
        <p className="text-[0.9rem] text-muted-foreground">
          Para criar sua senha, abra “Esqueci a senha” e confirme o código enviado ao seu e-mail.
          Depois, entre novamente nos seus aparelhos.
        </p>
        <a href="/esqueci-senha" className="sz-btn min-h-11 self-start">
          Criar senha pelo e-mail
        </a>
      </ContaGaveta>
    )

  return (
    <ContaGaveta id="senha" titulo="Senha" apoio={SENHA_APOIO}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <fieldset className="contents" disabled={!pronto || saving}>
          <h3 className="sz-h3">Alterar senha</h3>
          <ProfileField
            id="currentPassword"
            label="Senha atual"
            error={errors.currentPassword}
            className={cn('max-w-[26rem]', PASSWORD_CONTROL)}
          >
            <PasswordInput
              disabled={!pronto || saving}
              id="currentPassword"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </ProfileField>
          <div className="grid gap-5 sm:grid-cols-2">
            <ProfileField
              id="newPassword"
              label="Nova senha"
              hint="Use pelo menos 10 caracteres."
              error={errors.newPassword}
              className={PASSWORD_CONTROL}
            >
              <PasswordInput
                disabled={!pronto || saving}
                id="newPassword"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </ProfileField>
            <ProfileField
              id="confirm"
              label="Confirmar nova senha"
              error={errors.confirm}
              className={PASSWORD_CONTROL}
            >
              <PasswordInput
                disabled={!pronto || saving}
                id="confirm"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </ProfileField>
          </div>
          <p className="text-[0.9rem] text-muted-foreground">
            Ao trocar a senha, você sai de todos os aparelhos e entra de novo com a nova senha.{' '}
            Esqueceu a senha atual?{' '}
            <a
              href="/esqueci-senha"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Crie outra pelo código do e-mail
            </a>
            .
          </p>
          <button type="submit" disabled={!pronto || saving} className="sz-btn min-h-11 self-start">
            {saving ? <Spinner /> : null}
            Alterar senha
          </button>
        </fieldset>
      </form>
    </ContaGaveta>
  )
}
