'use client'

import { ageBandForBirthDate } from '@sistemazero/core/age-bands'
import type { ParentProfileDetails } from '@sistemazero/core/family-identity'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { POLITICA_PRIVACIDADE_URL } from '@sistemazero/member-shell/lib/kids-links'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useBandNames } from '@/components/familia/band-names-provider'
import { isProfileAgeRestricted, profileAgeMessage } from '@/lib/profile-age'
import type { ProfileView } from '@/lib/types'

/** O que o formulário do perfil devolve ao salvar. */
export interface ProfileFormValues {
  name: string
  publicNickname: string
  /** Obrigatória desde 23/10/2026: o formulário não salva sem ela (e o auth também recusa). */
  birthDate: string
  publicProfileEnabled: boolean
  /** Só vem quando a fala está disponível no servidor (`voiceAvailable`). */
  voiceInputEnabled?: boolean
}

/**
 * Formulário de criar/editar perfil (nome + nascimento + perfil público + fala). SEM foto
 * (24/07): a cara da criança vem EXCLUSIVAMENTE do snapshot do avatar 3D — ela
 * mesma troca em /meu-avatar; os pais não editam imagem.
 *
 * ⭐ É o onboarding dos pais (14/10/2026, pedido dela): as duas escolhas que mudam a vida da
 * criança na plataforma ficam aqui, lado a lado, e cada uma diz QUEM vê o quê. O perfil público
 * só aparece dentro da plataforma (`/crianca` exige entrar); a fala vira texto que só a equipe
 * lê, e a gravação não fica guardada. As duas nascem DESLIGADAS: a Política promete a opção mais
 * protetiva por padrão.
 */
export function ProfileForm({
  editing,
  busy,
  showGuideHint = false,
  voiceAvailable = false,
  onCancel,
  onSave,
  onArchive,
  canonical: legacyCanonical = false,
  embedded = false,
}: {
  editing:
    | { mode: 'create' }
    | { mode: 'edit'; profile: ProfileView }
    | { mode: 'canonical'; details: ParentProfileDetails; label: string }
  busy: boolean
  /** Passo `form` do tutorial guiado dos pais: dica do Zappy no topo. */
  showGuideHint?: boolean
  /** A fala está ligada no servidor: mostra a escolha "Falar em vez de escrever". */
  voiceAvailable?: boolean
  onCancel: () => void
  onSave: (values: ProfileFormValues, existing?: ProfileView) => void
  onArchive: (p: ProfileView) => void
  /**
   * Cadastro canônico (P1-02, perfil com custódia familiar): só nome, apelido e nascimento são
   * cadastro. O perfil público e a fala viram autorizações próprias, na aba Limites.
   */
  canonical?: boolean
  /**
   * Dentro da aba Perfil da página da criança (Mesa da família, lote 3): sem o cartão próprio nem
   * o título de página, porque a aba já tem os dois ("Dados de <nome>").
   */
  embedded?: boolean
}) {
  const isEdit = editing.mode !== 'create'
  const profile = editing.mode === 'edit' ? editing.profile : null
  const details = editing.mode === 'canonical' ? editing.details : null
  const canonical = editing.mode === 'canonical' || legacyCanonical
  const label = editing.mode === 'canonical' ? editing.label : profile?.name
  const [name, setName] = useState(
    details?.fullName ??
      profile?.fullName ??
      (profile?.identityConfirmed === undefined ? (profile?.name ?? '') : ''),
  )
  const [publicNickname, setPublicNickname] = useState(
    details?.publicNickname ?? profile?.publicNickname ?? '',
  )
  const initialBirthDate = details?.birthDate ?? profile?.birthDate ?? ''
  const [birthDate, setBirthDate] = useState(initialBirthDate)
  const [publicProfileEnabled, setPublicProfileEnabled] = useState(
    profile?.publicProfileEnabled ?? false,
  )
  const [voiceInputEnabled, setVoiceInputEnabled] = useState(profile?.voiceInputEnabled === true)
  // `max` do seletor = hoje (nascimento não pode ser no futuro).
  const today = saoPauloDayKey()
  // O auth exige nome com ≥3 caracteres — validar AQUI dá a mensagem amigável em
  // vez do toast genérico ("Bê" e "Jô" caíam num "Não foi possível salvar").
  const trimmedName = name.trim()
  const nameTooShort = trimmedName.length > 0 && trimmedName.length < 3
  const birthDateChanged = birthDate !== initialBirthDate
  const ageRestricted =
    birthDate.length > 0 && birthDateChanged && isProfileAgeRestricted(birthDate, today)
  // A data é obrigatória (23/10/2026). O aviso só aparece depois da primeira tentativa de salvar,
  // para o formulário não abrir já com erro.
  const [triedSave, setTriedSave] = useState(false)
  const birthDateMissing = birthDate.length === 0

  return (
    <div
      className={
        embedded ? 'flex w-full flex-col gap-6' : 'mx-auto flex w-full max-w-xl flex-col gap-6'
      }
    >
      {showGuideHint ? (
        <div
          role="status"
          className="sz-card flex items-start gap-3 border-2 border-primary p-4 text-sm"
        >
          {voiceAvailable ? (
            <>
              Informe o nome completo, escolha o apelido público e coloque a data de nascimento da
              criança. Aqui você também faz duas escolhas: se o perfil aparece para as outras
              crianças (só dentro da plataforma) e se ela pode falar em vez de escrever quando pedir
              ajuda. Ligar a fala facilita muito para quem ainda escreve devagar. Depois de salvar,
              a página dela abre para você autorizar o aparelho.
            </>
          ) : (
            <>
              Informe o nome completo, escolha o apelido público e coloque a data de nascimento da
              criança. É aqui também que você decide se o perfil aparece para outras crianças da
              plataforma. Depois de salvar, a página dela abre para você autorizar o aparelho.
            </>
          )}
        </div>
      ) : null}
      {/* O formulário num cartão branco, dentro da moldura da área dos pais. */}
      <section
        className={
          embedded
            ? 'flex flex-col gap-6'
            : 'sz-card flex flex-col gap-6 px-6 py-8 md:px-10 md:py-10'
        }
      >
        {embedded ? null : (
          <h1 className="sz-display text-[clamp(1.75rem,3vw,2.25rem)]">
            {isEdit ? `Editar o perfil de ${label}` : 'Adicionar filho(a)'}
          </h1>
        )}
        {/* `noValidate`: sem ele, o aviso do próprio navegador ("Preencha este campo.") barra o
            envio antes do `onSubmit` e a mensagem da plataforma nunca aparece. */}
        <form
          className="flex flex-col gap-6"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            setTriedSave(true)
            if (
              busy ||
              trimmedName.length < 3 ||
              publicNickname.trim().length < 2 ||
              birthDateMissing ||
              ageRestricted
            )
              return
            onSave(
              {
                name: trimmedName,
                publicNickname: publicNickname.trim().replace(/\s+/g, ' '),
                birthDate,
                publicProfileEnabled,
                ...(voiceAvailable ? { voiceInputEnabled } : {}),
              },
              profile ?? undefined,
            )
          }}
        >
          <Field
            label="Nome completo da criança"
            htmlFor="profileName"
            error={
              triedSave && !trimmedName
                ? 'Informe o nome completo da criança.'
                : nameTooShort
                  ? 'O nome precisa de pelo menos 3 letras.'
                  : undefined
            }
          >
            <Input
              id="profileName"
              required
              aria-invalid={nameTooShort || (triedSave && !trimmedName) ? true : undefined}
              name="profileName"
              autoComplete="off"
              value={name}
              maxLength={60}
              placeholder="Ex.: Sofia Silva Santos"
              onChange={(e) => setName(e.target.value)}
            />
            <p className="mt-1 text-muted-foreground text-xs">
              Escreva o nome como deve aparecer no certificado. Ele fica no cadastro privado da
              família.
            </p>
          </Field>

          <Field
            label="Apelido público"
            htmlFor="profilePublicNickname"
            error={
              triedSave && publicNickname.trim().length < 2
                ? 'Informe um apelido com pelo menos 2 caracteres.'
                : undefined
            }
          >
            <Input
              id="profilePublicNickname"
              name="publicNickname"
              autoComplete="off"
              value={publicNickname}
              maxLength={40}
              placeholder="Ex.: Fada Azul"
              onChange={(event) => setPublicNickname(event.target.value)}
              required
            />
            <p className="mt-1 text-muted-foreground text-xs">
              É assim que a criança aparece na plataforma e nas criações compartilhadas. Escolha um
              apelido e evite o nome completo.
            </p>
          </Field>

          <Field
            label="Data de nascimento da criança"
            htmlFor="profileBirthDate"
            error={
              ageRestricted
                ? profileAgeMessage(isEdit)
                : triedSave && birthDateMissing
                  ? 'Informe a data de nascimento da criança.'
                  : undefined
            }
          >
            <Input
              id="profileBirthDate"
              name="birthDate"
              type="date"
              autoComplete="off"
              required
              aria-required="true"
              aria-invalid={ageRestricted || (triedSave && birthDateMissing) ? true : undefined}
              value={birthDate}
              max={today}
              onChange={(e) => setBirthDate(e.target.value)}
            />
            {/* Realizador (12/12/2026): a faixa aparece assim que a data é digitada. */}
            <BandFromBirthDate birthDate={birthDate} today={today} />
            {canonical && birthDateChanged ? (
              <p role="status" className="mt-1 font-semibold text-xs">
                Mudar a data pede uma nova conferência da idade antes de liberar novos acessos.
                Depois de salvar, confira a situação em Nascimento e declaração do responsável. O
                perfil e o que a criança já fez continuam.
              </p>
            ) : null}
            <p className="mt-1 text-muted-foreground text-xs">
              A data mostra a idade da criança para a equipe e faz a plataforma avisar você quando
              ela completar 18 anos. Ela nunca aparece para outras crianças, e só os responsáveis
              editam.
            </p>
          </Field>

          {canonical ? (
            <p className="rounded-2xl bg-background p-4 text-muted-foreground text-xs">
              O perfil público, a fala e as outras escolhas de participação agora são autorizações
              próprias. Elas ficam na aba Autorizações. Para ditar mensagens à equipe, escolha Voz
              para recados.
            </p>
          ) : (
            <>
              {/* Também na CRIAÇÃO (04/08/2026): o pai decide o perfil público já no primeiro
            preenchimento — antes o opt-in só existia na edição, e ninguém voltava para
            ligá-lo. Nasce DESLIGADO (opt-in de verdade); o auth aceita o campo no create
            desde o mesmo lote. */}
              <label className="flex items-start gap-3 rounded-2xl bg-background p-4">
                <input
                  name="publicProfileEnabled"
                  type="checkbox"
                  checked={publicProfileEnabled}
                  onChange={(e) => setPublicProfileEnabled(e.target.checked)}
                  className="mt-1 size-4 accent-primary"
                />
                <span className="flex flex-col gap-1">
                  <span className="font-semibold text-sm">Perfil público na comunidade kids</span>
                  <span className="text-muted-foreground text-xs">
                    Mostra nome, avatar, conquistas e quarto para outras crianças da plataforma. Só
                    aparece para quem está dentro da plataforma, nunca na internet aberta. Nunca
                    mostra e-mail, telefone ou nascimento.
                  </span>
                </span>
              </label>

              {voiceAvailable ? (
                <label className="flex items-start gap-3 rounded-2xl bg-background p-4">
                  <input
                    name="voiceInputEnabled"
                    type="checkbox"
                    checked={voiceInputEnabled}
                    onChange={(e) => setVoiceInputEnabled(e.target.checked)}
                    className="mt-1 size-4 accent-primary"
                  />
                  <span className="flex flex-col gap-1">
                    <span className="font-semibold text-sm">
                      Falar em vez de escrever (recomendado)
                    </span>
                    <span className="text-muted-foreground text-xs">
                      Para pedir ajuda, a criança pode falar em vez de digitar. Facilita muito para
                      quem ainda escreve devagar. A fala vai a um serviço de transcrição fora do
                      Brasil e vira texto na hora; nós não guardamos a gravação. Quem lê esse texto
                      é a nossa equipe, ou o Zappy quando a dúvida é para ele: outras crianças não
                      veem.
                    </span>
                  </span>
                </label>
              ) : null}
              {voiceAvailable ? (
                <a
                  href={POLITICA_PRIVACIDADE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-mt-3 inline-flex min-h-11 items-center self-start px-1 text-primary text-xs underline underline-offset-4"
                >
                  Como tratamos a fala na Política de Privacidade
                </a>
              ) : null}
            </>
          )}

          {/* Os botões em pílula, como no resto do app (o ui desenha cantos de 8px). */}
          <div className="flex flex-wrap items-center justify-between gap-3 [&_button]:min-h-11 [&_button]:rounded-full [&_button]:px-5">
            {profile && !canonical ? (
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => onArchive(profile)}
                className="text-destructive"
              >
                <Trash2 className="size-4" /> Arquivar perfil
              </Button>
            ) : (
              <span />
            )}
            <div className="ml-auto flex flex-wrap justify-end gap-3">
              <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy || trimmedName.length < 3 || ageRestricted}>
                {busy ? <Spinner className="size-4" /> : 'Salvar'}
              </Button>
            </div>
          </div>
        </form>
      </section>
    </div>
  )
}

/** A faixa da criança pela data digitada, com as idades, para o responsável saber o que esperar. */
function BandFromBirthDate({ birthDate, today }: { birthDate: string; today: string }) {
  const names = useBandNames()
  const band = birthDate ? ageBandForBirthDate(birthDate, today) : null
  if (!band) return null
  return (
    <p role="status" className="mt-1.5 flex items-center gap-2 text-sm">
      <span
        aria-hidden
        className="inline-block size-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: names.color(band) }}
      />
      <span>
        Faixa <strong>{names.label(band)}</strong> ({names.ageLabel(band)}). As aulas e as
        ferramentas acompanham a idade.
      </span>
    </p>
  )
}
