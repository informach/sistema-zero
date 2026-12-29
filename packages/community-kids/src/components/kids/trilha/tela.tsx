'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import {
  Abas,
  AvisoCurto,
  Botao,
  Cartao,
  desde,
  Recado,
} from '@sistemazero/member-shell/components/kids'
import { List, Route, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { nextItem } from '@/lib/band-tracks'
import { savePlatformPreference } from '@/lib/save-platform-preference'
import { TresPassos } from '../aprender/como-aprender'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { AltoDaTrilha } from './alto'
import { type DesafioDaTrilha, IrAlem, Metas, PremioDaTrilha, ProximaSugestao } from './ao-lado'
import { Caminho } from './caminho'
import { ListaDaTrilha } from './lista'

type Vista = 'path' | 'list'

export interface DadosDaTrilha {
  readonly track: LearnerTrackView
  /** O nome sem a faixa no fim: "Criação de Jogos". */
  readonly nome: string
  readonly rotulo: string
  readonly faixa: AgeBand
  /** A faixa da criança, para o nível de cada assunto. */
  readonly nivelPara: AgeBand | null
  readonly viewerId: string
  /** A escolha guardada; sem ela, a da faixa (a Lista do Arquiteto em diante). */
  readonly vista?: Vista
  readonly readOnly: boolean
  readonly desafio: DesafioDaTrilha | null
  readonly xpDaTrilha: number
}

/**
 * Uma trilha aberta, a mesma tela nas sete faixas: o bloco verde, Caminho ou Lista, as unidades com
 * as etapas e o baú, o que ela ensina e o convite para o desafio. Do Arquiteto em diante o que
 * acompanha a trilha fica ao lado.
 */
export function Trilha({
  track,
  nome,
  rotulo,
  faixa,
  nivelPara,
  viewerId,
  vista: guardada,
  readOnly,
  desafio,
  xpDaTrilha,
}: DadosDaTrilha) {
  const [vista, setVista] = useState<Vista>(guardada ?? kidsLearningGuidance(faixa).view)
  const [falhou, setFalhou] = useState(false)
  async function escolher(nova: Vista) {
    setVista(nova)
    setFalhou(false)
    if (readOnly) return
    try {
      await savePlatformPreference(viewerId, { trackView: nova })
    } catch {
      setFalhou(true)
    }
  }

  const alto = <AltoDaTrilha track={track} nome={nome} rotulo={rotulo} faixa={faixa} />
  if (!track.items.length)
    return (
      <>
        {alto}
        <TrilhaVazia faixa={faixa} />
      </>
    )

  const arquiteto = faixa === 'arquiteto'
  const atual = nextItem(track)
  const completa = track.done >= track.total
  const conteudo = (
    <>
      <div className="kz-trilha-troca">
        <Abas
          rotulo="Visualização da trilha"
          className={desde(faixa, 'arquiteto') ? 'kz-abas--naturais' : undefined}
          abas={[
            { id: 'path', nome: 'Caminho', icone: Route },
            { id: 'list', nome: 'Lista', icone: List },
          ]}
          aberta={vista}
          onAbrir={escolher}
        />
      </div>
      {falhou ? (
        <AvisoCurto>A tela mudou, mas não deu para guardar a escolha agora.</AvisoCurto>
      ) : null}
      {vista === 'path' ? (
        <Caminho track={track} nivelPara={nivelPara} readOnly={readOnly} />
      ) : (
        <ListaDaTrilha track={track} nivelPara={nivelPara} readOnly={readOnly} />
      )}
      {completa && desde(faixa, 'visionario') ? (
        <Cartao>
          <b>Percurso concluído.</b> Reveja suas escolhas ou escolha outra experiência em Aprender.
        </Cartao>
      ) : null}
    </>
  )
  const acompanha = (
    <>
      {arquiteto && vista === 'path' && atual ? (
        <ProximaSugestao track={track} item={atual} />
      ) : null}
      <Metas track={track} faixa={faixa} />
      {arquiteto ? <PremioDaTrilha xp={xpDaTrilha} completa={completa} /> : null}
      {desafio ? <IrAlem desafio={desafio} faixa={faixa} /> : null}
    </>
  )
  return (
    <div className="kz-trilha">
      {alto}
      {faixa === 'construtor' || faixa === 'inventor' ? (
        <Cartao
          como="section"
          aria-label="Como aprender nesta trilha"
          className="flex flex-col gap-[calc(var(--fx-vao)*0.45)]"
        >
          <p className="kz-apoio m-0">Como aprender nesta trilha</p>
          <TresPassos faixa={faixa} />
        </Cartao>
      ) : null}
      {desde(faixa, 'arquiteto') ? (
        <div className="grid items-start gap-[calc(var(--fx-vao)*1.1)] xl:grid-cols-[minmax(0,1fr)_18.75rem]">
          <div className="flex min-w-0 flex-col gap-(--fx-vao)">{conteudo}</div>
          <aside
            aria-label="Sobre a trilha"
            className="flex flex-col gap-[calc(var(--fx-vao)*0.8)]"
          >
            {acompanha}
          </aside>
        </div>
      ) : (
        <>
          {conteudo}
          {acompanha}
        </>
      )}
    </div>
  )
}

/** A trilha publicada sem nenhuma etapa: o caminho é ver as outras. */
function TrilhaVazia({ faixa }: { faixa: AgeBand }) {
  const faisca = faixa === 'faisca'
  const titulo = faisca
    ? 'Esta trilha está ficando pronta'
    : 'Esta trilha ainda está ficando pronta'
  const frase = faisca ? 'Vamos ver outra?' : 'Enquanto isso, tem outras para você explorar.'
  return (
    <Recado
      titulo={titulo}
      pose="sleeping"
      ouvir={[`${titulo}.`, frase]}
      acoes={
        <>
          <Botao papel="seguir" grande icone={Route} como={Link} href="/trilhas" prefetch={false}>
            Ver as trilhas
          </Botao>
          {faisca ? <ChamarAdulto /> : null}
          {faixa === 'explorador' ? (
            <Botao papel="outro" icone={Sparkles} como={Link} href="/criar" prefetch={false}>
              Criar do meu jeito
            </Botao>
          ) : null}
        </>
      }
    >
      {frase}
    </Recado>
  )
}
