'use client'

import type { HelpTutorialEntry } from '@sistemazero/core/help'
import {
  Balao,
  Bolinhas,
  Botao,
  BotaoDeAbertura,
  Cartao,
  Grade,
  Ladrilho,
  Numero,
  Recado,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft, Info, Play, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useState } from 'react'
import { cn } from '@/lib/cn'
import { HELP_TOOL_INFO } from '@/lib/help-collections'
import { AltoDaPagina, type Volta } from '../moldura/alto-da-pagina'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { Parte } from '../moldura/parte'
import { COMO_FAZER } from './enderecos'
import { Explicacoes } from './explicacoes'
import { AindaTemDuvida } from './falar-com-a-equipe'
import type { SobreAFerramenta } from './ferramenta'

export interface PassoDaAjuda {
  id: string
  titulo: string
  corpo?: ReactNode
  /** O texto corrido do passo, para o Ouvir. */
  fala: string
  figura: { src: string; alt: string } | null
}

/**
 * Uma explicação, nas sete faixas. Na Faísca, um passo por tela; no Explorador, todos à vista, cada
 * um com figura, número e Ouvir; do Construtor em diante, os passos ao lado do vídeo.
 */
export function Explicacao({
  titulo,
  resumo,
  voltar,
  ferramenta,
  passos,
  video,
  vejaTambem = [],
}: {
  titulo: string
  resumo: string
  voltar: Volta | null
  ferramenta: SobreAFerramenta | null
  passos: readonly PassoDaAjuda[]
  video?: ReactNode
  vejaTambem?: readonly HelpTutorialEntry[]
}) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const comFiguras = crianca || passos.some(({ figura }) => figura)
  return (
    <>
      <AltoDaPagina titulo={titulo} frase={resumo} fala={[titulo, resumo]} voltar={voltar} />
      {ferramenta && !ferramenta.abre ? <AvisoDaFerramenta {...ferramenta} /> : null}
      {faixa === 'faisca' ? (
        <>
          {video ? <Cartao>{video}</Cartao> : null}
          <UmPassoPorVez passos={passos} ferramenta={ferramenta} />
        </>
      ) : comFiguras ? (
        <>
          {video ? <Cartao>{video}</Cartao> : null}
          <PassosComFigura passos={passos} />
          <AbrirAFerramenta ferramenta={ferramenta} className="self-center max-sm:w-full" />
        </>
      ) : (
        <div className={cn('grid gap-(--fx-vao)', video && 'lg:grid-cols-[1.35fr_1fr]')}>
          {video ? <Cartao className="grid content-center">{video}</Cartao> : null}
          <OsPassos passos={passos}>
            <AbrirAFerramenta ferramenta={ferramenta} />
          </OsPassos>
        </div>
      )}
      {vejaTambem.length ? (
        <Parte
          id="ajuda-veja-tambem"
          titulo="Veja também"
          ouvir={crianca ? ['Veja também.'] : null}
        >
          <Explicacoes itens={vejaTambem} />
        </Parte>
      ) : null}
      {faixa === 'faisca' ? null : <AindaTemDuvida />}
    </>
  )
}

/** A ferramenta ainda não abre para esta pessoa: diz o que acontece e deixa ler. */
function AvisoDaFerramenta({ oQueHouve, frase }: { oQueHouve: string; frase: string }) {
  const crianca = useCrianca()
  return (
    <Cartao role="note" className="flex items-center gap-[calc(var(--fx-vao)*.55)]">
      <Ladrilho icone={Info} cor="noite" />
      <p className="m-0 min-w-0 flex-1">
        <b>{oQueHouve}</b> {frase}
      </p>
      {crianca ? (
        <ZappyOuvirButton textos={[oQueHouve, frase]} rotulo="Ouvir o aviso" compacto />
      ) : null}
    </Cartao>
  )
}

function AbrirAFerramenta({
  ferramenta,
  className,
}: {
  ferramenta: SobreAFerramenta | null
  className?: string
}) {
  const faisca = useFaixa() === 'faisca'
  if (!ferramenta?.abre) return null
  const { label, href, icone, convite } = HELP_TOOL_INFO[ferramenta.tool]
  return (
    <Botao
      como={Link}
      papel="seguir"
      icone={icone}
      href={href}
      prefetch={false}
      className={className}
    >
      {faisca ? convite : `Abrir o ${label}`}
    </Botao>
  )
}

/** Do Construtor em diante, sem figura nos passos: a lista inteira num cartão, ao lado do vídeo. */
function OsPassos({ passos, children }: { passos: readonly PassoDaAjuda[]; children: ReactNode }) {
  return (
    <Cartao
      como="section"
      aria-labelledby="ajuda-passos"
      className="flex flex-col justify-center gap-[calc(var(--fx-vao)*.9)]"
    >
      <h2 id="ajuda-passos" className="kz-secao m-0">
        Os passos
      </h2>
      <ol className="m-0 flex list-none flex-col gap-[calc(var(--fx-vao)*.7)] p-0">
        {passos.map((passo, indice) => (
          <li key={passo.id} id={`passo-${indice + 1}`} className="flex items-start gap-[0.8em]">
            <Numero numero={indice + 1} />
            <TextoDoPasso passo={passo} numero={indice + 1} nivel="h3" />
          </li>
        ))}
      </ol>
      {children}
    </Cartao>
  )
}

/** Todos os passos à vista, cada um com a figura dele em cima. */
function PassosComFigura({ passos }: { passos: readonly PassoDaAjuda[] }) {
  const crianca = useCrianca()
  return (
    <section aria-label="Os passos">
      {/* Do Construtor em diante a figura costuma ser a foto de uma tela: precisa de mais largura. */}
      <Grade colunas={crianca ? 3 : 2}>
        {passos.map((passo, indice) => (
          <Cartao
            key={passo.id}
            como="li"
            solto
            id={`passo-${indice + 1}`}
            className="flex min-w-0 flex-col gap-[calc(var(--fx-vao)*.5)] p-[calc(var(--fx-vao)*.45)]"
          >
            <FiguraDoPasso passo={passo} />
            <div className="flex items-start gap-[0.7em] px-[0.2em] pb-[0.2em]">
              <Numero numero={indice + 1} />
              <TextoDoPasso passo={passo} numero={indice + 1} nivel="h2" />
              {crianca ? (
                <ZappyOuvirButton
                  textos={falaDoPasso(passo)}
                  rotulo={`Ouvir o passo ${indice + 1}`}
                  compacto
                />
              ) : null}
            </div>
          </Cartao>
        ))}
      </Grade>
    </section>
  )
}

function FiguraDoPasso({ passo, className }: { passo: PassoDaAjuda; className?: string }) {
  if (!passo.figura) return null
  return (
    <img
      src={passo.figura.src}
      alt={passo.figura.alt}
      loading="lazy"
      className={cn(
        'aspect-[16/10] w-full rounded-[calc(var(--fx-raio-carta)*.7)] bg-(--sz-ground-alt) object-contain',
        className,
      )}
    />
  )
}

const falaDoPasso = ({ titulo, fala }: PassoDaAjuda) => [titulo, fala].filter(Boolean)

function TextoDoPasso({
  passo,
  numero,
  nivel: Titulo,
}: {
  passo: PassoDaAjuda
  numero: number
  nivel: 'h2' | 'h3'
}) {
  return (
    <div className="min-w-0 flex-1 pt-[0.3em]">
      <Titulo className={cn('m-0', passo.corpo ? 'kz-nome' : 'kz-texto')}>
        <span className="sr-only">Passo {numero}: </span>
        {passo.titulo}
      </Titulo>
      {passo.corpo ? <div className="lesson-prose mt-1">{passo.corpo}</div> : null}
    </div>
  )
}

/** A Faísca: um passo por tela, com a figura e a frase do Zappy. No fim, a vez da criança. */
function UmPassoPorVez({
  passos,
  ferramenta,
}: {
  passos: readonly PassoDaAjuda[]
  ferramenta: SobreAFerramenta | null
}) {
  const [indice, setIndice] = useState(0)
  const passo = passos[indice]
  if (!passo) {
    const titulo = 'Agora é com você!'
    return (
      <Recado
        titulo={titulo}
        pose="celebrating"
        ouvir={[titulo]}
        acoes={
          <>
            <AbrirAFerramenta ferramenta={ferramenta} />
            <Botao
              papel="outro"
              icone={RotateCcw}
              como={BotaoDeAbertura}
              onAbrir={() => setIndice(0)}
            >
              Ver de novo
            </Botao>
            {ferramenta?.abre ? null : (
              <Botao como={Link} papel="outro" icone={ArrowLeft} href={COMO_FAZER} prefetch={false}>
                Ver outra
              </Botao>
            )}
          </>
        }
      />
    )
  }
  return (
    <Cartao
      como="section"
      aria-label={`Passo ${indice + 1} de ${passos.length}`}
      className="kz-passo-guiado flex flex-col items-center gap-(--fx-vao)"
    >
      <FiguraDoPasso passo={passo} className="max-w-175" />
      <div aria-live="polite" className="w-full max-w-225">
        <Balao pose="speaking" largo ouvir={falaDoPasso(passo)}>
          {passo.titulo}
          {passo.fala ? <span className="kz-apoio mt-1 block">{passo.fala}</span> : null}
        </Balao>
      </div>
      {passos.length > 1 ? (
        <Bolinhas
          menor
          feitas={indice}
          total={passos.length}
          rotulo={`Passo ${indice + 1} de ${passos.length}`}
        />
      ) : null}
      <div className="kz-acoes">
        {indice > 0 ? (
          <Botao
            papel="outro"
            icone={ArrowLeft}
            grande
            como={BotaoDeAbertura}
            onAbrir={() => setIndice(indice - 1)}
          >
            Voltar
          </Botao>
        ) : null}
        <Botao
          papel="seguir"
          icone={Play}
          grande
          como={BotaoDeAbertura}
          onAbrir={() => setIndice(indice + 1)}
        >
          Próximo
        </Botao>
      </div>
    </Cartao>
  )
}
