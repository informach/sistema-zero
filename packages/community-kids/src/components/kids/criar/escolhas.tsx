'use client'

import {
  Botao,
  BotaoDeAbertura,
  Cartao,
  Comeco,
  desde,
  Grade,
  Ladrilho,
  Linha,
  Selo,
  TituloDaParte,
  tinta,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { BookOpen, ChevronRight, Cloud, Flag, Lock, Route } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { FerramentaDoCriar } from '@/lib/ferramentas-do-criar'
import { CenaDaFerramenta } from '../cena-da-ferramenta'
import { useFaixa } from '../moldura/faixa'
import { PedirAjuda } from '../moldura/pedir-ajuda'
import { ToolArt } from '../tool-art'
import { type Escolha, FERRAMENTA, motivo, sobreAFerramenta } from './ferramentas'

export const O_QUE_FAZER = 'O que você quer fazer?'

/** A imagem da ferramenta num quadrado claro da cor dela. */
function ArteDaFerramenta({ id, className }: { id: FerramentaDoCriar; className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center ${className ?? ''}`}
      style={{
        ...tinta(FERRAMENTA[id].cor),
        background: 'color-mix(in oklab, var(--kz-cor) 14%, #fff)',
      }}
    >
      <ToolArt tool={id} className="kz-arte-ferramenta" />
    </span>
  )
}

/** Até o Explorador, a ferramenta é o que se faz nela: um bloco grande da cor, com a arte. */
function EscolhaPequena({ escolha, faisca }: { escolha: Escolha; faisca: boolean }) {
  const { href, icone, cor, faisca: naFaisca, explorador } = FERRAMENTA[escolha.id]
  const { titulo, frase } = faisca ? naFaisca : explorador
  return (
    <Comeco
      como={Link}
      // Sem blocos ainda, o Estúdio da Faísca leva aos cursos, de onde eles vêm.
      href={escolha.estado === 'abre' ? href : '/trilhas'}
      prefetch={false}
      cor={cor}
      icone={icone}
      nome={titulo}
      frase={frase}
      arte={
        faisca ? (
          <ToolArt tool={escolha.id} />
        ) : (
          <CenaDaFerramenta ferramenta={escolha.id} noBotao />
        )
      }
    />
  )
}

/** Do Construtor em diante, o nome da ferramenta, o nível dela e o que dá para fazer. */
function EscolhaDeProjeto({
  id,
  comZappy,
  emCartao,
}: {
  id: FerramentaDoCriar
  comZappy: boolean
  /** Do Arquiteto em diante, do tablet para cima: a arte em cima e o texto embaixo. */
  emCartao: boolean
}) {
  const faixa = useFaixa()
  const { nome, href } = FERRAMENTA[id]
  const { frase, etiquetas } = sobreAFerramenta(id, faixa, comZappy)
  const selos = etiquetas.map((etiqueta) => <Selo key={etiqueta}>{etiqueta}</Selo>)
  if (!emCartao)
    return (
      <Linha
        como={Link}
        href={href}
        prefetch={false}
        className="kz-escolha-projeto h-full"
        figura={<ArteDaFerramenta id={id} className="size-18 rounded-(--fx-raio) sm:size-24" />}
        nome={
          <span className="kz-ferramenta-nivel flex flex-wrap items-center">
            {nome}
            {selos}
          </span>
        }
        frase={frase}
      />
    )
  return (
    <li>
      <Cartao
        como={Link}
        solto
        href={href}
        prefetch={false}
        className="flex h-full items-center overflow-hidden sm:flex-col sm:items-stretch"
      >
        <ArteDaFerramenta
          id={id}
          className="m-[calc(var(--fx-vao)*0.6)] size-18 rounded-(--fx-raio) sm:m-0 sm:h-23 sm:w-full sm:rounded-none lg:h-28"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-[0.35em] p-[calc(var(--fx-vao)*0.6)] max-sm:pl-0">
          <span className="kz-nome">{nome}</span>
          <span className="kz-apoio">{frase}</span>
          {selos.length ? (
            <span className="mt-auto flex flex-wrap gap-1.5 pt-[0.4em] max-sm:hidden">{selos}</span>
          ) : null}
        </span>
        <ChevronRight
          aria-hidden
          strokeWidth={3}
          className="mr-[calc(var(--fx-vao)*0.6)] size-5 shrink-0 sm:hidden"
        />
      </Cartao>
    </li>
  )
}

const DESENHO = { cursos: Route, acesso: Lock, faixa: Flag, falhou: Cloud } as const

/** A ferramenta que não abre fica no lugar dela, com o motivo e o caminho. */
function EscolhaFechada({ escolha }: { escolha: Escolha }) {
  const router = useRouter()
  const faixa = useFaixa()
  const crianca = faixa === 'faisca' || faixa === 'explorador'
  const { nome, faisca, explorador } = FERRAMENTA[escolha.id]
  const titulo =
    faixa === 'faisca' ? faisca.titulo : faixa === 'explorador' ? explorador.titulo : nome
  const porque = motivo(escolha, faixa)
  if (escolha.estado === 'abre') return null
  return (
    <Cartao className="flex h-full flex-col justify-center gap-[calc(var(--fx-vao)*0.5)]">
      <div className="kz-linha">
        <Ladrilho icone={DESENHO[escolha.estado]} cor="cinza" />
        <div className="min-w-0 flex-1">
          <h3 className="kz-nome">{titulo}</h3>
          <p className="kz-apoio">{porque}</p>
        </div>
        {crianca ? (
          <ZappyOuvirButton textos={[titulo, porque]} compacto rotulo={`Ouvir: ${titulo}`} />
        ) : null}
      </div>
      {escolha.estado === 'acesso' ? (
        escolha.id !== 'meu-computador' && escolha.id !== 'sonora' ? (
          <PedirAjuda topic={escolha.id === 'estudio-completo' ? 'studio' : escolha.id} />
        ) : null
      ) : escolha.estado === 'cursos' ? (
        <Botao
          como={Link}
          papel="outro"
          icone={crianca ? BookOpen : Route}
          href="/trilhas"
          prefetch={false}
          cheio={crianca}
        >
          {crianca ? 'Ver os cursos' : 'Ir para as trilhas'}
        </Botao>
      ) : escolha.estado === 'falhou' ? (
        <Botao
          papel="denovo"
          cheio={crianca}
          como={BotaoDeAbertura}
          onAbrir={() => router.refresh()}
        >
          Tentar de novo
        </Botao>
      ) : null}
    </Cartao>
  )
}

/** As ferramentas da faixa. Na primeira vez a Faísca vê todas juntas no desktop. */
export function Escolhas({
  escolhas,
  comZappy,
  primeiraVez = false,
}: {
  escolhas: readonly Escolha[]
  comZappy: boolean
  primeiraVez?: boolean
}) {
  const faixa = useFaixa()
  const crianca = faixa === 'faisca' || faixa === 'explorador'
  const emCartao = faixa === null || desde(faixa, 'arquiteto')
  const titulo = crianca ? O_QUE_FAZER : 'As ferramentas da sua faixa'
  const abre = ({ estado }: Escolha) =>
    estado === 'abre' || (estado === 'cursos' && faixa === 'faisca')
  return (
    <section aria-label={titulo} className="flex flex-col gap-[calc(var(--fx-vao)*0.6)]">
      {faixa === 'faisca' ? null : (
        <TituloDaParte ouvir={crianca ? [titulo] : null}>{titulo}</TituloDaParte>
      )}
      <Grade
        colunas={emCartao ? 3 : 2}
        noTablet={2}
        className={
          faixa === 'faisca'
            ? primeiraVez && escolhas.length > 2 && escolhas.every(abre)
              ? 'kz-criar-blocos max-sm:grid-cols-2 kz-primeira-criacao'
              : 'kz-criar-blocos max-sm:grid-cols-2'
            : undefined
        }
      >
        {escolhas.map((escolha) =>
          !abre(escolha) ? (
            <li key={escolha.id} className={faixa === 'faisca' ? 'max-sm:col-span-2' : undefined}>
              <EscolhaFechada escolha={escolha} />
            </li>
          ) : crianca ? (
            <li key={escolha.id}>
              <EscolhaPequena escolha={escolha} faisca={faixa === 'faisca'} />
            </li>
          ) : (
            <EscolhaDeProjeto
              key={escolha.id}
              id={escolha.id}
              comZappy={comZappy}
              emCartao={emCartao}
            />
          ),
        )}
      </Grade>
    </section>
  )
}
