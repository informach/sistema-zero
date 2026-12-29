import type { AgeBand } from '@sistemazero/core/age-bands'
import { desde } from '@sistemazero/ui/kids'
import { EsperaCheia, JanelaCheia, JanelaNaoCriou } from '@sistemazero/ui/kids/galeria'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { COPY } from '../../core/copy'
import { fileNameOfTitle } from '../../core/freeName'
import { normalizeAssetName, type PintaAssetKind, type PintaProjectRef } from '../../core/project'
import { uniqueName } from '../../state/importPlan'
import { usePintaApp } from '../appContext'
import type { DesenhoPronto } from './desenhos-prontos'
import { ArteDoPinta, FiguraDoPronto } from './figuras'
import { type Medida, papelDoDesenho, paraGravar } from './o-que-desenhar'

export type DesenhoNovo =
  | { tipo: 'branco'; kind: PintaAssetKind; medida: Medida; pecas: string }
  /** O cenário que só ocupa espaço onde a criança pinta. */
  | { tipo: 'mundo'; pecas: string; projecao?: 'isometric' | 'hexagonal' }
  | { tipo: 'pronto'; pronto: DesenhoPronto }

const ARTE = {
  personagem: 'd-gatoheroi',
  lugar: 'd-castelo',
  pecas: 'd-fase',
  fase: 'd-fase',
} as const

export const figuraDoNovo = (novo: DesenhoNovo): ReactNode =>
  novo.tipo === 'pronto' ? (
    <FiguraDoPronto pronto={novo.pronto} />
  ) : (
    <ArteDoPinta
      nome={
        novo.tipo === 'mundo'
          ? ARTE.fase
          : novo.kind === 'pixel-sprite'
            ? 'd-heroi'
            : ARTE[papelDoDesenho(novo.kind)]
      }
    />
  )

/**
 * Grava o desenho novo e abre: a espera, a janela de quando não deu e a de quando o espaço acabou.
 * Voltar no meio da espera não apaga nada; o desenho fica na galeria, sem abrir sozinho.
 */
export function useCriarUmDesenho({
  faixa,
  jogo,
  aoAbrir,
  aoTerminar,
}: {
  faixa: AgeBand
  /** O jogo do plano que pediu este desenho. */
  jogo: PintaProjectRef | undefined
  aoAbrir: (id: string) => void
  /** Fechou a espera ou a janela: a galeria volta. */
  aoTerminar: () => void
}): { criar: (novo: DesenhoNovo, nome: string) => Promise<void>; janelas: ReactNode } {
  const { gallery } = usePintaApp()
  const [estado, setEstado] = useState<{
    fase: 'criando' | 'nao' | 'cheio'
    novo: DesenhoNovo
    nome: string
  } | null>(null)
  /** Só a última vez que se pediu conta: fechar a janela ou sair da galeria a cancela. */
  const vez = useRef(0)
  useEffect(
    () => () => {
      vez.current++
    },
    [],
  )
  const fechar = () => {
    vez.current++
    setEstado(null)
    aoTerminar()
  }

  /** Até o Explorador o nome é livre, e o do arquivo sai dele. */
  const gravar = (novo: DesenhoNovo, nome: string) => {
    const store = gallery.getState()
    const livre = !desde(faixa, 'construtor')
    const name = uniqueName(
      livre ? fileNameOfTitle(nome) : (normalizeAssetName(nome) ?? 'meu-desenho'),
      new Set([...store.assets, ...store.regionCards].map((asset) => asset.name)),
    )
    const daqui = {
      ...(livre ? { title: nome } : {}),
      ...(jogo ? { projectRef: jogo } : {}),
    }
    if (novo.tipo === 'mundo')
      return store.createRegionMap(
        {
          name,
          tilesetId: novo.pecas,
          ...(novo.projecao ? { projection: novo.projecao } : {}),
        },
        { autoName: true },
      )
    if (novo.tipo === 'branco')
      return store.create(
        { ...paraGravar(novo.kind, name, novo.medida, novo.pecas), projectRef: daqui.projectRef },
        { autoName: true, title: daqui.title },
      )
    if (novo.pronto.modelo)
      return store.createFromTemplate({ templateId: novo.pronto.modelo, name, ...daqui })
    const { assets, primaryIndex } = novo.pronto.montar()
    const base = assets[primaryIndex]
    return base ? store.createPrepared({ ...base, name, ...daqui }) : null
  }

  const criar = async (novo: DesenhoNovo, nome: string) => {
    const minha = ++vez.current
    setEstado({ fase: 'criando', novo, nome })
    let feito: { id: string } | null = null
    try {
      feito = await gravar(novo, nome)
    } catch (erro) {
      console.warn('[pinta] o desenho novo não entrou', erro)
    }
    if (minha !== vez.current) return
    if (feito) return aoAbrir(feito.id)
    const cheio = gallery.getState().mutateError === COPY.gallery.storageBudget
    setEstado({ fase: cheio ? 'cheio' : 'nao', novo, nome })
  }

  const janelas = !estado ? null : estado.fase === 'criando' ? (
    <EsperaCheia
      titulo="Preparando a sua folha"
      cor="roxo"
      figura={figuraDoNovo(estado.novo)}
      aoVoltar={fechar}
    />
  ) : estado.fase === 'cheio' ? (
    <JanelaCheia ferramenta="pinta" faixa={faixa} aoEscolher={fechar} onFechar={fechar} />
  ) : (
    <JanelaNaoCriou
      ferramenta="pinta"
      guardouONome={faixa !== 'faisca'}
      aoTentar={() => void criar(estado.novo, estado.nome)}
      onFechar={fechar}
    />
  )
  return { criar, janelas }
}
