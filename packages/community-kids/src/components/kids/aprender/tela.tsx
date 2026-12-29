import type { AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import { Botao, desde, Recado } from '@sistemazero/member-shell/components/kids'
import type { ParaFazerView } from '@sistemazero/member-shell/lib/para-fazer'
import { Sparkles } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { outrasTrilhas, trilhaDeAgora } from '@/lib/aprender'
import { aprenderDesafios, bandName } from '@/lib/band-tracks'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { ParaFazerNoAprender } from '../para-fazer/no-aprender'
import { ComoAprender } from './como-aprender'
import { DesafioDaFaixa } from './desafio'
import { OutrasTrilhas } from './outras-trilhas'
import { ParaRelembrar } from './para-relembrar'
import { TrilhaDeAgora } from './trilha-de-agora'

export interface DadosDoAprender {
  readonly faixa: AgeBand
  readonly trilhas: LearnerTracksView
  readonly catalogo: AgeBandsCatalog | null
  /** `null` quando a leitura falhou: a parte não aparece. */
  readonly paraFazer: ParaFazerView | null
  readonly cursos: ReadonlyMap<string, string>
  readonly numeros?: ReactNode
}

function fraseDo({ faixa, trilhas, catalogo }: DadosDoAprender): string {
  if (!desde(faixa, 'construtor'))
    return 'Escolha uma trilha ou o que a escola e a família pediram.'
  if (!desde(faixa, 'arquiteto')) return kidsLearningGuidance(faixa).title
  const daCrianca = trilhas.band.band
  return daCrianca
    ? `Trilhas da faixa ${bandName(daCrianca, catalogo)}. Escolha e vá no seu ritmo.`
    : 'Trilhas com cursos e atividades. Escolha e vá no seu ritmo.'
}

function SemTrilha({ faixa }: { faixa: AgeBand }) {
  const frase = !desde(faixa, 'construtor')
    ? 'Enquanto isso, vamos criar?'
    : desde(faixa, 'arquiteto')
      ? 'Elas aparecem aqui assim que a equipe publicar. Enquanto isso, você pode criar um projeto seu.'
      : 'Elas aparecem aqui assim que a equipe publicar. Enquanto isso, vamos criar?'
  return (
    <Recado
      titulo="Logo chegam trilhas novas"
      pose="sleeping"
      ouvir={['Logo chegam trilhas novas.', frase]}
      acoes={
        <Botao papel="seguir" grande icone={Sparkles} como={Link} href="/criar" prefetch={false}>
          Vamos criar
        </Botao>
      }
    >
      {frase}
    </Recado>
  )
}

/**
 * Aprender, na mesma ordem nas sete faixas: como aprender (do Arquiteto em diante), a trilha de
 * agora com o botão amarelo, o que há para fazer, as outras trilhas, o desafio da faixa seguinte e
 * o que dá para rever. Parte sem conteúdo some.
 */
export function Aprender(dados: DadosDoAprender) {
  const { faixa, trilhas, catalogo, paraFazer, cursos, numeros = null } = dados
  const agora = trilhaDeAgora(trilhas)
  const frase = fraseDo(dados)
  const desafios = aprenderDesafios(trilhas, faixa)
  return (
    <>
      <AltoDaPagina titulo="Aprender" frase={frase} fala={['Aprender', frase]} numeros={numeros} />
      {trilhas.band.band ? null : (
        <p role="status" className="kz-carta kz-carta--cheia">
          Não conseguimos identificar a faixa deste perfil. As propostas já disponíveis continuam
          aqui. Você pode pedir ajuda à equipe para conferir o cadastro.
        </p>
      )}
      {desde(faixa, 'arquiteto') ? <ComoAprender faixa={faixa} /> : null}
      {agora ? <TrilhaDeAgora faixa={faixa} track={agora} /> : <SemTrilha faixa={faixa} />}
      {paraFazer ? <ParaFazerNoAprender faixa={faixa} view={paraFazer} cursos={cursos} /> : null}
      <OutrasTrilhas faixa={faixa} tracks={outrasTrilhas(trilhas, agora)} />
      <DesafioDaFaixa
        faixa={faixa}
        desafios={desafios}
        nomeDaFaixa={desafios[0] ? bandName(desafios[0].band, catalogo) : ''}
      />
      {faixa === 'faisca' ? null : (
        <ParaRelembrar faixa={faixa} tracks={trilhas.review} catalogo={catalogo} />
      )}
    </>
  )
}
