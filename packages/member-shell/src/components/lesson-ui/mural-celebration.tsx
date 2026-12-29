'use client'

import type { StudioShareResult } from '@sistemazero/studio'
import { FamiliaDaCasa } from '@sistemazero/ui/kids'
import { Image, Link2, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useFaixaDaAtividade } from '../atividade/faixa'
import { Botao, Janela } from '../kids'

/** A capa é local à aula. Só os endereços devolvidos pelo serviço podem ser compartilhados. */
export type PublicacaoDaAula = StudioShareResult & { lessonCover?: string | null }

export function MuralCelebration({
  result,
  onClose,
}: {
  result: PublicacaoDaAula
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const { faisca } = useFaixaDaAtividade()
  // Limpa o timer do "Link copiado!" se a criança fechar a celebração antes dos 2s.
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(copiedTimer.current), [])

  async function copyLink() {
    if (!result.playUrl) return
    try {
      const abs = new URL(result.playUrl, window.location.origin).href
      if (!navigator.clipboard) throw new Error('clipboard indisponível')
      await navigator.clipboard.writeText(abs)
      setCopyFailed(false)
      setCopied(true)
      clearTimeout(copiedTimer.current)
      copiedTimer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard pode falhar (permissão/contexto inseguro) — avisa em vez de morrer no clique.
      setCopyFailed(true)
    }
  }

  const titulo = 'Seu jogo está no Mural!'
  const frase = 'Agora todo mundo pode jogar o que você criou.'
  return (
    <Janela
      largura="larga"
      aEsquerda={false}
      className="kz-mural-da-aula"
      onFechar={onClose}
      titulo={titulo}
      frase={faisca ? undefined : frase}
      ouvir={faisca ? [titulo] : [titulo, frase]}
      pose="celebrating"
      figura={
        faisca ? (
          <FamiliaDaCasa cena="familia" />
        ) : result.lessonCover ? (
          <img className="kz-mural-da-aula__capa" src={result.lessonCover} alt="Capa do seu jogo" />
        ) : undefined
      }
      acoes={(fechar) => (
        <>
          {faisca || !result.playUrl ? (
            <Botao grande papel="seguir" icone={Play} onClick={fechar}>
              Continuar
            </Botao>
          ) : (
            <Botao grande papel="outro" icone={Link2} onClick={() => void copyLink()}>
              {copied ? 'Link copiado!' : 'Copiar link de jogar'}
            </Botao>
          )}
          {result.muralUrl ? (
            <Botao
              grande
              como="a"
              papel="outro"
              icone={Image}
              href={result.muralUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ver no Mural
            </Botao>
          ) : null}
          {!faisca && result.playUrl ? (
            <Botao
              grande
              como="a"
              papel="seguir"
              icone={Play}
              href={result.playUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Jogar meu jogo
            </Botao>
          ) : null}
        </>
      )}
    >
      <span aria-live="polite" className="sr-only">
        {copied ? 'Link copiado!' : ''}
      </span>
      {copyFailed ? (
        <p role="status" className="kz-apoio">
          Não consegui copiar agora. Toque em Jogar meu jogo para abrir o link.
        </p>
      ) : null}
    </Janela>
  )
}
