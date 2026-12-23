'use client'

import { InvitationCodeSchema } from '@sistemazero/core/multiplayer/invitation'
import { PedidoDeJogoDaCrianca } from '@sistemazero/member-shell/components/multiplayer-pedido'
import { cn } from '@sistemazero/member-shell/lib/cn'
import { KeyRound, Link2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type FormEvent, useEffect, useId, useState } from 'react'
import {
  type Buscar,
  codigoDoConvite,
  esquecerConvite,
  FRASE_DA_RECUSA,
  pedirParaEntrar,
  type RecusaDoConvite,
} from './convite-api'
import {
  Apoio,
  BOTAO,
  BOTAO_CTA,
  Botoes,
  Frase,
  JanelaDaSala,
  TelaDaSala,
  TopoConvidado,
} from './sala-pecas'

/**
 * A entrada do convidado gratuito (MP-46, `/convidado`; pranchas "Convidado: entrar com o código" e
 * "Convidado: pedir para entrar na sala"). O código de entrada que o responsável criou no Família
 * vira a sessão PRÓPRIA do convidado (um cookie só dele, que só alcança a sala). Depois, o convite
 * da sala colado aqui (ou já preenchido, se ele abriu o link antes) e as mesmas janelas e a mesma
 * sala da criança. "Sair" apaga a sessão do convidado neste aparelho.
 */
const CONVITE_GUARDADO = 'sz:convite-da-sala'

type Fase =
  | { tipo: 'lendo' }
  | { tipo: 'codigo' }
  | { tipo: 'convite'; apelido: string }
  | { tipo: 'pedido'; apelido: string; id: string; status: 'pending' | 'guardian_pending' }
  | { tipo: 'recusa'; apelido: string; motivo: RecusaDoConvite }

const CAMPO =
  'box-border min-h-[3.25rem] w-full rounded-[14px] border-2 border-border bg-card px-4 font-mono text-base text-foreground outline-none focus-visible:border-primary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring'

function codigoDeEntrada(texto: string): string | null {
  const limpo = texto.trim()
  const codigo = limpo.includes('#') ? limpo.slice(limpo.lastIndexOf('#') + 1) : limpo
  return InvitationCodeSchema.safeParse(codigo).success ? codigo : null
}

export function EntradaDoConvidado({ buscar = fetch as Buscar }: { buscar?: Buscar }) {
  const router = useRouter()
  const [fase, setFase] = useState<Fase>({ tipo: 'lendo' })
  const [codigo, setCodigo] = useState('')
  const [convite, setConvite] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const campoId = useId()
  const erroId = useId()

  useEffect(() => {
    // O link de entrada do Família traz o código depois do `#`: preenche e tira do endereço.
    if (window.location.hash) {
      const doLink = codigoDeEntrada(window.location.hash)
      if (doLink) setCodigo(doLink)
      window.history.replaceState(null, '', window.location.pathname)
    }
    try {
      const guardado = window.sessionStorage.getItem(CONVITE_GUARDADO)
      if (guardado) setConvite(`${window.location.origin}/sala#${guardado}`)
    } catch {}
    let vivo = true
    void buscar('/api/convidado/eu', { cache: 'no-store' })
      .then(async (resposta) => {
        if (!vivo) return
        const corpo = resposta.ok
          ? ((await resposta.json().catch(() => null)) as { guest?: { nickname?: string } } | null)
          : null
        const apelido = corpo?.guest?.nickname
        setFase(apelido ? { tipo: 'convite', apelido } : { tipo: 'codigo' })
      })
      .catch(() => vivo && setFase({ tipo: 'codigo' }))
    return () => {
      vivo = false
    }
  }, [buscar])

  async function entrar(evento: FormEvent) {
    evento.preventDefault()
    const valido = codigoDeEntrada(codigo)
    if (!valido) {
      setErro('Esse código não está completo. Confira e cole de novo.')
      return
    }
    setEnviando(true)
    setErro(null)
    try {
      const resposta = await buscar('/api/convidado/sessao', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code: valido }),
      })
      const corpo = (await resposta.json().catch(() => null)) as {
        guest?: { nickname?: string }
      } | null
      if (resposta.ok && corpo?.guest?.nickname) {
        setCodigo('')
        setFase({ tipo: 'convite', apelido: corpo.guest.nickname })
      } else
        setErro(
          'Esse código não vale mais. Ele vale uma vez só, por 24 horas. Peça um novo ao responsável.',
        )
    } catch {
      setErro('Não deu para entrar agora. Tente de novo em alguns segundos.')
    }
    setEnviando(false)
  }

  async function pedir(evento: FormEvent, apelido: string) {
    evento.preventDefault()
    const valido = codigoDoConvite(convite)
    if (!valido) {
      setErro('Esse link não é de um convite. Confira e cole de novo.')
      return
    }
    setEnviando(true)
    setErro(null)
    const resposta = await pedirParaEntrar('/api/convidado', valido, buscar)
    setEnviando(false)
    if (!resposta.ok) {
      if (resposta.motivo === 'sem-sessao') setFase({ tipo: 'codigo' })
      else setFase({ tipo: 'recusa', apelido, motivo: resposta.motivo })
      return
    }
    const { pedido } = resposta
    if (pedido.status === 'approved' && pedido.room) return irParaSala(pedido.room)
    if (pedido.status === 'pending' || pedido.status === 'guardian_pending')
      setFase({ tipo: 'pedido', apelido, id: pedido.id, status: pedido.status })
    else setFase({ tipo: 'recusa', apelido, motivo: 'outra' })
  }

  function irParaSala(room: { roomId: string; generation: number }) {
    esquecerConvite()
    router.push(`/convidado/sala/${encodeURIComponent(room.roomId)}?g=${room.generation}`)
  }

  async function sair() {
    await buscar('/api/convidado/sair', { method: 'POST' }).catch(() => null)
    setConvite('')
    setFase({ tipo: 'codigo' })
  }

  const apelido = 'apelido' in fase ? fase.apelido : null
  const topo = (
    <TopoConvidado>
      {apelido ? (
        <>
          <span className="flex items-center gap-2.5 font-extrabold">
            <span
              aria-hidden
              className="grid size-8 place-items-center rounded-full bg-white font-black text-primary"
            >
              {apelido.slice(0, 1)}
            </span>
            {apelido}
          </span>
          <button
            type="button"
            onClick={() => void sair()}
            className="ml-3 min-h-11 rounded-xl border-2 border-white/40 px-3.5 font-extrabold text-white outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Sair
          </button>
        </>
      ) : null}
    </TopoConvidado>
  )

  if (fase.tipo === 'pedido')
    return (
      <TelaDaSala topo={topo}>
        <PedidoDeJogoDaCrianca
          requestId={fase.id}
          situacaoInicial={fase.status}
          base="/api/convidado"
          buscar={buscar}
          onAprovado={irParaSala}
          onCancelar={() => setFase({ tipo: 'convite', apelido: fase.apelido })}
          onVoltar={() => setFase({ tipo: 'convite', apelido: fase.apelido })}
        />
      </TelaDaSala>
    )

  if (fase.tipo === 'recusa') {
    const invalido = fase.motivo === 'convite-invalido'
    return (
      <TelaDaSala topo={topo}>
        <JanelaDaSala
          modal={false}
          icone={<Link2 className="size-9" aria-hidden />}
          cor="bg-muted-foreground text-white"
          titulo={invalido ? 'Este convite não vale mais' : 'Desta vez não deu'}
        >
          {invalido ? (
            <>
              <Frase>Ele passou do prazo ou foi trocado por um novo.</Frase>
              <Apoio>Peça um convite novo para quem chamou você.</Apoio>
            </>
          ) : (
            <Frase>
              {
                FRASE_DA_RECUSA[
                  fase.motivo === 'sem-sessao' || fase.motivo === 'sessao-mudou'
                    ? 'outra'
                    : fase.motivo
                ]
              }
            </Frase>
          )}
          <Botoes>
            <button
              type="button"
              className={BOTAO}
              onClick={() => setFase({ tipo: 'convite', apelido: fase.apelido })}
            >
              Voltar
            </button>
          </Botoes>
        </JanelaDaSala>
      </TelaDaSala>
    )
  }

  const cartao =
    'box-border flex w-full max-w-[35rem] flex-col gap-4 rounded-3xl border-2 border-border bg-card p-8 text-card-foreground max-sm:p-6'

  if (fase.tipo === 'convite')
    return (
      <TelaDaSala topo={topo}>
        <form className={cartao} onSubmit={(evento) => void pedir(evento, fase.apelido)} noValidate>
          <h1 className="font-black text-[1.88rem] tracking-tight">Oi, {fase.apelido}!</h1>
          <Frase>Cole aqui o link do convite da sala para pedir para entrar.</Frase>
          <label htmlFor={campoId} className="flex flex-col gap-2 font-extrabold text-[0.94rem]">
            Convite
          </label>
          <input
            id={campoId}
            className={CAMPO}
            value={convite}
            onChange={(evento) => setConvite(evento.target.value)}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? erroId : undefined}
          />
          {erro ? (
            <p id={erroId} role="alert" className="font-bold text-destructive">
              {erro}
            </p>
          ) : null}
          <button type="submit" className={cn(BOTAO, BOTAO_CTA)} disabled={enviando}>
            Pedir para entrar
          </button>
          <Apoio>
            Como convidado, você só joga nas salas para onde for chamado. Cursos, Estúdio e criações
            não aparecem aqui.
          </Apoio>
        </form>
      </TelaDaSala>
    )

  return (
    <TelaDaSala topo={topo}>
      <form className={cartao} onSubmit={(evento) => void entrar(evento)} noValidate>
        <span className="grid size-16 place-items-center rounded-full bg-primary text-primary-foreground">
          <KeyRound className="size-8" aria-hidden />
        </span>
        <h1 className="font-black text-[1.88rem] tracking-tight">Entrar como convidado</h1>
        <Frase>
          Cole aqui o código de entrada que o responsável criou para você no app Família.
        </Frase>
        <label htmlFor={campoId} className="flex flex-col gap-2 font-extrabold text-[0.94rem]">
          Código de entrada
        </label>
        <input
          id={campoId}
          className={CAMPO}
          value={codigo}
          onChange={(evento) => setCodigo(evento.target.value)}
          autoComplete="off"
          spellCheck={false}
          disabled={fase.tipo === 'lendo'}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? erroId : undefined}
        />
        {erro ? (
          <p id={erroId} role="alert" className="font-bold text-destructive">
            {erro}
          </p>
        ) : null}
        <button
          type="submit"
          className={cn(BOTAO, BOTAO_CTA)}
          disabled={enviando || fase.tipo === 'lendo'}
        >
          Entrar
        </button>
        <Apoio>
          O código vale uma vez só, por 24 horas. Se o responsável mandou um link, é só abrir o link
          neste aparelho.
        </Apoio>
      </form>
    </TelaDaSala>
  )
}
