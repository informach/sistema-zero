'use client'

import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import {
  AvisoDeFalha,
  Botao,
  Janela,
  type PapelDoBotao,
  usePecasDoKids,
} from '@sistemazero/ui/kids'
import { Spinner } from '@sistemazero/ui/spinner'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { ZappyOuvirButton } from '../zappy-ouvir-button'

/**
 * Uma decisão dentro da aula (enviar, recomeçar, trazer a outra versão): a `Janela` do design system
 * no Kids, e o diálogo da casa no Família e na Escola. Quem chama só a monta enquanto está aberta.
 */
export function Pergunta({
  titulo,
  frases,
  lidas = [titulo, ...frases],
  acao,
  nao,
  outra,
  onFechar,
  falha,
  figura,
  larga = false,
  aEsquerda,
  children,
}: {
  titulo: string
  frases: readonly string[]
  /** O que o Ouvir lê. Só frases da plataforma: nada do que a criança escreveu. */
  lidas?: readonly string[]
  acao: {
    rotulo: string
    icone?: LucideIcon
    /** No Kids: amarelo segue, azul envia o projeto ou começa de novo. */
    papel?: PapelDoBotao
    /** Enquanto faz: "Trazendo". */
    fazendo?: string | false
    parada?: boolean
    onClick: () => void
  }
  /** A outra escolha. `null` tira o botão (resta o X). */
  nao?: string | null
  /** Mais uma saída, no Kids: "Chamar um adulto". */
  outra?: ReactNode
  onFechar: () => void
  falha?: string | null
  figura?: ReactNode
  /** Duas colunas ou formulário. */
  larga?: boolean
  aEsquerda?: boolean
  children?: ReactNode
}) {
  const kids = usePecasDoKids()
  const frase = frases.join(' ')
  const fazendo = Boolean(acao.fazendo)
  if (kids)
    return (
      <Janela
        titulo={titulo}
        frase={frase}
        figura={figura}
        figuraEhZappy={false}
        ouvir={<ZappyOuvirButton compacto textos={lidas} />}
        largura={larga ? 'larga' : 'comum'}
        aEsquerda={aEsquerda}
        presa={fazendo}
        onFechar={onFechar}
        acoes={(fechar) => (
          <>
            <Botao
              papel={acao.papel ?? 'seguir'}
              icone={acao.icone}
              grande
              ocupado={acao.fazendo}
              disabled={acao.parada}
              onClick={acao.onClick}
            >
              {acao.rotulo}
            </Botao>
            {outra}
            {nao === null ? null : (
              <Botao papel="outro" grande disabled={fazendo} onClick={fechar}>
                {nao ?? 'Agora não'}
              </Botao>
            )}
          </>
        )}
      >
        {children}
        {falha ? <AvisoDeFalha>{falha}</AvisoDeFalha> : null}
      </Janela>
    )
  const Icone = acao.icone
  return (
    <Dialog
      open
      onClose={onFechar}
      title={titulo}
      footer={
        <>
          {nao === null ? null : (
            <Button variant="outline" size="sm" onClick={onFechar} disabled={fazendo}>
              {nao ?? 'Cancelar'}
            </Button>
          )}
          <Button size="sm" onClick={acao.onClick} disabled={fazendo || acao.parada}>
            {fazendo ? <Spinner /> : Icone ? <Icone className="size-4" /> : null}
            {acao.rotulo}
          </Button>
        </>
      }
    >
      <p className="text-sm text-muted-foreground">{frase}</p>
      {children}
      {falha ? <p className="mt-2 text-sm text-destructive">{falha}</p> : null}
    </Dialog>
  )
}
