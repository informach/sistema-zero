'use client'

import type { AssessmentShareLink } from '@sistemazero/core/activity-learning'
import { useEffect, useRef, useState } from 'react'
import { ErroDoLink, type ResumoDoSimulado } from './api-do-realizador'
import type { LeituraEmPartes } from './modelo'
import {
  ESCOLHAS_DA_CALCULADORA,
  type EscolhaDaCalculadora,
  enderecoDoResumo,
  LER_EM_PARTES,
  LINKS_DEMAIS,
  NIVEIS_DO_RESUMO,
  type NivelDoResumo,
  SEM_DESFAZER_AGORA,
  SEM_LINK_AGORA,
  textoDoNivelDoResumo,
  VER_A_FIGURA,
  valeAte,
} from './modelo-realizador'
import { BotaoC, C, CARTA, SOMBRA_BRANCA } from './pecas-construtor'
import { Escolha } from './telas-arquiteto'

/**
 * As peças da casca do Realizador (canvas do simulado do Realizador, `gen-real/sim.py`), por cima
 * das do Visionário: "Ler em partes" (o botão e o painel que cobre a figura), a escolha da
 * calculadora na prova olímpica, "Onde isso aparece" na correção e "Quem vê o seu resumo" com o
 * link para quem acompanha (gerar, copiar, desfazer). A calculadora mora em
 * `calculadora-realizador.tsx`.
 */

/** "Ler em partes" / "Ver a figura": abre e fecha o painel das partes. */
export function BotaoLerEmPartes({
  aberta,
  onClick,
}: Readonly<{ aberta: boolean; onClick: () => void }>) {
  return (
    <button
      type="button"
      aria-pressed={aberta}
      data-ler-em-partes=""
      onClick={onClick}
      className="inline-flex shrink-0 cursor-pointer items-center self-start active:translate-y-[3px]"
      style={{
        minHeight: 44,
        border: 0,
        borderRadius: 12,
        padding: '0 12px',
        fontWeight: 900,
        fontSize: 14,
        whiteSpace: 'nowrap',
        background: aberta ? C.sobre : '#fff',
        color: aberta ? C.acaoEscura : C.acao,
        boxShadow: aberta ? `inset 0 0 0 2px ${C.acao}` : SOMBRA_BRANCA,
      }}
    >
      {aberta ? VER_A_FIGURA : LER_EM_PARTES}
    </button>
  )
}

/**
 * O enunciado em partes: "O que eu sei" (as frases) e "O que pede". `cobre`: por cima da figura
 * (absoluto, rola por dentro); sem figura, no fluxo.
 */
export function PainelLerEmPartes({
  leitura,
  retrato,
  cobre,
}: Readonly<{ leitura: LeituraEmPartes; retrato: boolean; cobre: boolean }>) {
  const fonte = retrato ? 14 : 16
  return (
    <section
      aria-label="O enunciado em partes"
      data-partes=""
      className="flex flex-col"
      style={{
        gap: 6,
        borderRadius: 16,
        background: '#fff',
        boxShadow: `inset 0 0 0 2px ${C.acao}`,
        padding: '12px 14px',
        boxSizing: 'border-box',
        overflowY: 'auto',
        ...(cobre ? { position: 'absolute', inset: 0, zIndex: 2 } : {}),
      }}
    >
      <b
        style={{
          fontSize: 14,
          color: C.acaoEscura,
          textTransform: 'uppercase',
          letterSpacing: '.05em',
        }}
      >
        O que eu sei
      </b>
      <ul className="m-0 flex list-none flex-col p-0" style={{ gap: 4 }}>
        {leitura.sei.map((frase) => (
          <li key={frase} style={{ fontSize: fonte, fontWeight: 700, lineHeight: 1.3 }}>
            {`• ${frase}`}
          </li>
        ))}
      </ul>
      <b
        style={{
          fontSize: 14,
          color: '#8a4b00',
          textTransform: 'uppercase',
          letterSpacing: '.05em',
          marginTop: 4,
        }}
      >
        O que pede
      </b>
      <span style={{ fontSize: fonte, fontWeight: 800, lineHeight: 1.3 }}>{leitura.pede}</span>
    </section>
  )
}

/** A prova olímpica: "Com calculadora" (o padrão) ou "Como na OBMEP, sem calculadora". */
export function EscolhaDaCalculadoraNaProva({
  retrato,
  valor,
  onEscolher,
}: Readonly<{
  retrato: boolean
  valor: EscolhaDaCalculadora
  onEscolher: (valor: EscolhaDaCalculadora) => void
}>) {
  return (
    <>
      <b style={{ fontSize: retrato ? 15 : 17, marginTop: 4 }}>A calculadora</b>
      <div
        role="group"
        aria-label="A calculadora na prova"
        data-escolha-da-calculadora={valor}
        className="flex flex-wrap"
        style={{ gap: 8 }}
      >
        {ESCOLHAS_DA_CALCULADORA.map(([id, nome]) => (
          <Escolha
            key={id}
            rotulo={nome}
            ligado={valor === id}
            onClick={() => onEscolher(id)}
            fonte={retrato ? 14 : 15}
          />
        ))}
      </div>
    </>
  )
}

/** "Onde isso aparece: …" na correção. */
export function OndeAparece({ texto, retrato }: Readonly<{ texto: string; retrato: boolean }>) {
  const fonte = retrato ? 13 : 15
  return (
    <span data-onde-aparece="" style={{ fontSize: fonte, fontWeight: 700, lineHeight: 1.3 }}>
      <b style={{ color: C.verdeEscuro, marginRight: 5 }}>Onde isso aparece:</b>
      {texto}
    </span>
  )
}

type LinkNaTela = Readonly<{
  id: string
  level: AssessmentShareLink['level']
  expiresAt: string
  /** Só o link gerado agora tem o token (o servidor não o devolve de novo). */
  token: string | null
}>

/**
 * "Quem vê o seu resumo": Só você (o padrão: nada é criado), "Um resumo para quem acompanha"
 * (gera um link `scores`) ou "O resumo com o processo" (`process`). O link gerado aparece com a
 * validade, "Copiar" e "Desfazer o link"; voltar a "Só você" desfaz os links vivos. Rede caída: a
 * escolha volta e o aviso aparece. Sem `api`, só a frase do nível.
 */
export function QuemVeOSeuResumo({
  retrato,
  api,
  origem,
  onFala,
  computacao = false,
}: Readonly<{
  retrato: boolean
  api: ResumoDoSimulado | null
  /** A origem do Kids para montar o link (padrão: a da página). */
  origem?: string
  onFala?: (fala: string) => void
  /** A prova de Computação: a frase sem a calculadora e as estimativas. */
  computacao?: boolean
}>) {
  const [links, setLinks] = useState<readonly LinkNaTela[]>([])
  const [nivel, setNivel] = useState<NivelDoResumo>('me')
  const [aviso, setAviso] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const mexeu = useRef(false)
  const montado = useRef(true)
  useEffect(
    () => () => {
      montado.current = false
    },
    [],
  )
  // Os links vivos (sem o token): o mais novo diz o nível.
  useEffect(() => {
    if (!api) return
    let vivo = true
    api
      .links()
      .then((lidos) => {
        if (!vivo || mexeu.current) return
        const ordenados = [...lidos].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        setLinks(
          ordenados.map((l) => ({ id: l.id, level: l.level, expiresAt: l.expiresAt, token: null })),
        )
        setNivel(ordenados[0]?.level ?? 'me')
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [api])
  const base = origem ?? globalThis.location?.origin ?? ''
  const atual = links[0] ?? null

  async function desfazer(lista: readonly LinkNaTela[]) {
    if (!api) return true
    for (const link of lista) await api.desfazerLink(link.id)
    return true
  }
  async function escolher(novo: NivelDoResumo) {
    if (!api || ocupado) return
    mexeu.current = true
    const antes = nivel
    setAviso(null)
    setCopiado(false)
    if (novo === 'me') {
      setNivel('me')
      if (!links.length) return
      setOcupado(true)
      try {
        await desfazer(links)
        if (!montado.current) return
        setLinks([])
        onFala?.('Pronto. O resumo fica só com você.')
      } catch {
        if (!montado.current) return
        setNivel(antes)
        setAviso(SEM_DESFAZER_AGORA)
      } finally {
        if (montado.current) setOcupado(false)
      }
      return
    }
    if (novo === nivel && atual?.token) return
    setNivel(novo)
    setOcupado(true)
    try {
      const criado = await api.criarLink(novo)
      if (!montado.current) return
      setLinks((antes) => [
        { id: criado.id, level: criado.level, expiresAt: criado.expiresAt, token: criado.token },
        ...antes,
      ])
      onFala?.('Link gerado. Ele vale por 30 dias e dá para desfazer antes.')
    } catch (erro) {
      if (!montado.current) return
      setNivel(antes)
      setAviso(
        erro instanceof ErroDoLink && erro.motivo === 'limite' ? LINKS_DEMAIS : SEM_LINK_AGORA,
      )
    } finally {
      if (montado.current) setOcupado(false)
    }
  }
  async function desfazerAtual() {
    if (!atual || !api || ocupado) return
    mexeu.current = true
    setOcupado(true)
    setAviso(null)
    try {
      await desfazer([atual])
      if (!montado.current) return
      const resto = links.slice(1)
      setLinks(resto)
      setNivel(resto[0]?.level ?? 'me')
      setCopiado(false)
      onFala?.('Link desfeito. Quem tinha o link já não vê o resumo.')
    } catch {
      if (montado.current) setAviso(SEM_DESFAZER_AGORA)
    } finally {
      if (montado.current) setOcupado(false)
    }
  }
  const endereco = atual?.token ? enderecoDoResumo(base, atual.token) : null
  return (
    <section
      aria-label="Quem vê o seu resumo"
      data-nivel={nivel}
      className="flex flex-1 flex-col"
      style={{ ...CARTA, alignSelf: 'stretch', gap: 6, padding: retrato ? '8px 12px' : '9px 14px' }}
    >
      <div className="flex flex-wrap items-center" style={{ gap: 6 }}>
        <b style={{ fontSize: retrato ? 14 : 15, marginRight: 4 }}>Quem vê o seu resumo</b>
        {api
          ? NIVEIS_DO_RESUMO.map(([id, nome]) => (
              <Escolha
                key={id}
                rotulo={nome}
                ligado={nivel === id}
                disabled={ocupado}
                onClick={() => void escolher(id)}
                fonte={13}
                altura={44}
              />
            ))
          : null}
      </div>
      <span
        aria-live="polite"
        data-privacidade=""
        style={{ fontSize: retrato ? 12 : 13, fontWeight: 700, color: C.cinza, lineHeight: 1.35 }}
      >
        {textoDoNivelDoResumo(nivel, computacao)}
      </span>
      {atual && nivel !== 'me' ? (
        <div
          data-link=""
          className="flex flex-wrap items-center"
          style={{
            gap: 8,
            borderRadius: 12,
            padding: '6px 8px',
            background: '#f4f7fb',
            boxShadow: `inset 0 0 0 2px ${C.linha}`,
          }}
        >
          {endereco ? (
            <input
              readOnly
              aria-label="O link do resumo"
              value={endereco}
              onFocus={(e) => e.currentTarget.select()}
              style={{
                flex: '1 1 220px',
                minWidth: 0,
                minHeight: 40,
                border: 0,
                borderRadius: 10,
                padding: '0 10px',
                fontSize: 13,
                fontWeight: 700,
                background: '#fff',
                boxShadow: `inset 0 0 0 2px ${C.linha}`,
              }}
            />
          ) : (
            <span style={{ flex: '1 1 220px', fontSize: 13, fontWeight: 800 }}>
              Um link para quem acompanha está ativo.
            </span>
          )}
          <span data-validade="" style={{ fontSize: 13, fontWeight: 800, color: C.cinza }}>
            {valeAte(atual.expiresAt)}
          </span>
          {endereco ? (
            <BotaoC
              tipo="branco"
              altura={44}
              fonte={14}
              onClick={() => {
                void globalThis.navigator?.clipboard
                  ?.writeText(endereco)
                  .then(() => {
                    if (!montado.current) return
                    setCopiado(true)
                    onFala?.('Link copiado.')
                  })
                  .catch(() => undefined)
              }}
            >
              {copiado ? 'Copiado' : 'Copiar'}
            </BotaoC>
          ) : null}
          <BotaoC
            tipo="branco"
            altura={44}
            fonte={14}
            disabled={ocupado}
            onClick={() => void desfazerAtual()}
          >
            Desfazer o link
          </BotaoC>
        </div>
      ) : null}
      {aviso ? (
        <span role="alert" style={{ fontSize: 14, fontWeight: 800, color: C.vermelhoEscuro }}>
          {aviso}
        </span>
      ) : null}
    </section>
  )
}

/** "Depois:" no resultado: a questão aberta (se houver) e "Ver o seu resumo". */
export function DepoisDoResultado({
  retrato,
  questaoAberta,
  resumo,
  onAbrir,
}: Readonly<{
  retrato: boolean
  questaoAberta: string | null
  resumo: string | null
  onAbrir: (href: string) => void
}>) {
  if (!questaoAberta && !resumo) return null
  const link = (href: string, rotulo: string) => (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault()
        onAbrir(href)
      }}
      className="inline-flex items-center active:translate-y-[3px]"
      style={{
        minHeight: 48,
        padding: '0 16px',
        borderRadius: 14,
        background: '#fff',
        color: C.acao,
        textDecoration: 'none',
        fontWeight: 900,
        fontSize: retrato ? 15 : 16,
        boxShadow: `0 0 0 2px ${C.linha}, 0 4px 0 2px ${C.degrau}`,
      }}
    >
      {rotulo}
    </a>
  )
  return (
    <nav
      aria-label="Depois"
      data-depois=""
      className="flex flex-wrap items-center"
      style={{ gap: retrato ? 8 : 12 }}
    >
      <b style={{ fontSize: 16 }}>Depois:</b>
      {questaoAberta ? link(questaoAberta, 'A questão aberta') : null}
      {resumo ? link(resumo, 'Ver o seu resumo') : null}
    </nav>
  )
}
