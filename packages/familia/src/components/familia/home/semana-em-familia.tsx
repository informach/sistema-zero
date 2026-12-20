'use client'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { FamilyTrialState as Trial } from '@sistemazero/core/family-commerce'
import { Compass, Gift } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { diaDaSemana, roteiroDaSemana } from '@/lib/semana-em-familia'

async function requestTrial(
  viewerId: string | undefined,
  action?: 'show' | 'activate',
): Promise<Trial> {
  const response = await fetch('/api/familia/experimentar', {
    cache: 'no-store',
    ...(action
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-sz-viewer': viewerId ?? '' },
          body: JSON.stringify({ action }),
        }
      : {}),
  })
  if (!response.ok) throw new Error('Indisponível')
  return response.json()
}
export function SemanaEmFamilia({
  perfis,
  viewerId,
  convidar,
}: {
  viewerId?: string
  perfis: { id: string; name: string; band: AgeBand | null }[]
  convidar: boolean
}) {
  const [trial, setTrial] = useState<Trial>({ state: 'hidden' })
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [erro, setErro] = useState(false)
  const [perfil, setPerfil] = useState(0)
  const [dia, setDia] = useState(0)
  useEffect(() => {
    let mounted = true
    requestTrial(viewerId)
      .then((value) => {
        if (!mounted) return
        if (value.state === 'active') setDia(diaDaSemana(value.startedAt, Date.now()))
        setTrial(value)
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [viewerId])
  useEffect(() => {
    if (trial.state !== 'active') return
    const timer = setTimeout(
      () => setTrial({ state: 'expired' }),
      Math.max(0, Date.parse(trial.endsAt) - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [trial])
  useEffect(() => {
    if (!convidar || trial.state !== 'available' || !trial.invite || open) return
    let alive = true
    const timer = setTimeout(async () => {
      if (document.hidden || document.querySelector('[role="dialog"]')) return
      const invitation = await requestTrial(viewerId, 'show').catch(() => null)
      if (!alive || !invitation) return
      if (invitation.state === 'available' && invitation.invite) setOpen(true)
      setTrial(invitation.state === 'available' ? { ...invitation, invite: false } : invitation)
    }, 12000)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [trial, convidar, open, viewerId])
  if (trial.state === 'hidden' || trial.state === 'expired') return null
  const criar = perfis.length === 0
  const ativo = trial.state === 'active'
  const roteiro = roteiroDaSemana(perfis[perfil]?.band ?? null)
  const [titulo, atividade, href] = roteiro[dia] ?? roteiro[0]
  const icon = ativo ? <Compass aria-hidden /> : <Gift aria-hidden />
  const activate = async () => {
    if (busy) return
    setBusy(true)
    setErro(false)
    try {
      const result = await requestTrial(viewerId, 'activate')
      if (result.state === 'active') {
        setDia(diaDaSemana(result.startedAt, Date.now()))
        setTrial(result)
      } else setTrial(result)
    } catch {
      setErro(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section
      className="sz-card flex flex-wrap items-center gap-4 p-5"
      aria-label="Semana em família"
    >
      <span className="rounded-full bg-(--parte-suave) p-3 text-(--link)">{icon}</span>
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="sz-h3">
          {ativo ? 'Sua semana em família' : '7 dias de presente para sua família'}
        </h2>
        <p className="text-muted-foreground">
          {ativo
            ? `Dia ${dia + 1} de 7 · ${titulo}`
            : 'Conheçam o Kids e acompanhem as atividades em família. Sem cartão ou renovação automática.'}
        </p>
      </div>
      <button
        type="button"
        className="sz-btn-outline max-sm:w-full"
        onClick={() => {
          setOpen(true)
          if (trial.state === 'available' && trial.invite) {
            setTrial({ ...trial, invite: false })
            void requestTrial(viewerId, 'show').catch(() => {})
          }
        }}
      >
        {ativo ? 'Abrir roteiro' : 'Conhecer o presente'}
      </button>
      <MesaDialogo
        open={open}
        onClose={() => setOpen(false)}
        title={ativo ? 'Sua semana em família' : '7 dias para explorar o Kids'}
        icon={icon}
        footer={
          ativo ? (
            <>
              <button className="sz-btn-quiet" type="button" onClick={() => setOpen(false)}>
                Fechar
              </button>
              <Link
                className="sz-btn"
                href={criar ? FAMILIA_ROUTES.novaCrianca : href}
                prefetch={false}
              >
                {criar
                  ? 'Adicionar uma criança'
                  : href === '/minha-familia'
                    ? 'Minha família'
                    : 'Ver bibliotecas'}
              </Link>
            </>
          ) : (
            <>
              <button type="button" className="sz-btn-quiet" onClick={() => setOpen(false)}>
                Agora não
              </button>
              <button type="button" className="sz-btn" disabled={busy} onClick={activate}>
                {busy ? 'Ativando…' : 'Ativar meus 7 dias'}
              </button>
            </>
          )
        }
      >
        <div className="flex flex-col gap-4">
          {ativo ? (
            <>
              {criar ? (
                <p>
                  O primeiro passo é cadastrar a criança. Escolha a vaga de sete dias e confirme sua
                  responsabilidade e a idade dela.
                </p>
              ) : null}
              {perfis.length > 1 ? (
                <label>
                  Roteiro para{' '}
                  <select
                    className="rounded-lg border p-2"
                    value={perfil}
                    onChange={(event) => setPerfil(Number(event.target.value))}
                  >
                    {perfis.map((child, i) => (
                      <option key={child.id} value={i}>
                        {child.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <div className="grid grid-cols-7 gap-1">
                {roteiro.map(([title], i) => (
                  <button
                    key={title}
                    type="button"
                    aria-label={`Dia ${i + 1}`}
                    aria-pressed={i === dia}
                    className="min-h-11 rounded-full border font-bold aria-pressed:bg-(--topo) aria-pressed:text-white"
                    onClick={() => setDia(i)}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <div aria-live="polite">
                <h3 className="sz-h3">{titulo}</h3>
                <p>{atividade}</p>
              </div>
              <p className="text-sm text-muted-foreground">
                Escolham os dias na ordem que quiserem. O acesso termina em{' '}
                {new Date(trial.endsAt).toLocaleString('pt-BR', {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
                , sem cobrança.
              </p>
            </>
          ) : (
            <>
              <p>
                {criar
                  ? 'Ao ativar, você recebe uma vaga para cadastrar uma criança e explorar os cursos, as bibliotecas e as ferramentas de criação do Kids.'
                  : 'Os perfis já cadastrados poderão explorar os cursos, as bibliotecas e as ferramentas de criação do Kids.'}{' '}
                Você acompanha as descobertas pelo Família e recebe uma sugestão por dia.
              </p>
              <p>
                As regras de idade e as autorizações continuam valendo. Na Escola de Pais, o
                presente inclui apenas as demonstrações. Os cursos que você já tem continuam
                disponíveis.
              </p>
              <p className="font-bold">
                Uma vez por família, a partir da ativação. Sem cartão e sem cobrança automática.
              </p>
              {erro ? (
                <p role="alert">Não conseguimos confirmar a ativação. Tente novamente.</p>
              ) : null}
            </>
          )}
        </div>
      </MesaDialogo>
    </section>
  )
}
