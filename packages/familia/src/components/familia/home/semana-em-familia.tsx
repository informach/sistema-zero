'use client'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { Compass, Gift } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { apiSend } from '@/lib/api'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { FamilySubscribeSetupReceiptSchema } from '@/lib/family-subscribe-setup'
import {
  diaDaSemana,
  fimDaSemana,
  roteiroAdulto,
  roteiroDaSemana,
  type Semana,
} from '@/lib/semana-em-familia'

type Action = 'show' | 'activate' | 'mute' | 'resume' | 'dismiss' | 'remind'
async function requestTrial(url: string, viewerId: string, action?: Action): Promise<Semana> {
  const response = await fetch(url, {
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'x-sz-viewer': viewerId },
    ...(action ? { method: 'POST', body: JSON.stringify({ action }) } : {}),
  })
  if (!response.ok) throw new Error('Indisponível')
  return response.json()
}

type Props = {
  viewerId?: string
  perfis?: { id: string; name: string; band: AgeBand | null }[]
  convidar?: boolean
  temVaga?: boolean
  local?: 'inicio' | 'compras' | 'kids' | 'pacote'
  fallback?: ReactNode
}
export function SemanaEmFamilia(props: Props) {
  return props.viewerId ? (
    <SemanaAtual key={props.viewerId} {...props} viewerId={props.viewerId} />
  ) : null
}

function SemanaAtual({
  perfis = [],
  viewerId,
  convidar = true,
  temVaga = false,
  local = 'inicio',
  fallback,
}: Props & { viewerId: string }) {
  const home = local === 'inicio'
  const url = `/api/familia/experimentar${home ? '?inicio=1' : local === 'kids' ? '?kids=1' : ''}`
  const [trial, setTrial] = useState<Semana | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [erro, setErro] = useState(false)
  const [perfil, setPerfil] = useState(0)
  const [dia, setDia] = useState(0)
  const [agora, setAgora] = useState(Date.now)
  const [recusou, setRecusou] = useState(false)
  const id = useRef<string | null>(null)
  useEffect(() => {
    let alive = true
    async function load() {
      let result = await requestTrial(url, viewerId)
      if (!alive) return
      if (home && convidar && document.visibilityState === 'visible') {
        if (result.state === 'available' && result.invite && result.marco) {
          result = await requestTrial(url, viewerId, 'show')
        } else if (result.state === 'active' && result.podeLembrar) {
          result = await requestTrial(url, viewerId, 'remind').catch(() => result)
        } else if (result.state === 'available') result = { ...result, marco: false }
      } else if (home) result = { ...result, marco: false }
      if (alive) setTrial(result)
    }
    load().catch(() => {
      if (alive) {
        setErro(true)
        setTrial({ state: 'hidden' })
      }
    })
    return () => {
      alive = false
    }
  }, [url, home, viewerId, convidar])
  const ends = trial?.state === 'active' ? trial.endsAt : null
  useEffect(() => {
    if (!ends) return
    const tick = setInterval(() => setAgora(Date.now()), 60000)
    const timer = setTimeout(
      () => {
        setOpen(false)
        setTrial({ state: 'expired', cursos: trial?.cursos, finalizou: true })
      },
      Math.max(0, Date.parse(ends) - Date.now()),
    )
    return () => {
      clearInterval(tick)
      clearTimeout(timer)
    }
  }, [ends, trial?.cursos])
  if (!trial) return fallback ? <p role="status">Conferindo o acesso ao Kids…</p> : null
  if (home && trial.state === 'hidden' && trial.convertedUntil && trial.needsSeat && perfis.length)
    return (
      <section className="sz-card flex flex-col items-start gap-2 p-5">
        <h2 className="sz-h3">Escolha quem vai usar o Kids na assinatura</h2>
        <p>
          Os 7 dias gratuitos terminam em {fimDaSemana(trial.convertedUntil)} (horário de Brasília).
          Para a criança continuar no Kids, escolha uma das vagas que já fazem parte da sua
          assinatura. Você não paga nada a mais.
        </p>
        <Link href="/conta/compras#compras-vagas" prefetch={false} className="sz-btn">
          Conferir vagas do Kids
        </Link>
      </section>
    )
  if (trial.state === 'hidden')
    return (
      <>
        {fallback}
        {erro && !home ? (
          <p role="status">
            Não foi possível consultar os 7 dias. Atualize a página para tentar novamente.
          </p>
        ) : null}
      </>
    )
  const avulsos = trial.cursos?.length ? (
    <div className="text-sm">
      <b>Seus cursos avulsos mantêm os prazos originais.</b>
      {trial.cursos.map((c) => (
        <p key={c}>{c}</p>
      ))}
    </div>
  ) : null
  if (trial.state === 'expired')
    return (
      <>
        {local === 'compras' || (home && trial.finalizou) ? (
          <section className="sz-card flex flex-col gap-2 p-5">
            <h2 className="sz-h3">Seus 7 dias terminaram</h2>
            <p>Não houve cobrança. Os recursos exclusivos da semana foram encerrados.</p>
            {avulsos}
            <Link className="sz-link" href="/aprender">
              Consultar meus cursos
            </Link>
          </section>
        ) : null}
        {fallback}
      </>
    )
  const ativo = trial.state === 'active'
  const kids = trial.publico === 'me_and_child_now' || perfis.length > 0
  const pessoal = trial.publico === 'just_me'
  const espontaneo = home && !ativo
  if (
    espontaneo &&
    (!convidar ||
      trial.state !== 'available' ||
      !trial.invite ||
      !trial.marco ||
      recusou ||
      trial.muted)
  )
    return null
  const criar = kids && !perfis.length && home
  const rotina = trial.ideia === 'rotina'
  const roteiro = kids
    ? roteiroDaSemana(perfis[perfil]?.band ?? null)
    : roteiroAdulto(trial.ideia ?? 'rotina', pessoal)
  const hoje = ativo ? diaDaSemana(trial.startedAt, agora) : 0
  const [titulo, atividade, href] = roteiro[dia] ?? roteiro[0]
  const termino = ends ? fimDaSemana(ends) : ''
  const icon = ativo ? <Compass aria-hidden /> : <Gift aria-hidden />
  const tituloConvite = kids
    ? 'Quer conhecer o Kids por 7 dias?'
    : espontaneo
      ? rotina
        ? 'Como mostrar o que vem depois?'
        : 'E se a porta só abrisse com a chave?'
      : pessoal
        ? '7 dias para explorar além do seu curso'
        : '7 dias para aprender e testar ideias em casa'
  const ideia = kids
    ? 'Experimente uma atividade com a criança e acompanhe o que ela descobriu pelo Família. Você também pode estudar e criar no seu próprio perfil.'
    : rotina
      ? 'Desenhe dois cartões no papel. Um para a brincadeira de agora e outro para o que vem depois, como guardar os brinquedos. Nos 7 dias gratuitos, você pode criar sua versão no Pinta.'
      : 'Imagine uma porta, uma chave e uma personagem. O que acontece se ela chegar à porta primeiro? Esboce no papel e, nos 7 dias gratuitos, teste a regra criando um jogo no Estúdio.'
  const aviso = erro ? (
    <p role="alert">
      Não conseguimos confirmar essa ação. Tente novamente. Se o acesso não aparecer, consulte
      Compras e assinatura.
    </p>
  ) : null
  async function mudar(action: Action | 'prepare') {
    if (busy) return
    setBusy(true)
    setErro(false)
    try {
      if (action === 'prepare') {
        id.current ??= crypto.randomUUID()
        const receipt = FamilySubscribeSetupReceiptSchema.parse(
          await apiSend(
            '/api/familia/conta/assinatura/familia',
            'POST',
            { requestId: id.current },
            { 'x-sz-viewer': viewerId },
          ),
        )
        if (receipt.requestId !== id.current) throw new Error()
        // O recibo comprova apenas o vínculo. Evita disputar a propagação da família
        // com outra consulta. Na ativação, o servidor confere novamente todos os direitos.
        setTrial((value) => (value?.state === 'available' ? { ...value, prepare: false } : value))
        return
      }
      const next = await requestTrial(url, viewerId, action)
      if (next.state === 'hidden' || (action === 'activate' && next.state !== 'active'))
        throw new Error()
      if (action === 'activate') {
        if (home) {
          window.location.reload()
          return
        }
        window.location.assign(local === 'kids' ? FAMILIA_ROUTES.novaCrianca : '/')
        return
      }
      if (action === 'dismiss' || action === 'mute') {
        setRecusou(true)
        setOpen(false)
      }
      setTrial({
        ...next,
        publico: trial?.publico,
        ideia: trial?.ideia,
        cursos: trial?.cursos,
        marco: trial?.marco,
      })
    } catch {
      setErro(true)
    } finally {
      setBusy(false)
    }
  }
  const fechar = () => {
    if (busy) return
    setOpen(false)
    if (espontaneo) void mudar('dismiss')
  }
  const opcoes = (
    <div className="flex flex-wrap items-center gap-x-4 text-sm">
      {home ? (
        <button
          type="button"
          className="sz-link min-h-11"
          disabled={busy}
          onClick={() => void mudar('dismiss')}
        >
          Agora não
        </button>
      ) : null}
      <button
        type="button"
        className="sz-link min-h-11"
        disabled={busy}
        onClick={() => void mudar(trial.muted ? 'resume' : 'mute')}
      >
        {trial.muted ? 'Voltar a receber ofertas' : 'Não quero receber ofertas'}
      </button>
    </div>
  )
  return (
    <section className="sz-card flex min-w-0 flex-col gap-3 p-5" aria-label="Semana em família">
      <div className="flex flex-wrap items-start gap-4">
        <span className="rounded-full bg-(--parte-suave) p-3 text-(--link)">{icon}</span>
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="sz-h3">{ativo ? 'Seus 7 dias estão ativos' : tituloConvite}</h2>
          {ativo ? (
            <>
              <p className="my-1 font-bold">
                Dia {hoje + 1} de 7 · Até {termino} (Brasília)
              </p>
              <p>
                {criar
                  ? 'Comece criando o perfil da criança ou explore o Família por conta própria'
                  : roteiro[hoje]?.[0]}
                . O acesso gratuito termina sem cobrança.
              </p>
            </>
          ) : (
            <>
              <p className="mt-1">{ideia}</p>
              <p className="mt-2 text-sm font-bold">
                {kids ? '' : 'Sem precisar cadastrar uma criança. '}Sem cartão e sem renovação
                automática.
              </p>
            </>
          )}
        </div>
        <button
          className="sz-btn-outline max-sm:w-full"
          type="button"
          onClick={() => {
            setDia(hoje)
            setOpen(true)
          }}
        >
          {ativo ? 'Abrir roteiro' : 'Ver como funcionam os 7 dias'}
        </button>
      </div>
      {ativo && local !== 'pacote' ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {criar && home && !temVaga ? (
            <Link prefetch={false} className="sz-btn" href={FAMILIA_ROUTES.novaCrianca}>
              Adicionar uma criança
            </Link>
          ) : null}
          <Link
            prefetch={false}
            className="sz-link min-h-11 inline-flex items-center"
            href="/pacote"
          >
            Comparar planos
          </Link>
        </div>
      ) : null}
      {ativo && trial.reminder && !recusou ? (
        <div className="sz-soft p-4">
          <h3 className="sz-h3">Quer continuar depois dos 7 dias?</h3>
          <p>
            Com a assinatura, você mantém os cursos do catálogo, as ferramentas de criação e a
            Comunidade. O Kids pode entrar quando você quiser.
          </p>
          <Link href="/conta/assinar?de=/" prefetch={false} className="sz-btn mt-3">
            Ver opções de assinatura
          </Link>
          {opcoes}
        </div>
      ) : null}
      {ativo && (local === 'compras' || local === 'pacote') ? avulsos : null}
      {espontaneo || local === 'compras' ? opcoes : null}
      {!open ? aviso : null}
      <MesaDialogo
        open={open}
        onClose={fechar}
        title={ativo ? 'Seu roteiro de 7 dias' : '7 dias gratuitos no Sistema Zero'}
        icon={icon}
        footer={
          <>
            <button className="sz-btn-quiet" type="button" disabled={busy} onClick={fechar}>
              {ativo ? 'Fechar' : 'Agora não'}
            </button>
            {ativo ? (
              <Link
                className="sz-btn"
                prefetch={false}
                href={criar ? FAMILIA_ROUTES.novaCrianca : href}
              >
                {criar
                  ? 'Adicionar uma criança'
                  : href === '/pinta'
                    ? 'Abrir Pinta'
                    : href === '/criar'
                      ? 'Ir para Criar'
                      : href === '/estudio'
                        ? 'Abrir Estúdio'
                        : href === '/aprender'
                          ? 'Ir para Aprender'
                          : href === '/comunidade'
                            ? 'Abrir Comunidade'
                            : href === '/minha-familia'
                              ? 'Minha família'
                              : 'Ver bibliotecas'}
              </Link>
            ) : (
              <button
                type="button"
                className="sz-btn"
                disabled={busy}
                onClick={() => void mudar(trial.prepare ? 'prepare' : 'activate')}
              >
                {busy
                  ? 'Confirmando…'
                  : trial.prepare
                    ? 'Preparar minha família'
                    : 'Ativar meus 7 dias'}
              </button>
            )}
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {ativo ? (
            <>
              {perfis.length > 1 ? (
                <label>
                  Roteiro para{' '}
                  <select
                    className="rounded-lg border p-2"
                    value={perfil}
                    onChange={(e) => setPerfil(Number(e.target.value))}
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
                    className="min-h-11 rounded-full border font-bold aria-pressed:bg-(--topo) aria-pressed:text-white"
                    type="button"
                    aria-label={`Dia ${i + 1}`}
                    aria-pressed={dia === i}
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
              <p>
                Escolha a ordem que preferir. A semana termina em {termino} (Brasília), sem
                cobrança.
              </p>
            </>
          ) : (
            <>
              <p>
                {kids
                  ? 'Escolham juntos uma atividade do Kids. Em Minha família, você autoriza o aparelho e acompanha as descobertas.'
                  : pessoal
                    ? 'Use a semana para aprofundar seus estudos e transformar uma ideia do curso em uma criação sua.'
                    : 'Escolha uma situação da sua rotina e experimente uma ideia em casa. Você pode aproveitar a semana inteira sem colocar seu filho no Kids.'}
              </p>
              <p>
                <b>No Família</b>, explore os cursos do catálogo, converse na Comunidade e crie no
                Pinta, Molda, Pensa e Estúdio. Tudo no seu perfil de adulto.
              </p>
              <p>
                <b>O Kids é opcional.</b>{' '}
                {perfis.length
                  ? 'O acesso cobre os perfis já cadastrados.'
                  : 'Com o primeiro perfil, você também pode explorar as bibliotecas por idade.'}
              </p>
              <p>
                Uma vez por família, por 168 horas a partir da ativação. Sem cartão. Só há cobrança
                se você decidir contratar um plano e confirmar o pagamento.
              </p>
              <div className="sz-soft p-4" role="status">
                {trial.prepare
                  ? 'Primeiro, prepare o espaço da família na sua conta. Esta etapa não cadastra uma criança, não gera cobrança e ainda não inicia os 7 dias.'
                  : 'Tudo pronto. O prazo só começa quando você tocar em “Ativar meus 7 dias”.'}
              </div>
            </>
          )}
          {avulsos}
          {aviso}
        </div>
      </MesaDialogo>
    </section>
  )
}
