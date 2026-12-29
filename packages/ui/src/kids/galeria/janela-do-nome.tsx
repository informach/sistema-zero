'use client'

import { ArrowLeft, Check, Sparkles } from 'lucide-react'
import { type ReactNode, useMemo, useRef, useState } from 'react'
import { AvisoDeFalha } from '../avisos'
import { Botao } from '../botao'
import { Campo } from '../campo'
import { Janela } from '../janela'
import { QualPasso } from '../passos'
import type { Icone } from '../tipos'
import { type FerramentaDeCriar, frasesDaGaleria } from './assunto'
import { useExploradorHost } from './host'
import { limparNome, nomeEmUso, nomesParecidos, sugestoesDeNome, type TemaDeNome } from './nomes'
import { Dizer } from './partes'

export const NOME_EM_BRANCO = 'Escreva ou escolha um nome.'

/**
 * Dá ou muda o nome de uma criação. Até o Explorador, três sugestões em botões, o campo "Ou do seu
 * jeito" e o Falar (com a permissão da família); do Construtor em diante, a foto e o campo. O nome
 * que já existe ganha o aviso e, até o Explorador, três saídas parecidas.
 */
export function JanelaDoNome({
  ferramenta,
  comSugestoes,
  comCancelar = false,
  titulo,
  frase,
  figura,
  figuraAcima = false,
  tema,
  atual = null,
  primeiros = [],
  usados,
  rotulo = comSugestoes ? 'Ou do seu jeito' : 'Nome',
  ajuda,
  passo,
  aoVoltar,
  botao,
  icone = Check,
  max = 60,
  arrumar = limparNome,
  conferir,
  falhou,
  children,
  onFechar,
  onGuardar,
}: {
  ferramenta: FerramentaDeCriar
  comSugestoes: boolean
  comCancelar?: boolean
  titulo: string
  frase?: ReactNode
  figura?: ReactNode
  /** Na Faísca, a capa fica em cima e o Falar acompanha o campo. */
  figuraAcima?: boolean
  tema: TemaDeNome
  /** O nome de hoje, no "Mudar o nome". Sem ele a criação é nova. */
  atual?: string | null
  /** Sugestões da própria criação, antes das do tema. */
  primeiros?: readonly string[]
  /** Os nomes em uso (o próprio não conta). */
  usados: Iterable<string>
  /** O nome do campo. */
  rotulo?: string
  /** Embaixo do campo: como a ferramenta escreve o nome. */
  ajuda?: string
  /** É o último passo de criar: o de agora e quantos são. */
  passo?: readonly [atual: number, total: number]
  /** O passo anterior, no lugar do "Agora não". */
  aoVoltar?: () => void
  botao: string
  icone?: Icone
  max?: number
  /** Como a ferramenta escreve o nome: o Pinta e o Molda não guardam espaço nem acento. */
  arrumar?: (nome: string, max: number) => string
  /** O que falta para o nome servir. */
  conferir?: (nome: string) => string | null
  /** Não guardou agora: a frase em cima do botão. */
  falhou?: ReactNode
  /** O que mais a pessoa confere antes de criar ("Onde vai ser: No palco"). */
  children?: ReactNode
  onFechar: () => void
  /** Quem chama fecha a janela (ou mostra o que falhou). */
  onGuardar: (nome: string) => void
}) {
  const { falar } = useExploradorHost()
  const outros = useMemo(
    () => [...usados].filter((nome) => !atual || nome !== atual),
    [usados, atual],
  )
  const [giro, setGiro] = useState(0)
  const doTema = useMemo(
    () =>
      comSugestoes
        ? sugestoesDeNome(tema, outros, giro, [...(atual ? [atual] : []), ...primeiros])
        : [],
    [comSugestoes, tema, outros, giro, atual, primeiros],
  )
  const [nome, setNome] = useState(() => atual ?? doTema[0] ?? primeiros[0] ?? '')
  const [erro, setErro] = useState<string | null>(null)
  const [parecidos, setParecidos] = useState<string[] | null>(null)
  const campo = useRef<HTMLInputElement>(null)

  const escolher = (valor: string) => {
    setNome(valor)
    setErro(null)
  }
  const recusar = (motivo: string) => {
    setErro(motivo)
    campo.current?.focus()
  }
  const guardar = () => {
    const limpo = arrumar(nome, max)
    const falta = limpo ? conferir?.(limpo) : NOME_EM_BRANCO
    if (falta) return recusar(falta)
    if (nomeEmUso(limpo, outros)) {
      if (comSugestoes) setParecidos(nomesParecidos(limpo, outros, max))
      return recusar(frasesDaGaleria(ferramenta).repetido)
    }
    onGuardar(limpo)
  }
  const ladoALado = Boolean(atual && comCancelar && !comSugestoes && figura && !figuraAcima)
  return (
    <Janela
      aEsquerda={ladoALado}
      titulo={titulo}
      frase={frase}
      figura={!ladoALado && figura ? <span className="kz-janela__foto">{figura}</span> : undefined}
      figuraEhZappy={false}
      onFechar={onFechar}
      // As sugestões são da plataforma; o que a criança escreveu não vai ao serviço de voz.
      ouvir={
        <Dizer frases={[titulo, comSugestoes && 'Toque num nome ou escreva do seu jeito.', erro]} />
      }
    >
      <form
        className="kz-nome-novo"
        onSubmit={(evento) => {
          evento.preventDefault()
          guardar()
        }}
      >
        {passo ? <QualPasso atual={passo[0]} total={passo[1]} /> : null}
        {comSugestoes && !(atual && erro) ? (
          <fieldset aria-label="Sugestões de nome" className="kz-sugestoes">
            {(parecidos ?? doTema).map((sugestao) => (
              <button
                key={sugestao}
                type="button"
                aria-pressed={sugestao === nome}
                onClick={() => escolher(sugestao)}
              >
                {sugestao}
              </button>
            ))}
            <Botao
              papel="outro"
              icone={Sparkles}
              onClick={() => {
                const proximo = giro + 1
                setGiro(proximo)
                setParecidos(null)
                escolher(sugestoesDeNome(tema, outros, proximo)[0] ?? nome)
              }}
            >
              Sortear outro
            </Botao>
          </fieldset>
        ) : null}
        {ladoALado ? <span className="kz-janela__foto">{figura}</span> : null}
        <Campo
          ref={campo}
          rotulo={rotulo}
          ajuda={ajuda}
          value={nome}
          maxLength={max}
          autoComplete="off"
          enterKeyHint="done"
          erro={erro ?? undefined}
          lado={
            (comSugestoes || figuraAcima) && falar
              ? falar({
                  rotulo: 'Falar o nome',
                  onTexto: (texto) => escolher(limparNome(texto, max)),
                })
              : null
          }
          onChange={(evento) => escolher(evento.target.value)}
        />
        {children}
        {falhou ? <AvisoDeFalha>{falhou}</AvisoDeFalha> : null}
        {atual && comCancelar ? (
          <div className="kz-acoes">
            <Botao papel="terminar" grande icone={icone} type="submit">
              {botao}
            </Botao>
            <Botao papel="outro" grande onClick={onFechar}>
              Agora não
            </Botao>
          </div>
        ) : atual ? (
          <Botao papel="terminar" icone={icone} type="submit" cheio>
            {botao}
          </Botao>
        ) : (
          <div className="kz-acoes">
            <Botao papel="seguir" grande icone={icone} type="submit">
              {botao}
            </Botao>
            <Botao
              papel="outro"
              grande
              icone={aoVoltar ? ArrowLeft : null}
              onClick={aoVoltar ?? onFechar}
            >
              {aoVoltar ? 'Voltar' : 'Agora não'}
            </Botao>
          </div>
        )}
      </form>
    </Janela>
  )
}
