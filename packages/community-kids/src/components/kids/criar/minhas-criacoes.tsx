'use client'

import {
  Botao,
  BotaoDeAbertura,
  Filtro,
  Grade,
  Ladrilho,
  Linha,
  Lista,
  Nota,
  Quando,
  quandoFoi,
  Selo,
  Tabela,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowRight, ChevronDown, Cloud, Download, Image, Layers, Pencil } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { FerramentaComCriacoes } from '@/lib/ferramentas-do-criar'
import type { AcervoItem } from '@/lib/home-data-read'
import { tamanhoLegivel } from '@/lib/tamanho-legivel'
import { useFaixa } from '../moldura/faixa'
import { NaoAbriu } from '../moldura/nao-abriu'
import { CartaoDaCriacao, FotoDaCriacao, ferramentaDe } from './cartao-da-criacao'
import { abreAqui, COM_CRIACOES, FERRAMENTA } from './ferramentas'

export type FiltroDeFerramenta = 'todas' | FerramentaComCriacoes

/** Todas, Estúdio, Pinta, Molda, Pensa, Sonora: só as ferramentas que têm alguma criação. */
export function FiltroPorFerramenta({
  presentes,
  aberta,
  onAbrir,
  todas = 'Todas',
}: {
  presentes: readonly FerramentaComCriacoes[]
  aberta: FiltroDeFerramenta
  onAbrir: (id: FiltroDeFerramenta) => void
  todas?: string
}) {
  return (
    <Filtro
      rotulo="Mostrar"
      aberta={aberta}
      onAbrir={onAbrir}
      opcoes={[
        { id: 'todas', nome: todas },
        ...COM_CRIACOES.filter((id) => presentes.includes(id)).map((id) => ({
          id,
          nome: FERRAMENTA[id].nome,
        })),
      ]}
    />
  )
}

/** Uma parte das criações veio e outra não: o que veio fica, e o aviso diz o que fazer. */
export function FaltouUmaParte({
  children,
  tentarDeNovo,
}: {
  children: string
  tentarDeNovo?: () => void
}) {
  const router = useRouter()
  return (
    <div role="status">
      <Nota icone={Cloud} cor="amarelo" tingida ouvir={[children]}>
        <span className="flex flex-wrap items-center justify-between gap-3">
          {children}
          <Botao
            papel="denovo"
            como={BotaoDeAbertura}
            onAbrir={tentarDeNovo ?? (() => router.refresh())}
          >
            Tentar de novo
          </Botao>
        </span>
      </Nota>
    </div>
  )
}

/** Mostra a lista aos poucos. Ao pedir mais, o foco vai para a primeira nova. */
export function useAosPoucos(primeiras: number, mais: number) {
  const [quantas, setQuantas] = useState(primeiras)
  const lista = useRef<HTMLDivElement>(null)
  const nova = useRef<number | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: o foco anda quando a lista cresce
  useEffect(() => {
    const indice = nova.current
    if (indice === null) return
    nova.current = null
    lista.current
      ?.querySelectorAll('li, tbody tr')
      [indice]?.querySelector<HTMLElement>('a, button')
      ?.focus()
  }, [quantas])
  return {
    quantas,
    lista,
    verMais: () => {
      nova.current = quantas
      setQuantas((atual) => atual + mais)
    },
    recomecar: () => setQuantas(primeiras),
  }
}

export function VerMais({
  children = 'Ver mais',
  ocupado,
  onClick,
}: {
  children?: ReactNode
  ocupado?: string | false
  onClick: () => void
}) {
  return (
    <div className="flex justify-center">
      <Botao
        papel="outro"
        icone={ChevronDown}
        ocupado={ocupado}
        como={BotaoDeAbertura}
        onAbrir={onClick}
      >
        {children}
      </Botao>
    </div>
  )
}

const FORMATO: Record<NonNullable<AcervoItem['imagem']>['formato'], string> = {
  png: 'PNG',
  gif: 'GIF',
  folha: 'folha de sprites',
  svg: 'SVG',
}
const LEGENDA =
  'Editável: dá para continuar criando. Publicado: está no Mural. Imagem: a última imagem que você baixou deste desenho.'

/** O que a conta sabe de cada criação. */
function Situacao({ criacao }: { criacao: AcervoItem }) {
  const { imagem, publicado, title } = criacao
  const baixada = imagem
    ? `${FORMATO[imagem.formato]} baixada ${quandoFoi(imagem.exportadoEm)}`
    : ''
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {abreAqui(criacao) ? (
        <Selo tipo="lembrete" icone={Pencil}>
          Editável
        </Selo>
      ) : null}
      {publicado ? (
        <>
          <Selo tipo="feito" icone={Image}>
            Publicado
          </Selo>
          <Link
            href={publicado.href}
            prefetch={false}
            aria-label={`Ver ${title} no Mural`}
            className="relative z-1 inline-flex min-h-11 items-center px-2 font-black text-(--sz-action)"
          >
            Ver
          </Link>
        </>
      ) : null}
      {imagem ? (
        <span title={`Imagem ${baixada}`}>
          <Selo icone={Download}>
            Imagem<span className="sr-only"> {baixada}</span>
          </Selo>
        </span>
      ) : null}
    </span>
  )
}

/** Do Construtor ao Inventor, as criações em lista, para comparar o que dá para fazer com cada uma. */
function EmTabela({
  criacoes,
  comTamanho,
}: {
  criacoes: readonly AcervoItem[]
  /** O Inventor compara tamanhos e versões: entram o tamanho e a hora. */
  comTamanho: boolean
}) {
  return (
    <Tabela
      rotulo="Minhas criações"
      colunas={[
        'Ferramenta',
        ...(comTamanho ? ['Tamanho'] : []),
        'Mudou',
        { nome: 'Situação', fica: true as const },
      ]}
      linhas={criacoes.map((criacao, i) => {
        const { nome, icone, cor } = FERRAMENTA[ferramentaDe(criacao)]
        return {
          id: `${criacao.href}|${criacao.itemId ?? i}`,
          figura: <FotoDaCriacao criacao={criacao} />,
          nome: criacao.title,
          resumo: (
            <>
              {nome}
              <Quando de={criacao.updatedAt} hora={comTamanho} antes=", " />
            </>
          ),
          celulas: [
            <span key="ferramenta" className="flex items-center gap-2">
              <Ladrilho icone={icone} cor={cor} />
              {nome}
            </span>,
            ...(comTamanho ? [criacao.bytes ? tamanhoLegivel(criacao.bytes) : null] : []),
            <Quando key="mudou" de={criacao.updatedAt} hora={comTamanho} />,
            <Situacao key="situacao" criacao={criacao} />,
          ],
          abrir: abreAqui(criacao)
            ? (classe: string, dentro: ReactNode) => (
                <Link
                  href={criacao.href}
                  prefetch={false}
                  className={classe}
                  aria-label={`Abrir ${criacao.title}`}
                >
                  {dentro}
                </Link>
              )
            : undefined,
        }
      })}
    />
  )
}

const VAZIO: Partial<Record<string, readonly [string, string?]>> = {
  explorador: ['Suas criações vão ficar aqui', 'Tudo o que você fizer fica guardado.'],
  construtor: [
    'Suas criações aparecem aqui assim que você guardar a primeira.',
    'Tudo fica guardado sozinho na sua conta.',
  ],
  arquiteto: [
    'Ainda não há criações guardadas na conta. Escolha uma ferramenta acima para começar.',
  ],
}
VAZIO.inventor = VAZIO.construtor

/**
 * Minhas criações, em Criar: da mais nova para a mais antiga, todas as ferramentas juntas. A Faísca
 * e o Explorador veem cartões; o Construtor e o Inventor, a lista com a situação de cada uma; o
 * Arquiteto, a grade com filtro. Do Visionário em diante é uma parte por ferramenta (`PorFerramenta`).
 */
export function MinhasCriacoes({
  criacoes,
  completo,
  etiquetas = {},
}: {
  /** `null`: a leitura falhou inteira. */
  criacoes: readonly AcervoItem[] | null
  completo: boolean
  /** Pelo endereço da criação: "3 dúvidas abertas". */
  etiquetas?: Readonly<Record<string, string>>
}) {
  const faixa = useFaixa()
  const crianca = faixa === 'faisca' || faixa === 'explorador'
  const emLista = faixa === 'construtor' || faixa === 'inventor'
  const [filtro, setFiltro] = useState<FiltroDeFerramenta>('todas')
  const { quantas, lista, verMais, recomecar } = useAosPoucos(
    faixa === 'faisca' ? 3 : emLista ? 6 : 8,
    emLista ? 12 : 9,
  )
  const todas = criacoes ?? []
  const falhou = !todas.length && (criacoes === null || !completo)
  const vistas = filtro === 'todas' ? todas : todas.filter((item) => item.tool === filtro)
  const presentes = COM_CRIACOES.filter((id) => todas.some((item) => item.tool === id))
  const comFiltro = !crianca && presentes.length > 1
  const [nomeDoVazio, fraseDoVazio] = VAZIO[faixa ?? 'arquiteto'] ?? VAZIO.arquiteto!

  return (
    <section
      id="acervo"
      aria-labelledby="minhas-criacoes"
      className="flex scroll-mt-6 flex-col gap-[calc(var(--fx-vao)*0.7)]"
    >
      <TituloDaParte
        id="minhas-criacoes"
        ouvir={crianca ? ['Minhas criações'] : null}
        lado={
          comFiltro ? (
            <FiltroPorFerramenta
              presentes={presentes}
              aberta={filtro}
              todas={emLista ? 'Tudo' : 'Todas'}
              onAbrir={(id) => {
                setFiltro(id)
                recomecar()
              }}
            />
          ) : faixa === 'explorador' && todas.length ? (
            <span className="max-sm:hidden">
              <VerTodas />
            </span>
          ) : null
        }
      >
        Minhas criações
      </TituloDaParte>
      {falhou ? (
        <NaoAbriu
          nivel="h3"
          titulo="Suas criações não vieram agora"
          frase="Elas continuam guardadas."
        />
      ) : !todas.length ? (
        <Lista>
          <Linha
            icone={Layers}
            cor="cinza"
            nome={nomeDoVazio}
            frase={fraseDoVazio}
            lado={
              crianca ? (
                <ZappyOuvirButton
                  textos={[nomeDoVazio, fraseDoVazio ?? '']}
                  compacto
                  rotulo="Ouvir: suas criações"
                />
              ) : null
            }
          />
        </Lista>
      ) : (
        <>
          {completo ? null : (
            <FaltouUmaParte>
              {faixa === 'faisca'
                ? 'Algumas criações não vieram agora.'
                : 'Algumas criações não carregaram agora. Elas continuam guardadas.'}
            </FaltouUmaParte>
          )}
          {emLista ? (
            <div ref={lista}>
              <EmTabela criacoes={vistas.slice(0, quantas)} comTamanho={faixa === 'inventor'} />
            </div>
          ) : (
            <div ref={lista}>
              <Grade
                colunas={crianca ? 3 : 4}
                noTablet={faixa === 'faisca' ? 3 : 2}
                className={faixa === 'faisca' ? 'max-sm:grid-cols-2' : undefined}
              >
                {vistas.slice(0, faixa === 'explorador' ? 6 : quantas).map((criacao, i) => (
                  <li
                    key={`${criacao.href}|${criacao.itemId ?? i}`}
                    className={
                      faixa === 'faisca' && quantas === 3 && i === 2
                        ? 'max-sm:hidden'
                        : faixa !== 'explorador'
                          ? undefined
                          : i > 3
                            ? 'max-lg:hidden'
                            : i > 1
                              ? 'max-sm:hidden'
                              : undefined
                    }
                  >
                    <CartaoDaCriacao criacao={criacao} etiqueta={etiquetas[criacao.href]} />
                  </li>
                ))}
              </Grade>
            </div>
          )}
          {faixa === 'explorador' ? (
            <div className="flex justify-center sm:hidden">
              <VerTodas />
            </div>
          ) : vistas.length > quantas ? (
            <VerMais onClick={verMais} />
          ) : null}
          {emLista ? <p className="kz-apoio">{LEGENDA}</p> : null}
        </>
      )}
    </section>
  )
}

function VerTodas() {
  return (
    <Botao como={Link} papel="outro" icone={ArrowRight} href="/criar/acervo" prefetch={false}>
      Ver todas
    </Botao>
  )
}
