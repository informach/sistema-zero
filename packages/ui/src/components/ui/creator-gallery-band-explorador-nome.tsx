'use client'

import { Check, Lightbulb, type LucideIcon, Sparkles } from 'lucide-react'
import { type ReactNode, useId, useMemo, useRef, useState } from 'react'
import { corDoExplorador, GALERIA_DO_EXPLORADOR, Janela } from './creator-gallery-band-explorador'
import { useExploradorHost } from './creator-gallery-band-host'
import {
  type FerramentaDoExplorador,
  limparNome,
  nomeEmUso,
  nomesParecidos,
  sugestoesDeNome,
  type TemaDeNome,
} from './creator-gallery-band-nomes'

export const NOME_EM_BRANCO = 'Escreva ou escolha um nome.'

/**
 * A janela do nome (24/12/2026): três sugestões em botões, o campo "Ou do seu jeito" e o Falar (só
 * com a permissão da família). Serve ao nome de uma criação nova e ao "Mudar o nome". O nome que já
 * existe ganha o aviso e três saídas parecidas.
 */
export function JanelaDoNome({
  ferramenta,
  titulo,
  figura,
  tema,
  atual = null,
  primeiros = [],
  usados,
  botao,
  icone: Icone = Check,
  max = 60,
  largura = 'm',
  children,
  aoFechar,
  aoGuardar,
}: {
  ferramenta: FerramentaDoExplorador
  titulo: string
  figura: ReactNode
  tema: TemaDeNome
  /** O nome de hoje, no "Mudar o nome". */
  atual?: string | null
  /** Sugestões da própria criação, antes das do tema. */
  primeiros?: readonly string[]
  /** Os nomes em uso (o próprio não conta). */
  usados: Iterable<string>
  botao: string
  icone?: LucideIcon
  max?: number
  largura?: 'm' | 'g'
  /** O que mais a criança confere antes de criar ("Onde vai ser: No palco"). */
  children?: ReactNode
  aoFechar: () => void
  /** Quem chama fecha a janela (ou troca pela de falha). */
  aoGuardar: (nome: string) => void
}) {
  const { falar } = useExploradorHost()
  const textos = GALERIA_DO_EXPLORADOR[ferramenta]
  const outros = useMemo(
    () => [...usados].filter((nome) => !atual || nome !== atual),
    [usados, atual],
  )
  const [giro, setGiro] = useState(0)
  const doTema = useMemo(
    () => sugestoesDeNome(tema, outros, giro, [...(atual ? [atual] : []), ...primeiros]),
    [tema, outros, giro, atual, primeiros],
  )
  const [nome, setNome] = useState(() => atual ?? doTema[0] ?? '')
  const [erro, setErro] = useState<string | null>(null)
  const [parecidos, setParecidos] = useState<string[] | null>(null)
  const campoId = useId()
  const erroId = useId()
  const campo = useRef<HTMLInputElement>(null)
  const sugestoes = parecidos ?? doTema

  const escolher = (valor: string) => {
    setNome(valor)
    setErro(null)
  }
  const guardar = () => {
    const limpo = limparNome(nome, max)
    if (!limpo) {
      setErro(NOME_EM_BRANCO)
      campo.current?.focus()
      return
    }
    if (nomeEmUso(limpo, outros)) {
      setErro(textos.repetido)
      setParecidos(nomesParecidos(limpo, outros, max))
      campo.current?.focus()
      return
    }
    aoGuardar(limpo)
  }
  return (
    <Janela
      titulo={titulo}
      figura={figura}
      largura={largura}
      aoFechar={aoFechar}
      // As sugestões são da plataforma; o que a criança escreveu não vai ao serviço de voz.
      fala={[titulo, 'Toque num nome ou escreva do seu jeito.', erro]}
    >
      <form
        className="xg-nome"
        onSubmit={(event) => {
          event.preventDefault()
          guardar()
        }}
      >
        <fieldset className="xg-sugestoes">
          <legend className="sr-only">Sugestões de nome</legend>
          {sugestoes.map((sugestao) => (
            <button
              key={sugestao}
              type="button"
              className="xg-sugestao"
              aria-pressed={sugestao === nome}
              onClick={() => escolher(sugestao)}
            >
              {sugestao}
            </button>
          ))}
          <button
            type="button"
            className="xg-sugestao xg-sugestao--sortear"
            onClick={() => {
              const proximo = giro + 1
              setGiro(proximo)
              setParecidos(null)
              escolher(sugestoesDeNome(tema, outros, proximo)[0] ?? nome)
            }}
          >
            <Sparkles className="size-6" strokeWidth={2.6} aria-hidden />
            Sortear outro
          </button>
        </fieldset>
        <label htmlFor={campoId} className="xg-rotulo">
          Ou do seu jeito
        </label>
        <div className="xg-campo">
          <input
            ref={campo}
            id={campoId}
            value={nome}
            maxLength={max}
            autoComplete="off"
            enterKeyHint="done"
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? erroId : undefined}
            onChange={(event) => escolher(event.target.value)}
          />
          {falar ? (
            <span className="xg-falar">
              {falar({
                rotulo: 'Falar o nome',
                onTexto: (texto) => escolher(limparNome(texto, max)),
              })}
            </span>
          ) : null}
        </div>
        {erro ? (
          <p id={erroId} role="alert" className="xg-erro">
            <Lightbulb className="size-7" strokeWidth={2.6} aria-hidden />
            {erro}
          </p>
        ) : null}
        {children}
        <button
          type="submit"
          className="fx-botao fx-botao--ex fx-botao--g xg-botao xg-botao--cheio"
          style={corDoExplorador(textos.cor)}
        >
          <Icone className="size-6" strokeWidth={2.8} aria-hidden />
          <span>{botao}</span>
        </button>
      </form>
    </Janela>
  )
}
