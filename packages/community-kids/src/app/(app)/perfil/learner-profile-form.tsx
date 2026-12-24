'use client'

import {
  type EditLearnerProfileDetailsCommand,
  type LearnerProfileDetails,
  LearnerProfileDetailsReceiptSchema,
  LearnerProfileDetailsSchema,
} from '@sistemazero/core/family-identity'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { apiGet, apiSend } from '@/lib/api'

const path = '/api/study/profile'
const changesSchema = z.object({
  publicNickname: z
    .string()
    .trim()
    .min(2, 'O apelido precisa de ao menos 2 letras')
    .max(40, 'O apelido pode ter até 40 letras')
    .optional(),
  whatsapp: z.string().trim().max(20, 'O telefone pode ter até 20 caracteres'),
})
function normalizeNickname(value: string) {
  return value.trim().replace(/\s+/g, ' ')
}
function errorCode(cause: unknown): string | null {
  return cause && typeof cause === 'object' && 'code' in cause && typeof cause.code === 'string'
    ? cause.code
    : null
}

/** Formulário de estudo: snapshot/CAS próprios, mantendo a identidade visual Kids. */
export function LearnerProfileForm({
  profileId,
  onDone,
}: {
  profileId: string
  onDone: () => void
}) {
  const [revision, setRevision] = useState(0)
  return (
    <LoadedLearnerProfileForm
      key={`${profileId}:${revision}`}
      profileId={profileId}
      onDone={onDone}
      onReload={() => setRevision((value) => value + 1)}
    />
  )
}

function LoadedLearnerProfileForm({
  profileId,
  onDone,
  onReload,
}: {
  profileId: string
  onDone: () => void
  onReload: () => void
}) {
  const router = useRouter(),
    [snapshot, setSnapshot] = useState<LearnerProfileDetails | null>(null),
    [loadState, setLoadState] = useState<'loading' | 'failed' | 'ready'>('loading'),
    [nickname, setNickname] = useState(''),
    [whatsapp, setWhatsapp] = useState(''),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [notice, setNotice] = useState<string | null>(null),
    [conflict, setConflict] = useState(false),
    [saving, setSaving] = useState(false),
    attempt = useRef<{ key: string; command: EditLearnerProfileDetailsCommand } | null>(null),
    lifetime = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    lifetime.current = controller
    setLoadState('loading')
    setSnapshot(null)
    setNotice(null)
    setErrors({})
    setConflict(false)
    setSaving(false)
    attempt.current = null
    void apiGet<unknown>(path, undefined, { signal: controller.signal })
      .then((body) => {
        if (controller.signal.aborted) return
        const parsed = LearnerProfileDetailsSchema.safeParse(body)
        if (!parsed.success || parsed.data.profileId !== profileId) {
          setLoadState('failed')
          return
        }
        setSnapshot(parsed.data)
        setNickname(parsed.data.publicNickname ?? '')
        setWhatsapp(parsed.data.whatsapp ?? '')
        setLoadState('ready')
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadState('failed')
      })
    return () => controller.abort()
  }, [profileId])

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (saving || conflict || !snapshot || snapshot.profileId !== profileId) return
    const normalized = normalizeNickname(nickname),
      changed = normalized !== normalizeNickname(snapshot.publicNickname ?? ''),
      parsed = changesSchema.safeParse({
        whatsapp,
        ...(changed ? { publicNickname: normalized } : {}),
      })
    if (!parsed.success) {
      setErrors(
        Object.fromEntries(
          parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
        ),
      )
      return
    }
    const changes = {
        whatsapp: parsed.data.whatsapp || null,
        ...(parsed.data.publicNickname === undefined
          ? {}
          : { publicNickname: parsed.data.publicNickname }),
      },
      key = JSON.stringify({
        profileId,
        version: snapshot.detailsVersion,
        authorization: snapshot.authorizationVersion,
        changes,
      })
    if (attempt.current?.key !== key)
      attempt.current = {
        key,
        command: {
          requestId: crypto.randomUUID(),
          expectedDetailsVersion: snapshot.detailsVersion,
          expectedAuthorizationVersion: snapshot.authorizationVersion,
          changes,
        },
      }
    const command = attempt.current.command,
      controller = lifetime.current
    if (!controller || controller.signal.aborted) return
    setSaving(true)
    setErrors({})
    setNotice(null)
    try {
      const body = await apiSend<unknown>(path, 'PATCH', command, undefined, {
        signal: controller.signal,
      })
      if (controller.signal.aborted) return
      const receipt = LearnerProfileDetailsReceiptSchema.safeParse(body)
      if (
        !receipt.success ||
        receipt.data.profileId !== profileId ||
        receipt.data.requestId !== command.requestId ||
        receipt.data.detailsVersion !== command.expectedDetailsVersion + 1
      )
        throw new Error('Recibo não confirmado')
      toast.success('Perfil atualizado!')
      router.refresh()
      onDone()
    } catch (cause) {
      if (controller.signal.aborted) return
      const code = errorCode(cause)
      if (
        code &&
        [
          'PROFILE_DETAILS_VERSION_CONFLICT',
          'GUARDIAN_VERSION_CONFLICT',
          'PROFILE_DETAILS_REQUEST_CONFLICT',
        ].includes(code)
      ) {
        setConflict(true)
        setNotice(
          'Seu perfil ou sua autorização mudou. Carregue os dados atuais para conferir antes de salvar.',
        )
      } else if (
        code === 'SESSION_CHANGED' ||
        code === 'UNAUTHORIZED' ||
        code === 'STUDY_ACCESS_REQUIRED'
      ) {
        setConflict(true)
        setNotice('Seu acesso mudou. Abra seu perfil novamente para continuar.')
      } else {
        setNotice(
          cause && typeof cause === 'object' && 'status' in cause && cause.status === 429
            ? 'Aguarde um pouco antes de tentar novamente.'
            : 'Não foi possível confirmar a alteração. Tente salvar novamente.',
        )
      }
    } finally {
      if (!controller.signal.aborted) setSaving(false)
    }
  }

  if (loadState === 'loading' || (loadState === 'ready' && snapshot?.profileId !== profileId))
    return <EsperaDaFaixa ferramenta="personagem" lugar="linha" frase="Abrindo o seu perfil" />
  if (loadState === 'failed')
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="text-muted-foreground text-sm">
          Não foi possível abrir seu perfil agora.
        </p>
        <Button type="button" onClick={onReload} className="self-start">
          Tentar novamente
        </Button>
      </div>
    )
  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4">
      <Field
        label="Apelido"
        htmlFor="profileNickname"
        error={errors.publicNickname}
        hint="É assim que os colegas veem você no Mural, no Clube e no ranking. Não use seu nome completo."
      >
        <Input
          id="profileNickname"
          value={nickname}
          maxLength={40}
          autoComplete="off"
          placeholder="Como os colegas vão te chamar"
          disabled={saving || conflict}
          onChange={(event) => setNickname(event.target.value)}
          aria-invalid={Boolean(errors.publicNickname)}
        />
      </Field>
      <Field label="Telefone" htmlFor="profileWhatsapp" error={errors.whatsapp}>
        <Input
          id="profileWhatsapp"
          value={whatsapp}
          maxLength={20}
          inputMode="tel"
          placeholder="Opcional"
          disabled={saving || conflict}
          onChange={(event) => setWhatsapp(event.target.value)}
          aria-invalid={Boolean(errors.whatsapp)}
        />
      </Field>
      <p className="text-muted-foreground text-sm">
        Seu nome completo e sua data de nascimento ficam com o seu responsável, na área dos pais.
      </p>
      {notice ? (
        <p role="alert" className="text-muted-foreground text-sm">
          {notice}
        </p>
      ) : null}
      {conflict ? (
        <Button type="button" onClick={onReload} className="self-start">
          Carregar dados atuais
        </Button>
      ) : (
        <Button type="submit" disabled={saving} className="self-start">
          {saving ? <Spinner /> : null}Salvar
        </Button>
      )}
    </form>
  )
}
