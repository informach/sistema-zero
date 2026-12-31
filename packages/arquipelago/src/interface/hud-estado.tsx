import { ILHAS } from '@sistemazero/arquipelago-contracts'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useEstado, useJogo } from '../estado/contexto'
import { lojaDosDesafios, useDesafios } from '../estado/desafios'
import { lojaDaGaleria, useGaleria } from '../estado/galeria'
import { restanteDeHoje } from '../estado/loja'
import { useRetrato } from '../estado/retrato'
import { climaEfetivo, NOMES_DOS_CLIMAS } from '../sistemas/clima'
import { lembretesDeAgora, NECESSIDADE_BAIXA, progressoDoQuadro } from '../sistemas/hud'
import { LUGARES_DOS_LEMBRETES } from '../sistemas/ir-tocando'
import { deveFalarDoHumor, HUMOR_OTIMO, humor } from '../sistemas/necessidades'
import { primeiroPedido } from '../sistemas/primeiro-pedido'
import { desafioDeHoje, quadrosDaIlha } from '../sistemas/quadro-das-cores'
import { momentoDoDia, relogio } from '../sistemas/tempo-do-dia'
import { Icone } from './icones'
import { useIlhaAqui } from './mapa'
import { RostoDoZappy, useLinhaDosPassos } from './primeiros-passos'
import { useVoz } from './voz'

/** As três necessidades, com o ícone e a cor fixa de cada uma (cor nunca é o único sinal). */
function Necessidades() {
  const { loja } = useJogo()
  const n = useEstado((s) => s.salvamento.necessidades)
  // O humor ótimo aparece (A20): o selo embaixo das barras e uma fala quando ele chega.
  const otimo = humor(n) === 'otimo'
  const antes = useRef<boolean | null>(null)
  const ultimaFala = useRef<number | null>(null)
  useEffect(() => {
    const agora = Date.now()
    if (deveFalarDoHumor(antes.current, otimo, ultimaFala.current, agora)) {
      ultimaFala.current = agora
      loja.getState().dizer(HUMOR_OTIMO.fala)
    }
    antes.current = otimo
  }, [otimo, loja])
  const linhas = [
    { icone: 'fome', nome: 'Fome', v: n.fome, cor: 'fome' },
    { icone: 'energia', nome: 'Energia', v: n.energia, cor: 'energia' },
    { icone: 'diversao', nome: 'Diversão', v: n.diversao, cor: 'diversao' },
  ] as const
  return (
    <div className="arq-necessidades">
      {linhas.map((l) => (
        <div
          key={l.nome}
          className={`arq-nec ${l.cor}${l.v < NECESSIDADE_BAIXA ? ' baixa' : ''}`}
          title={`${l.nome}: ${Math.round(l.v)} de 100`}
        >
          <Icone nome={l.icone} tamanho={16} />
          <div className="arq-barra" aria-hidden="true">
            <i style={{ width: `${l.v}%` }} />
          </div>
          <span className="arq-sr">{`${l.nome}: ${Math.round(l.v)} de 100`}</span>
        </div>
      ))}
      {otimo ? (
        <span className="arq-humor-otimo" title={HUMOR_OTIMO.explicacao}>
          {HUMOR_OTIMO.selo}
          <span className="arq-sr">{`. ${HUMOR_OTIMO.explicacao}`}</span>
        </span>
      ) : null}
    </div>
  )
}

/** O saldo de moedas da conta (o mesmo do avatar e do quarto), lido do serviço da galeria. */
function Moedas() {
  const { loja, plataforma } = useJogo()
  const galeria = lojaDaGaleria(loja, plataforma)
  const dados = useGaleria(galeria, (s) => s.dados)
  useEffect(() => {
    const g = galeria.getState()
    if (!g.dados && !g.carregando) void g.carregar()
  }, [galeria])
  // Sem leitura, nada de número inventado: a pílula só aparece com o saldo que o serviço deu.
  if (!dados || (dados.saldo === null && !dados.ilimitado)) return null
  return (
    <span className="arq-moedas" title="Moedas">
      <Icone nome="moeda" tamanho={16} />
      <b>{dados.ilimitado ? '∞' : dados.saldo}</b>
      <span className="arq-sr">{dados.ilimitado ? 'moedas sem limite' : 'moedas'}</span>
    </span>
  )
}

/**
 * Quem joga: o retrato do avatar no anel (o mesmo enquadramento da foto da plataforma, tirado no
 * jogo por `mundo/retrato-do-avatar.tsx`; a inicial até ele chegar), o marco da jornada, as
 * necessidades e as moedas.
 */
export function QuemJoga() {
  const { loja, plataforma } = useJogo()
  const retrato = useRetrato(loja, (s) => s.imagem)
  const voz = useVoz()
  const jornada = useEstado((s) => s.jornada)
  const inicial = plataforma.perfil.primeiroNome.trim().charAt(0).toUpperCase() || '?'
  return (
    <section className="arq-quem arq-vidro" aria-label="Você">
      <span className="arq-quem-retrato" aria-hidden="true">
        {retrato ? <img src={retrato} alt="" /> : inicial}
      </span>
      <small className="arq-quem-marco" title={voz.marcoDaJornada(jornada)}>
        {voz.marcoDaJornada(jornada)}
      </small>
      <Necessidades />
      <Moedas />
    </section>
  )
}

/** A ilha onde a pessoa está e quanto do Quadro das Cores dela já acendeu. */
export function IlhaAgora() {
  const { loja, plataforma } = useJogo()
  const aqui = useIlhaAqui()
  const dados = useDesafios(lojaDosDesafios(loja, plataforma), (s) => s.dados)
  const cores = useDesafios(lojaDosDesafios(loja, plataforma), (s) => s.cores)
  const progresso = useMemo(
    () =>
      progressoDoQuadro(
        dados ? quadrosDaIlha(dados.desafios, aqui) : [],
        cores.ilhas.find((i) => i.id === aqui)?.quadros ?? [],
      ),
    [dados, cores, aqui],
  )
  const nome = ILHAS.find((i) => i.id === aqui)?.nome ?? 'Arquipélago'
  return (
    <div className="arq-ilha-agora arq-vidro">
      <b>{nome}</b>
      {progresso ? (
        <span className="arq-ilha-quadro">
          <span className="arq-ilha-pontos" aria-hidden="true">
            {progresso.acesos.map((aceso, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: os seis quadros têm lugar fixo.
              <i key={i} className={aceso ? 'aceso' : undefined} />
            ))}
          </span>
          {`Quadro das Cores ${progresso.feitos} de ${progresso.total}`}
        </span>
      ) : null}
    </div>
  )
}

export const EXPLICACAO_DO_RELOGIO =
  'Um dia no Arquipélago dura 16 minutos. A horta e os pedidos dos moradores seguem o relógio de verdade.'

export function Relogio() {
  const criadoEm = useEstado((s) => Date.parse(s.salvamento.criadoEm))
  const [agora, setAgora] = useState(() => Date.now())
  // O clima da sua ilha no relógio: o natural do dia antes das Nuvens, o escolhido depois.
  const clima = useEstado((s) => (s.visita ? null : climaEfetivo(s, agora)))
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const m = momentoDoDia(agora, criadoEm)
  const icone = clima === 'chuva' ? 'chuva' : m.noite ? 'lua' : (clima ?? 'sol')
  return (
    // Três relógios, um na tela (A14): o dia do jogo aqui; a horta e os pedidos, no de verdade.
    <div className="arq-relogio arq-vidro" title={EXPLICACAO_DO_RELOGIO}>
      <Icone nome={icone} tamanho={22} />
      <span>
        <b>{relogio(m)}</b>
        <small>{clima ? `Dia ${m.dia} · ${NOMES_DOS_CLIMAS[clima]}` : `Dia ${m.dia}`}</small>
      </span>
    </div>
  )
}

export function TempoLivre() {
  const restante = useEstado(restanteDeHoje)
  if (restante === null) return null
  return (
    <span className="arq-tempo-livre arq-vidro">
      <Icone nome="ampulheta" tamanho={16} />
      Hoje: {restante} min
    </span>
  )
}

/** De quanto em quanto tempo o "Agora" confere a horta (ela cresce no tempo de verdade). */
const CONFERIR_O_AGORA_MS = 5000

/** O "Agora": até três lembretes do que já está esperando no jogo (`sistemas/hud.ts`). */
export function Agora() {
  const { loja, plataforma, movimento } = useJogo()
  const portaNova = useEstado((s) => s.salvamento.casa.portaNova)
  const necessidades = useEstado((s) => s.salvamento.necessidades)
  const horta = useEstado((s) => s.salvamento.horta)
  const projetos = useEstado((s) => s.salvamento.projetos)
  const dados = useDesafios(lojaDosDesafios(loja, plataforma), (s) => s.dados)
  // Com os primeiros passos andando, a linha deles toma o lugar da do primeiro pedido.
  const passos = useLinhaDosPassos()
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), CONFERIR_O_AGORA_MS)
    return () => clearInterval(t)
  }, [])
  const lista = lembretesDeAgora({
    portaNova,
    necessidades,
    horta,
    agoraMs: agora,
    geladeiraEm: projetos.geladeira?.ganhoEm ?? null,
    desafioDeHoje: dados ? desafioDeHoje(dados).estado : null,
    primeiroPedido:
      passos === null
        ? primeiroPedido({ casa: { portaNova }, horta, projetos }, agora)?.texto
        : null,
  })
  const linha = passos !== null && passos !== 'andando' ? passos : null
  if (lista.length === 0 && !linha) return null
  return (
    <section className="arq-agora arq-vidro" aria-labelledby="arq-agora-titulo">
      <h2 id="arq-agora-titulo">Agora</h2>
      <ul>
        {linha ? (
          <li className="arq-agora-passos">
            <button
              type="button"
              aria-label={`${linha.texto}. Abrir de novo a fala do Zappy`}
              onClick={(e) => {
                e.currentTarget.blur()
                linha.reabrir()
              }}
            >
              <RostoDoZappy />
              <span>{linha.texto}</span>
            </button>
          </li>
        ) : null}
        {lista.slice(0, linha ? 2 : 3).map((l) => {
          const lugares = LUGARES_DOS_LEMBRETES[l.id]
          return (
            <li key={l.id}>
              {lugares ? (
                // Tocar na tarefa leva até ela (o avatar vai sozinho até o objeto dela).
                <button
                  type="button"
                  className="arq-agora-ir"
                  aria-label={`${l.texto}. Ir até lá`}
                  onClick={(e) => {
                    e.currentTarget.blur()
                    movimento.levarAte = lugares
                  }}
                >
                  <span className="arq-agora-marca" aria-hidden="true" />
                  {l.texto}
                </button>
              ) : (
                <>
                  <span className="arq-agora-marca" aria-hidden="true" />
                  {l.texto}
                </>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
