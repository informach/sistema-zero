import type { AgeBand } from '@sistemazero/core/age-bands'
import { desde } from '@sistemazero/ui/kids'
import { EsperaCheia, JanelaCheia, JanelaNaoCriou } from '@sistemazero/ui/kids/galeria'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { NEW_MODEL_TEXELS_PER_UNIT, type TexelsPerUnit, type TextureSize } from '../../core/limits'
import type { NewAssetInput } from '../../core/model'
import { normalizeAssetName, uniqueAssetName } from '../../core/names'
import { newModelIntent } from '../../state/newModelIntent'
import { useMoldaApp } from '../appContext'
import { ArteDoMolda, CeuPintado, Tijolos } from './figuras'
import type { CeuPronto, ModeloPronto } from './modelos-prontos'

export type CriacaoNova =
  | { tipo: 'modelo'; detalhe?: TexelsPerUnit }
  | { tipo: 'pintura'; lado: TextureSize }
  | { tipo: 'ceu'; ceu: CeuPronto }
  | { tipo: 'pronto'; pronto: ModeloPronto }

export const figuraDaNova = (nova: CriacaoNova): ReactNode =>
  nova.tipo === 'pintura' ? (
    <Tijolos />
  ) : nova.tipo === 'ceu' ? (
    <CeuPintado cores={nova.ceu.cores} />
  ) : (
    <ArteDoMolda nome={nova.tipo === 'pronto' ? nova.pronto.arte : 'm-mesa3d'} />
  )

const paraGravar = (nova: Exclude<CriacaoNova, { tipo: 'pronto' }>, name: string): NewAssetInput =>
  nova.tipo === 'modelo'
    ? { kind: 'model', name, texelsPerUnit: nova.detalhe ?? NEW_MODEL_TEXELS_PER_UNIT }
    : nova.tipo === 'pintura'
      ? { kind: 'texture', name, size: nova.lado }
      : { kind: 'sky', name, preset: nova.ceu.preset }

/**
 * Grava a criação nova e abre: a espera, a janela de quando não deu e a de quando o espaço acabou.
 * Voltar no meio da espera não apaga nada; a criação fica na galeria, sem abrir sozinha.
 */
export function useCriarUmModelo({
  faixa,
  aoAbrir,
  aoTerminar,
}: {
  faixa: AgeBand
  aoAbrir: (id: string) => void
  /** Fechou a espera ou a janela: a galeria volta. */
  aoTerminar: () => void
}): { criar: (nova: CriacaoNova, nome: string) => Promise<void>; janelas: ReactNode } {
  const { gallery } = useMoldaApp()
  const [estado, setEstado] = useState<{
    fase: 'criando' | 'nao' | 'cheio'
    nova: CriacaoNova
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

  const criar = async (nova: CriacaoNova, nome: string) => {
    const minha = ++vez.current
    setEstado({ fase: 'criando', nova, nome })
    let fase: 'nao' | 'cheio' = 'nao'
    try {
      const store = gallery.getState()
      const name = uniqueAssetName(
        normalizeAssetName(nome) ?? 'meu-modelo',
        new Set(store.assets.map((asset) => asset.name)),
      )
      if (name) {
        const feita =
          nova.tipo === 'pronto'
            ? await store.createFromTemplate({ templateId: nova.pronto.id, name })
            : await store.create(paraGravar(nova, name))
        if (minha !== vez.current) return
        if (feita.ok) {
          if (feita.asset.kind === 'model') newModelIntent.mark(feita.asset.id)
          aoAbrir(feita.asset.id)
          return
        }
        if (feita.reason === 'storage-budget') fase = 'cheio'
      }
    } catch (erro) {
      console.warn('[molda] a criação nova não entrou', erro)
    }
    if (minha === vez.current) setEstado({ fase, nova, nome })
  }

  const janelas = !estado ? null : estado.fase === 'criando' ? (
    <EsperaCheia
      titulo={desde(faixa, 'construtor') ? 'Preparando a sua oficina' : 'Preparando a sua mesa'}
      cor="teal"
      figura={figuraDaNova(estado.nova)}
      aoVoltar={fechar}
    />
  ) : estado.fase === 'cheio' ? (
    <JanelaCheia ferramenta="molda" faixa={faixa} aoEscolher={fechar} onFechar={fechar} />
  ) : (
    <JanelaNaoCriou
      ferramenta="molda"
      guardouONome={faixa !== 'faisca'}
      aoTentar={() => void criar(estado.nova, estado.nome)}
      onFechar={fechar}
    />
  )
  return { criar, janelas }
}
