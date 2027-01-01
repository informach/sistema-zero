'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { CircleHelp, Ellipsis, Redo2, TriangleAlert, Undo2 } from 'lucide-react'
import { type ComponentPropsWithoutRef, type MouseEvent, type ReactNode, useState } from 'react'
import { createPortal } from 'react-dom'
import { Botao, BotaoComFigura } from './botao'
import { AvisoDaBarra, BarraDoEditor, BotaoDePainel } from './editor'
import { LARGURA_APERTADA, LARGURA_DO_CELULAR, useLargura } from './largura'
import { useLugarDoFim } from './lugar-do-painel'
import { Opcao, Opcoes } from './painel'
import {
  PAINEIS_DA_FERRAMENTA,
  type PaineisDaBarra,
  PainelDaFerramenta,
} from './painel-da-ferramenta'
import { BotaoDeDesenho, Voltar } from './quadrado'
import { type CorDeFuncao, desde } from './regua'
import { Guardado, Selo } from './selo'
import type { Icone } from './tipos'

/** Um comando da ferramenta, com o desenho na cor da função: "Carinhas". */
export interface ComandoDaBarra {
  id: string
  nome: string
  icone: Icone
  cor: CorDeFuncao
  /** Ainda não há no que mexer. */
  parado?: boolean
  onClick: () => void
}

/** O que o app conta sobre a cópia da conta. */
export interface ContaDaFerramenta {
  tone: 'muted' | 'ok' | 'warn' | 'danger'
  icon: string
  label: string
  text: string
}

export interface AjudaDaFerramenta {
  label: string
  href: string
  /** Abre ao lado, sem sair da tela. */
  onNavigate?: () => void
  open?: boolean
}

interface Volta {
  pode: boolean
  onClick: () => void
}

/** Um botão branco da ferramenta, com desenho e palavra: "Baixar". */
export interface AcaoDaBarra {
  id: string
  nome: string
  icone: Icone
  /** Está à vista agora: "Ver lista". */
  ligada?: boolean
  parada?: boolean
  onClick: () => void
}

/** Abaixo disto os painéis, os Apoios e a ajuda entram em "Mais opções". */
const TABLET = 896
/** O que a barra ocupa sem os painéis (voltar, nome, Carinhas, desfazer, Pronto!) e cada painel. */
const SEM_OS_PAINEIS = 620
const CADA_PAINEL = 74
/** O que as palavras do Realizador ocupam a mais. */
const AS_PALAVRAS = 130

/** Ctrl, Cmd e o botão do meio ficam com o navegador: a ajuda abre em outra aba. */
const cliqueSimples = (e: MouseEvent) =>
  e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey

function EstadoDaCriacao({
  estado,
  conta,
}: {
  estado: 'guardado' | 'guardando' | 'falhou'
  conta?: ContaDaFerramenta | null
}) {
  // A cópia da conta falhou, e a deste computador está guardada: a frase do app conta o que houve.
  if (estado === 'guardado' && conta?.tone === 'danger')
    return (
      <span role="status" aria-live="off" title={conta.text}>
        <Selo tipo="lembrete" icone={TriangleAlert}>
          {conta.label}
        </Selo>
      </span>
    )
  if (estado === 'guardado' && conta?.icon === 'upload')
    return <Guardado naBarra estado="guardando" />
  return (
    <Guardado naBarra estado={estado === 'guardado' && conta?.tone === 'warn' ? 'aqui' : estado} />
  )
}

/** Desfazer, Refazer e Mais opções: só o desenho, ou com a palavra ao lado no Realizador. */
function SoODesenho({
  nome,
  palavra = nome,
  icone,
  palavras,
  ...resto
}: {
  nome: string
  palavra?: string
  icone: Icone
  palavras: boolean
} & Omit<ComponentPropsWithoutRef<'button'>, 'children'>) {
  return palavras ? (
    <BotaoDePainel {...resto} aria-label={nome} icone={icone}>
      {palavra}
    </BotaoDePainel>
  ) : (
    <BotaoDeDesenho {...resto} rotulo={nome} icone={icone} />
  )
}

/**
 * A barra do alto do Pinta, do Molda e do Pensa com uma criação aberta, na ordem das quatro
 * ferramentas. Sem espaço, os botões entram no painel "Mais opções": primeiro os painéis, os Apoios
 * e a ajuda; na barra apertada, também o Refazer. O que é da criação e o último botão vão, no celular, para
 * o `LugarDoFim` da ferramenta; se ela não marcou um, "Carinhas" entra em "Mais opções". No
 * Realizador, com lugar, Desfazer, Refazer e Mais têm a palavra ao lado do desenho.
 */
export function BarraDaFerramenta({
  faixa,
  voltar,
  miniatura,
  nome,
  onMudarNome,
  estado,
  conta,
  comandos = [],
  paineis,
  acoes = [],
  mais: sempreEmMais = [],
  apoios,
  ouvir,
  ajuda,
  desfazer,
  refazer,
  extra,
  fim,
  naoGuardou,
  parada = false,
}: {
  faixa: AgeBand
  /** Dentro da aula não há para onde voltar: entram os Apoios. */
  voltar: { rotulo: string; onClick: () => void; ocupado?: boolean } | null
  miniatura?: ReactNode
  nome: string
  /** O lápis ao lado do nome abre a janela "Mudar o nome". */
  onMudarNome?: () => void
  estado: 'guardado' | 'guardando' | 'falhou'
  conta?: ContaDaFerramenta | null
  /** O que é da criação, junto do nome: "Carinhas". */
  comandos?: readonly ComandoDaBarra[]
  /** Do Construtor em diante: Plano, Versões, Conferir. */
  paineis?: PaineisDaBarra
  /** Ao lado dos painéis, o que faz e não abre nada. Sem espaço, vão para "Mais opções". */
  acoes?: readonly AcaoDaBarra[]
  /** O que mora sempre em "Mais opções": com alguma coisa aqui, o botão não some. */
  mais?: readonly AcaoDaBarra[]
  /** O botão dos Apoios da plataforma, onde a ferramenta não os junta num painel. */
  apoios?: ReactNode
  /** O Ouvir da orientação, dentro da aula. */
  ouvir?: ReactNode
  ajuda?: AjudaDaFerramenta | null
  /** O cenário aberto em pedaços guarda cada gesto e não tem volta. */
  desfazer?: Volta
  /** Na Faísca só há Desfazer. */
  refazer?: Volta
  /** Antes do último botão: "Usar no meu plano". */
  extra?: ReactNode
  /** O último botão: "Pronto!". */
  fim?: { rotulo: string; onClick: () => void; ocupado?: string | false } | null
  /** Sem ele, o que não foi guardado só aparece no selo. */
  naoGuardou?: { frases: readonly [string, string]; ouvir?: ReactNode; tentar: () => void }
  /** Enquanto a criação vai para outro lugar, nada muda aqui. */
  parada?: boolean
}) {
  const [caixa, largura] = useLargura()
  const [mais, setMais] = useState(false)
  const apertada = largura < LARGURA_APERTADA
  const comPalavras = faixa === 'realizador'
  // Cada painel ocupa o lugar dele: com muitos, a barra só cabe inteira numa tela maior.
  const estreita =
    apertada ||
    largura <
      Math.max(
        TABLET,
        SEM_OS_PAINEIS +
          ((paineis?.ids.length ?? 0) + acoes.length) * CADA_PAINEL +
          (comPalavras ? AS_PALAVRAS : 0),
      )
  const palavras = comPalavras && !estreita
  const temMais = estreita || sempreEmMais.length > 0
  const jovem = desde(faixa, 'construtor')
  const lugarDoFim = useLugarDoFim()
  const embaixo = largura < LARGURA_DO_CELULAR ? lugarDoFim : null
  const botoesDaCriacao = comandos.map((comando) => (
    <BotaoComFigura
      key={comando.id}
      icone={comando.icone}
      cor={comando.cor}
      aria-haspopup="dialog"
      disabled={comando.parado || parada}
      onClick={comando.onClick}
    >
      {comando.nome}
    </BotaoComFigura>
  ))
  const ultimo = fim ? (
    <Botao
      papel="terminar"
      ocupado={fim.ocupado}
      disabled={parada || Boolean(fim.ocupado)}
      aria-label={fim.rotulo}
      onClick={fim.onClick}
    >
      {fim.rotulo}
    </Botao>
  ) : null
  const paineisDoTrabalho = paineis?.ids.filter((id) => id !== 'apoios') ?? []
  const comPainelDosApoios = paineis?.ids.includes('apoios')
  const botaoDosApoios =
    paineis && comPainelDosApoios ? (
      <BotaoDeDesenho
        rotulo={PAINEIS_DA_FERRAMENTA.apoios.nome}
        icone={PAINEIS_DA_FERRAMENTA.apoios.icone}
        aria-expanded={paineis.aberto === 'apoios'}
        onClick={() => paineis.trocar('apoios')}
      />
    ) : (
      apoios
    )
  const abrirAjuda = (evento: MouseEvent) => {
    if (!ajuda?.onNavigate || !cliqueSimples(evento)) return
    evento.preventDefault()
    ajuda.onNavigate()
  }
  const depoisDeFechar = (fazer: () => void) => () => {
    setMais(false)
    fazer()
  }
  return (
    <div ref={caixa} className="kz-barra-da-ferramenta" data-palavras={palavras || undefined}>
      <BarraDoEditor
        voltar={
          voltar ? (
            <Voltar
              como="button"
              type="button"
              rotulo={voltar.rotulo}
              disabled={voltar.ocupado || parada}
              aria-busy={voltar.ocupado}
              onClick={voltar.onClick}
            />
          ) : (
            <>
              {estreita ? null : botaoDosApoios}
              {ouvir}
            </>
          )
        }
        miniatura={miniatura}
        nome={nome}
        onAbrirNome={onMudarNome}
        guardado={<EstadoDaCriacao estado={estado} conta={conta} />}
        meio={comandos.length && !apertada ? botoesDaCriacao : undefined}
        fim={embaixo ? null : ultimo}
        aviso={
          estado === 'falhou' && naoGuardou ? (
            <AvisoDaBarra
              estado="falhou"
              titulo={naoGuardou.frases[0]}
              ouvir={naoGuardou.ouvir}
              acao={
                <Botao papel="denovo" onClick={naoGuardou.tentar}>
                  Tentar de novo
                </Botao>
              }
            >
              {naoGuardou.frases[1]}
            </AvisoDaBarra>
          ) : null
        }
      >
        {estreita ? null : (
          <>
            {paineisDoTrabalho.map((id) => (
              <BotaoDePainel
                key={id}
                icone={PAINEIS_DA_FERRAMENTA[id].icone}
                aberto={paineis?.aberto === id}
                onClick={() => paineis?.trocar(id)}
              >
                {PAINEIS_DA_FERRAMENTA[id].nome}
              </BotaoDePainel>
            ))}
            {acoes.map((acao) => (
              <BotaoDePainel
                key={acao.id}
                icone={acao.icone}
                aria-pressed={acao.ligada}
                disabled={acao.parada || parada}
                onClick={acao.onClick}
              >
                {acao.nome}
              </BotaoDePainel>
            ))}
            {voltar ? botaoDosApoios : null}
            {!ajuda ? null : jovem ? (
              <BotaoDeDesenho
                como="a"
                href={ajuda.href}
                rotulo={ajuda.label}
                icone={CircleHelp}
                aria-expanded={ajuda.onNavigate ? Boolean(ajuda.open) : undefined}
                onClick={abrirAjuda}
              />
            ) : (
              <BotaoComFigura
                como="a"
                acao="ajuda"
                href={ajuda.href}
                aria-expanded={ajuda.onNavigate ? Boolean(ajuda.open) : undefined}
                onClick={abrirAjuda}
              >
                {ajuda.label}
              </BotaoComFigura>
            )}
          </>
        )}
        {!desfazer ? null : faixa === 'faisca' && !estreita ? (
          <BotaoComFigura
            acao="desfazer"
            disabled={!desfazer.pode || parada}
            onClick={desfazer.onClick}
          />
        ) : (
          <SoODesenho
            nome="Desfazer"
            icone={Undo2}
            palavras={palavras}
            disabled={!desfazer.pode || parada}
            onClick={desfazer.onClick}
          />
        )}
        {refazer && !apertada ? (
          <SoODesenho
            nome="Refazer"
            icone={Redo2}
            palavras={palavras}
            disabled={!refazer.pode || parada}
            onClick={refazer.onClick}
          />
        ) : null}
        {temMais ? (
          <SoODesenho
            nome="Mais opções"
            palavra="Mais"
            icone={Ellipsis}
            palavras={palavras}
            aria-expanded={mais}
            onClick={() => setMais(!mais)}
          />
        ) : null}
        {extra}
      </BarraDoEditor>
      {embaixo
        ? createPortal(
            <>
              {botoesDaCriacao}
              {ultimo}
            </>,
            embaixo,
          )
        : null}
      {mais && temMais ? (
        <PainelDaFerramenta titulo="Mais opções" onFechar={() => setMais(false)}>
          <Opcoes nome="Nesta criação">
            {apertada && !embaixo
              ? comandos.map((comando) => (
                  <Opcao
                    key={comando.id}
                    icone={comando.icone}
                    nome={comando.nome}
                    disabled={comando.parado || parada}
                    onClick={depoisDeFechar(comando.onClick)}
                  />
                ))
              : null}
            {refazer && apertada ? (
              <Opcao
                icone={Redo2}
                nome="Refazer"
                disabled={!refazer.pode}
                onClick={refazer.onClick}
              />
            ) : null}
            {estreita
              ? paineisDoTrabalho.map((id) => (
                  <Opcao
                    key={id}
                    {...PAINEIS_DA_FERRAMENTA[id]}
                    onClick={depoisDeFechar(() => paineis?.trocar(id))}
                  />
                ))
              : null}
            {[...(estreita ? acoes : []), ...sempreEmMais].map((acao) => (
              <Opcao
                key={acao.id}
                icone={acao.icone}
                nome={acao.nome}
                ligada={acao.ligada}
                disabled={acao.parada || parada}
                onClick={depoisDeFechar(acao.onClick)}
              />
            ))}
          </Opcoes>
          {estreita ? (
            <Opcoes nome="Ajuda e apoios">
              {comPainelDosApoios ? (
                <Opcao
                  {...PAINEIS_DA_FERRAMENTA.apoios}
                  onClick={depoisDeFechar(() => paineis?.trocar('apoios'))}
                />
              ) : (
                apoios
              )}
              {ajuda ? (
                <Opcao
                  icone={CircleHelp}
                  nome={ajuda.label}
                  onClick={depoisDeFechar(
                    ajuda.onNavigate ?? (() => window.location.assign(ajuda.href)),
                  )}
                />
              ) : null}
            </Opcoes>
          ) : null}
        </PainelDaFerramenta>
      ) : null}
    </div>
  )
}
