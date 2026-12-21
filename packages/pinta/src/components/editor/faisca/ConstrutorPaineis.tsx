/**
 * Os painéis da barra do Pinta do Construtor (17/12/2026, prancha 2 do canvas): Apoios, Plano,
 * Versões e Conferir, e a escolha do "Ver no cenário". São cartões por cima da tela (um de cada
 * vez), com "Fechar"; quem guarda o estado é o `FaiscaVectorEditor`.
 */
import { type JSX, type ReactNode, useState } from 'react'
import { COPY } from '../../../core/copy'
import type { PintaVectorVersion, VectorFrame } from '../../../core/project'
import { VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import type { ItemDoPlano } from './construtor'
import { quando } from './construtor'

/** O cartão por cima da tela (um de cada vez), com Fechar e Esc. O Inventor também usa. */
export function Painel({
  rotulo,
  titulo,
  lado,
  onFechar,
  selo,
  children,
}: {
  rotulo: string
  titulo: string
  lado: 'plano' | 'direita' | 'conferir'
  onFechar: () => void
  selo?: ReactNode
  children: ReactNode
}): JSX.Element {
  return (
    <section
      role="dialog"
      aria-label={rotulo}
      className={`pin-construtor-painel pin-construtor-painel--${lado}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onFechar()
      }}
    >
      <div className="pin-construtor-painel__cabeca">
        <b className="pin-construtor-painel__titulo">{titulo}</b>
        {selo}
        <button type="button" className="pin-construtor-mini" onClick={onFechar}>
          {COPY.construtor.fechar}
        </button>
      </div>
      {children}
    </section>
  )
}

export interface Apoio {
  id: 'prever' | 'cenario' | 'seda'
  ligado: boolean
}

export function PainelApoios({
  apoios,
  onTrocar,
  onFechar,
}: {
  apoios: readonly Apoio[]
  onTrocar: (id: Apoio['id']) => void
  onFechar: () => void
}): JSX.Element {
  return (
    <Painel
      rotulo={COPY.construtor.apoios}
      titulo={COPY.construtor.apoios}
      lado="direita"
      onFechar={onFechar}
    >
      {apoios.map((apoio) => {
        const texto = COPY.construtor.apoio[apoio.id]
        return (
          <button
            key={apoio.id}
            type="button"
            role="switch"
            aria-checked={apoio.ligado}
            className="pin-construtor-apoio"
            onClick={() => onTrocar(apoio.id)}
          >
            <span className="pin-construtor-apoio__texto">
              <b>{texto.nome}</b>
              <span>{texto.texto}</span>
            </span>
            <span className="pin-construtor-chave" aria-hidden="true" />
          </button>
        )
      })}
    </Painel>
  )
}

const ETAPAS = [
  { nome: COPY.construtor.etapa.fazer, cor: '#B9C6D9' },
  { nome: COPY.construtor.etapa.fazendo, cor: '#FFC02E' },
  { nome: COPY.construtor.etapa.feito, cor: '#0B7A54' },
] as const

export function PainelPlano({
  itens,
  doPensa,
  onPassar,
  onNovo,
  onFechar,
}: {
  itens: readonly ItemDoPlano[]
  /** As partes vieram da missão do Pensa (sem campo de parte nova). */
  doPensa: boolean
  onPassar: (id: string) => void
  onNovo: (nome: string) => void
  onFechar: () => void
}): JSX.Element {
  const [rascunho, setRascunho] = useState('')
  function adicionar(): void {
    const nome = rascunho.trim()
    if (!nome) return
    onNovo(nome)
    setRascunho('')
  }
  return (
    <Painel
      rotulo={COPY.construtor.planoTitulo}
      titulo={COPY.construtor.planoTitulo}
      lado="plano"
      onFechar={onFechar}
      selo={
        doPensa ? <span className="pin-construtor-selo">{COPY.construtor.planoDoPensa}</span> : null
      }
    >
      <div className="pin-construtor-plano">
        {ETAPAS.map((etapa, index) => {
          const daEtapa = itens.filter((item) => item.etapa === index)
          const proxima = (ETAPAS[(index + 1) % 3]?.nome ?? '').toLowerCase()
          return (
            <div key={etapa.nome} className="pin-construtor-plano__coluna">
              <b className="pin-construtor-plano__titulo">
                <span style={{ background: etapa.cor }} aria-hidden="true" />
                {etapa.nome} · {daEtapa.length}
              </b>
              {daEtapa.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="pin-construtor-plano__item"
                  aria-label={COPY.construtor.passarPara(item.nome, etapa.nome, proxima)}
                  onClick={() => onPassar(item.id)}
                >
                  <b>{item.nome}</b>
                  <span>{COPY.construtor.toqueParaPassar(proxima)}</span>
                </button>
              ))}
            </div>
          )
        })}
      </div>
      {doPensa ? null : (
        <div className="pin-construtor-linha">
          <label className="pin-construtor-campo">
            <span className="sr-only">{COPY.construtor.nomeDaParte}</span>
            <input
              type="text"
              value={rascunho}
              maxLength={40}
              placeholder={itens.length === 0 ? COPY.construtor.planoVazio : undefined}
              onChange={(event) => setRascunho(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') adicionar()
              }}
            />
          </label>
          <button type="button" className="pin-construtor-botao" onClick={adicionar}>
            {COPY.construtor.porNoPlano}
          </button>
        </div>
      )}
      <span className="pin-construtor-dica">{COPY.construtor.planoDica}</span>
    </Painel>
  )
}

/** O primeiro quadro que um retrato de versão mostra (o cenário inteiro, ou o 1º do personagem). */
export function quadroDoRetrato(version: PintaVectorVersion): {
  width: number
  height: number
  shapes: VectorFrame
} {
  const snapshot = version.snapshot
  if (snapshot.kind === 'vector-background')
    return { width: snapshot.width, height: snapshot.height, shapes: snapshot.shapes }
  return {
    width: snapshot.frameWidth,
    height: snapshot.frameHeight,
    shapes: (snapshot.animations[0]?.frames[0] ?? []) as VectorFrame,
  }
}

export function PainelVersoes({
  versoes,
  maximo,
  agora,
  ocupado,
  onGuardar,
  onComparar,
  onVoltar,
  onFazerImagem,
  onBaixarArquivo,
  onFechar,
}: {
  versoes: readonly PintaVectorVersion[]
  maximo: number
  agora: number
  ocupado: boolean
  onGuardar: (nome: string) => boolean
  onComparar: (id: string) => void
  onVoltar: (id: string) => void
  /** "Fazer imagem para mostrar". Sem ele (a aula sem exportar) o botão some. */
  onFazerImagem?: () => void
  /** "Baixar arquivo". Sem ele (a aula sem exportar) o botão some. */
  onBaixarArquivo?: () => void
  onFechar: () => void
}): JSX.Element {
  const [nome, setNome] = useState('')
  function guardar(): void {
    if (onGuardar(nome)) setNome('')
  }
  return (
    <Painel
      rotulo={COPY.construtor.versoes}
      titulo={COPY.construtor.versoes}
      lado="direita"
      onFechar={onFechar}
      selo={
        <span className="pin-construtor-dica">
          {COPY.construtor.versoesConta(versoes.length, maximo)}
        </span>
      }
    >
      {versoes.length === 0 ? (
        <span className="pin-construtor-dica">{COPY.construtor.semVersoes}</span>
      ) : (
        <ul className="pin-construtor-versoes">
          {[...versoes].reverse().map((versao) => (
            <li key={versao.id} className="pin-construtor-versao">
              <span className="pin-construtor-versao__texto">
                <b>{versao.name}</b>
                <span>{quando(versao.createdAt, agora)}</span>
              </span>
              <button
                type="button"
                className="pin-construtor-mini"
                onClick={() => onComparar(versao.id)}
              >
                {COPY.construtor.comparar}
              </button>
              <button
                type="button"
                className="pin-construtor-mini"
                aria-label={COPY.construtor.voltarAVersao(versao.name)}
                onClick={() => onVoltar(versao.id)}
              >
                {COPY.construtor.voltarAEsta}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{COPY.construtor.nomeDaVersao}</span>
          <input
            type="text"
            value={nome}
            maxLength={28}
            onChange={(event) => setNome(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') guardar()
            }}
          />
        </label>
        <button type="button" className="pin-construtor-botao" onClick={guardar}>
          {COPY.construtor.guardarVersao}
        </button>
      </div>
      {onFazerImagem || onBaixarArquivo ? (
        <div className="pin-construtor-divisa" aria-hidden="true" />
      ) : null}
      {onFazerImagem ? (
        <div className="pin-construtor-saida">
          <button
            type="button"
            className="pin-construtor-mini pin-construtor-mini--alto"
            disabled={ocupado}
            aria-busy={ocupado}
            onClick={onFazerImagem}
          >
            {COPY.construtor.fazerImagem}
          </button>
          <span className="pin-construtor-dica">{COPY.construtor.imagemNota}</span>
        </div>
      ) : null}
      {onBaixarArquivo ? (
        <div className="pin-construtor-saida">
          <button
            type="button"
            className="pin-construtor-mini pin-construtor-mini--alto"
            disabled={ocupado}
            aria-busy={ocupado}
            onClick={onBaixarArquivo}
          >
            {COPY.construtor.baixarArquivo}
          </button>
          <span className="pin-construtor-dica">{COPY.construtor.arquivoNota}</span>
        </div>
      ) : null}
    </Painel>
  )
}

/** O retrato de uma versão ao lado da folha, para comparar. */
export function CompararVersao({
  versao,
  onFechar,
}: {
  versao: PintaVectorVersion
  onFechar: () => void
}): JSX.Element {
  const quadro = quadroDoRetrato(versao)
  return (
    <div className="pin-construtor-comparar" data-pin-comparar={versao.id}>
      <figure aria-label={versao.name}>
        <VectorFrameSvg
          width={quadro.width}
          height={quadro.height}
          shapes={quadro.shapes}
          className="pin-construtor-comparar__svg"
        />
      </figure>
      <span className="pin-construtor-linha">
        <b>{versao.name}</b>
        <button type="button" className="pin-construtor-mini" onClick={onFechar}>
          {COPY.construtor.fechar}
        </button>
      </span>
    </div>
  )
}

export interface ItemConferido {
  id: string
  texto: string
  nota: string
  auto: boolean
  feito: boolean
}

export function PainelConferir({
  itens,
  previa,
  podeUsar,
  usando,
  semJogo,
  onMarcar,
  onUsarNoJogo,
  onFechar,
}: {
  itens: readonly ItemConferido[]
  previa: ReactNode
  /** Há para onde levar (desenho de um jogo do Pensa e host com `sendToStudio`). */
  podeUsar: boolean
  usando: boolean
  semJogo: boolean
  onMarcar: (id: string) => void
  onUsarNoJogo: () => void
  onFechar: () => void
}): JSX.Element {
  const feitos = itens.filter((item) => item.feito).length
  const pronto = feitos === itens.length
  return (
    <Painel
      rotulo={COPY.construtor.conferir}
      titulo={COPY.construtor.conferirTitulo}
      lado="conferir"
      onFechar={onFechar}
    >
      {itens.map((item) => (
        // biome-ignore lint/a11y/useSemanticElements: o item inteiro (caixa, frase e nota) é o alvo de 52 px do canvas
        <button
          key={item.id}
          type="button"
          role="checkbox"
          aria-checked={item.feito}
          aria-disabled={item.auto}
          className="pin-construtor-check"
          data-check={item.id}
          onClick={() => onMarcar(item.id)}
        >
          <span className="pin-construtor-check__caixa" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M5 12.5l4.5 4.5L19 7.5"
                stroke="currentColor"
                strokeWidth={3.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="pin-construtor-check__texto">
            <b>{item.texto}</b>
            <span>{item.nota}</span>
          </span>
        </button>
      ))}
      <div className="pin-construtor-previa">
        {previa}
        <span className="pin-construtor-dica">{COPY.construtor.previa}</span>
      </div>
      <div className="pin-construtor-linha">
        <span className="pin-construtor-pronto" data-pronto={pronto ? '' : undefined}>
          {pronto
            ? COPY.construtor.tudoConferido
            : COPY.construtor.faltam(itens.length - feitos, itens.length)}
        </span>
        {pronto && podeUsar ? (
          <button
            type="button"
            className="pin-construtor-botao pin-construtor-botao--verde"
            disabled={usando}
            aria-busy={usando}
            onClick={onUsarNoJogo}
          >
            {COPY.construtor.usarNoJogo}
          </button>
        ) : null}
      </div>
      {semJogo ? <span className="pin-construtor-dica">{COPY.construtor.semJogo}</span> : null}
    </Painel>
  )
}

/** A escolha do que fica de vista: um cenário (no personagem) ou um personagem (no cenário). */
export function EscolherVista({
  titulo,
  vazio,
  opcoes,
  onEscolher,
  onFechar,
}: {
  titulo: string
  vazio: string
  opcoes: ReadonlyArray<{
    id: string
    nome: string
    width: number
    height: number
    shapes: VectorFrame
  }>
  onEscolher: (id: string) => void
  onFechar: () => void
}): JSX.Element {
  return (
    <Painel rotulo={titulo} titulo={titulo} lado="direita" onFechar={onFechar}>
      {opcoes.length === 0 ? (
        <span className="pin-construtor-dica">{vazio}</span>
      ) : (
        <div className="pin-construtor-vistas">
          {opcoes.map((opcao) => (
            <button
              key={opcao.id}
              type="button"
              className="pin-construtor-vista"
              onClick={() => onEscolher(opcao.id)}
            >
              <VectorFrameSvg
                width={opcao.width}
                height={opcao.height}
                shapes={opcao.shapes}
                className="pin-construtor-vista__svg"
              />
              <b>{opcao.nome}</b>
            </button>
          ))}
        </div>
      )}
    </Painel>
  )
}
