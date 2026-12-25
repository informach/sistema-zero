'use client'

import {
  type HelpCollectionTone,
  type HelpCollectionView,
  type HelpTutorialEntry,
  searchHelpTutorials,
} from '@sistemazero/core/help'
import { BotaoDoExplorador } from '@sistemazero/member-shell/components/cosmetics/explorador/pecas'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ChevronDown, HandHeart, Layers, Mail, Play, Search, X } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useId, useMemo, useState } from 'react'
import { AltoDaPagina, type Volta } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { assuntosDaAjuda, tomDoTutorial, tutoriaisDoInicio } from '@/lib/ajuda-explorador'
import { cn } from '@/lib/cn'
import { HELP_COLLECTION_ICON } from '@/lib/help-collections'
import { corDa, type FaiscaParte } from '../../faisca/faisca-parts'
import { ChamarAdulto } from '../../moldura/chamar-adulto'
import { ToolArt } from '../../tool-art'
import { ExploradorRecado, ExploradorSecao, Ladrilho, OuvirRedondo } from '../pagina'

const COR: Record<HelpCollectionTone, FaiscaParte> = {
  marca: 'inicio',
  estudio: 'estudio',
  pinta: 'pinta',
  pensa: 'espaco',
  molda: 'molda',
}
const VISIVEIS = 6
const enderecoDe = (slug: string) => `/como-fazer/${encodeURIComponent(slug)}`

/**
 * Me ajuda (prancha Ajuda): gente primeiro (um adulto de casa ou a equipe), depois os assuntos com
 * figura, três exemplos e, no fim, o Procurar, porque digitar ainda é difícil aos 7 anos.
 */
export function Ajuda({
  titulo,
  collections,
  tutorials,
}: {
  titulo: string
  collections: HelpCollectionView[]
  tutorials: HelpTutorialEntry[]
}) {
  const [busca, setBusca] = useState('')
  const idDaBusca = useId()
  const procurando = busca.trim().length >= 2
  const achados = useMemo(
    () => (procurando ? searchHelpTutorials(tutorials, busca, 9) : []),
    [busca, procurando, tutorials],
  )
  const assuntos = assuntosDaAjuda(collections)
  const exemplos = tutoriaisDoInicio(tutorials, collections)

  const procurar = (
    <section
      aria-label="Procurar"
      className="fx-carta flex flex-wrap items-center gap-3.5 px-4 py-4 md:px-5"
    >
      <label
        htmlFor={idDaBusca}
        className="flex min-h-15 min-w-0 flex-1 basis-60 items-center gap-3 rounded-[1.125rem] bg-(--sz-surface-2) px-5"
      >
        <Search className="size-7 shrink-0" strokeWidth={2.8} aria-hidden />
        <span className="sr-only">Procurar na ajuda</span>
        <input
          id={idDaBusca}
          type="search"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
          placeholder="Procurar"
          autoComplete="off"
          enterKeyHint="search"
          className="min-h-13 w-full min-w-0 bg-transparent font-extrabold text-(--sz-ink) text-xl placeholder:text-(--sz-ink-muted) focus-visible:outline-3 focus-visible:outline-(--sz-action) focus-visible:outline-offset-4"
        />
      </label>
      {busca ? (
        <BotaoDoExplorador icone={X} onClick={() => setBusca('')}>
          Limpar
        </BotaoDoExplorador>
      ) : null}
    </section>
  )

  return (
    <>
      <AltoDaPagina
        titulo={titulo}
        fala={[titulo, 'Escolha quem pode ajudar ou toque em um assunto.']}
      />
      {procurando ? (
        <>
          {procurar}
          <p role="status" className="sr-only">
            {achados.length === 1 ? '1 resposta' : `${achados.length} respostas`}
          </p>
          {achados.length ? (
            <Tutoriais rotulo="O que encontramos" itens={achados.map(({ entry }) => entry)} todos />
          ) : (
            <ExploradorRecado
              id="busca-vazia"
              pose="thinking"
              titulo="Não achei essa resposta."
              texto="Tente outra palavra ou pergunte para a equipe."
            >
              <Link
                href="/recados"
                prefetch={false}
                className="fx-botao fx-botao--ex"
                style={corDa('inicio')}
              >
                <Mail className="size-6" strokeWidth={2.6} aria-hidden />
                Perguntar para a equipe
              </Link>
              <BotaoDoExplorador icone={Layers} onClick={() => setBusca('')}>
                Ver os assuntos
              </BotaoDoExplorador>
            </ExploradorRecado>
          )}
        </>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 md:gap-5.5">
            <ChamarAdulto
              gatilho={(abrir) => (
                <button
                  type="button"
                  onClick={abrir}
                  className="fx-hero flex items-center gap-5 px-5 py-5 text-left md:px-7 md:py-6"
                  style={corDa('rosa')}
                >
                  <Gente
                    icone={HandHeart}
                    titulo="Chamar um adulto"
                    frase="Alguém da sua família vem ver"
                  />
                </button>
              )}
            />
            <Link
              href="/recados"
              prefetch={false}
              className="fx-hero flex items-center gap-5 px-5 py-5 md:px-7 md:py-6"
              style={corDa('criar')}
            >
              <Gente
                icone={Mail}
                titulo="Falar com a equipe"
                frase="Você conta, a gente responde"
              />
            </Link>
          </div>
          {assuntos.length ? (
            <ExploradorSecao
              id="ajuda-assuntos"
              titulo="Sobre o que é?"
              aoLado={<OuvirRedondo textos={['Sobre o que é?', 'Toque em um assunto.']} />}
            >
              <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 sm:grid-cols-3 xl:grid-cols-6">
                {assuntos.map((assunto) => (
                  <li key={assunto.slug}>
                    <Link
                      href={`/como-fazer/colecao/${encodeURIComponent(assunto.slug)}`}
                      prefetch={false}
                      className="fx-carta flex h-full flex-col items-center gap-3.5 px-3 py-5.5 text-center"
                    >
                      <Ladrilho
                        icone={HELP_COLLECTION_ICON[assunto.icone] ?? HELP_COLLECTION_ICON.book}
                        cor={COR[assunto.tom] ?? 'inicio'}
                        className="size-18.5"
                      />
                      <span className="sz-display text-xl leading-tight md:text-[1.4375rem]">
                        {assunto.titulo}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </ExploradorSecao>
          ) : null}
          {exemplos.length ? (
            <ExploradorSecao id="ajuda-exemplos" titulo="Veja como se faz">
              <Tutoriais rotulo="Veja como se faz" itens={exemplos} todos />
            </ExploradorSecao>
          ) : null}
          {tutorials.length ? procurar : null}
        </>
      )}
    </>
  )
}

function Gente({
  icone: Icone,
  titulo,
  frase,
}: {
  icone: typeof Mail
  titulo: string
  frase: string
}) {
  return (
    <>
      <span
        aria-hidden
        className="grid size-16 shrink-0 place-items-center rounded-[1.375rem] bg-white text-(--fx-cor) md:size-18.5"
      >
        <Icone className="size-[54%]" strokeWidth={2.4} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="sz-display block text-2xl leading-tight md:text-[2rem]">{titulo}</span>
        <span className="block font-extrabold text-lg">{frase}</span>
      </span>
    </>
  )
}

/** Um assunto da ajuda (prancha AjudaAssunto): os exemplos dele, seis de cada vez. */
export function AssuntoDaAjuda({
  titulo,
  tutorials,
}: {
  titulo: string
  tutorials: HelpTutorialEntry[]
}) {
  return (
    <>
      <AltoDaPagina
        titulo={titulo}
        fala={[titulo, 'Toque no que você quer fazer.']}
        voltar={voltarPara('/como-fazer', 'Me ajuda')}
      />
      {tutorials.length ? (
        <Tutoriais rotulo={titulo} itens={tutorials} />
      ) : (
        <ExploradorRecado
          id="assunto-vazio"
          titulo="Ainda não tem exemplo aqui."
          texto="Escolha outro assunto ou pergunte para a equipe."
        >
          <Link
            href="/como-fazer"
            prefetch={false}
            className="fx-botao fx-botao--ex fx-botao--amarelo"
          >
            <Layers className="size-6" strokeWidth={2.6} aria-hidden />
            Ver os assuntos
          </Link>
        </ExploradorRecado>
      )}
    </>
  )
}

function Tutoriais({
  rotulo,
  itens,
  todos = false,
}: {
  rotulo: string
  itens: readonly HelpTutorialEntry[]
  todos?: boolean
}) {
  const [quantos, setQuantos] = useState(todos ? itens.length : VISIVEIS)
  const mostrados = todos ? itens : itens.slice(0, quantos)
  const faltam = itens.length - mostrados.length
  return (
    <>
      <ul
        aria-label={rotulo}
        className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 md:gap-5.5 xl:grid-cols-3"
      >
        {mostrados.map((item) => {
          const tom = tomDoTutorial(item.toolRef)
          return (
            <li key={item.id} className="fx-carta flex min-w-0 flex-col p-2.5">
              <Link href={enderecoDe(item.slug)} prefetch={false} className="block">
                <span
                  aria-hidden
                  className={cn(
                    'relative grid aspect-video place-items-center overflow-hidden rounded-[1.125rem]',
                    'bg-[color-mix(in_oklab,var(--fx-cor)_18%,white)]',
                  )}
                  style={corDa(COR[tom])}
                >
                  {item.toolRef ? (
                    <ToolArt tool={item.toolRef} className="h-3/5" />
                  ) : (
                    <Ladrilho
                      icone={HELP_COLLECTION_ICON.compass}
                      cor="inicio"
                      className="size-20"
                    />
                  )}
                  <span className="absolute right-3 bottom-3 grid size-13 place-items-center rounded-full bg-(--sz-yellow) text-[#0f1a33] shadow-[0_5px_0_#b98100]">
                    <Play className="size-1/2" strokeWidth={2.8} />
                  </span>
                </span>
                <span className="sr-only">Abrir: {item.title}</span>
              </Link>
              <div className="flex flex-1 items-center gap-3 px-1.5 pt-3.5 pb-1.5">
                <h3 className="sz-display m-0 min-w-0 flex-1 text-[1.375rem] leading-tight">
                  <Link href={enderecoDe(item.slug)} prefetch={false} tabIndex={-1}>
                    {item.title}
                  </Link>
                </h3>
                <OuvirRedondo textos={[item.title]} rotulo={`Ouvir: ${item.title}`} />
              </div>
            </li>
          )
        })}
      </ul>
      {faltam > 0 ? (
        <div className="flex justify-center">
          <BotaoDoExplorador icone={ChevronDown} onClick={() => setQuantos((n) => n + VISIVEIS)}>
            Ver mais {Math.min(faltam, VISIVEIS)}
          </BotaoDoExplorador>
        </div>
      ) : null}
    </>
  )
}

export interface PassoDaAjuda {
  id: string
  titulo: string
  corpo: ReactNode
  /** O texto corrido do passo, para o Ouvir. */
  fala: string
  figura: { src: string; alt: string } | null
}

/** Um exemplo em passos (prancha AjudaPasso): um quadro por passo, com figura, número e Ouvir. */
export function PassosDaAjuda({
  titulo,
  resumo,
  voltar,
  tool,
  passos,
  video,
  aviso,
  vejaTambem,
}: {
  titulo: string
  resumo: string
  voltar: Volta | null
  tool: HelpTutorialEntry['toolRef']
  passos: readonly PassoDaAjuda[]
  video?: ReactNode
  aviso?: ReactNode
  vejaTambem: readonly { slug: string; label: string; href: string }[]
}) {
  const cor = COR[tomDoTutorial(tool)]
  return (
    <>
      <AltoDaPagina titulo={titulo} fala={[titulo, resumo]} voltar={voltar} />
      {resumo ? <p className="m-0 font-extrabold text-xl leading-snug">{resumo}</p> : null}
      {aviso}
      {video}
      <ol
        aria-label="Os passos"
        className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 md:gap-5.5 xl:grid-cols-3"
      >
        {passos.map((passo, indice) => (
          <li
            key={passo.id}
            id={`passo-${indice + 1}`}
            className="fx-carta flex min-w-0 flex-col gap-3.5 p-3"
          >
            {passo.figura ? (
              <img
                src={passo.figura.src}
                alt={passo.figura.alt}
                loading="lazy"
                className="aspect-[4/3] w-full rounded-[1.125rem] bg-(--sz-surface-2) object-contain"
              />
            ) : null}
            <div className="flex items-start gap-3.5 px-1.5 pb-2">
              <span
                aria-hidden
                className="sz-display grid size-12 shrink-0 place-items-center rounded-[0.9375rem] bg-(--fx-cor) text-[1.625rem] text-white"
                style={corDa(cor)}
              >
                {indice + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="m-0 font-black text-xl leading-snug">
                  <span className="sr-only">Passo {indice + 1}: </span>
                  {passo.titulo}
                </h2>
                <div className="lesson-prose mt-1 font-bold text-lg">{passo.corpo}</div>
              </div>
              <ZappyOuvirButton
                textos={[passo.titulo, passo.fala].filter(Boolean)}
                rotulo={`Ouvir o passo ${indice + 1}`}
                compacto
              />
            </div>
          </li>
        ))}
      </ol>
      {vejaTambem.length ? (
        <ExploradorSecao id="ajuda-veja-tambem" titulo="Veja também">
          <ul className="m-0 flex list-none flex-wrap gap-3 p-0">
            {vejaTambem.map((item) => (
              <li key={item.slug}>
                <Link
                  href={item.href}
                  prefetch={false}
                  className="fx-botao fx-botao--ex fx-botao--branco text-(--sz-ink)"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </ExploradorSecao>
      ) : null}
      <section
        aria-labelledby="ajuda-duvida"
        className="fx-carta flex flex-wrap items-center gap-4 px-5 py-5 md:px-6.5"
      >
        <h2 id="ajuda-duvida" className="sz-display m-0 min-w-0 flex-1 basis-56 text-[1.6875rem]">
          Ainda tem dúvida?
        </h2>
        <Link
          href="/recados"
          prefetch={false}
          className="fx-botao fx-botao--ex fx-botao--branco text-(--sz-ink)"
        >
          <Mail className="size-6" strokeWidth={2.6} aria-hidden />
          Falar com a equipe
        </Link>
      </section>
    </>
  )
}
