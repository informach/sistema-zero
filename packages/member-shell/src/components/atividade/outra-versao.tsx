'use client'

import { Escolhas, Foto, quandoFoi, useChamarAdulto } from '@sistemazero/ui/kids'
import { ArrowLeftRight, Check, Download, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLessonCopy } from '../lesson-copy-context'
import { useFaixaDaAtividade } from './faixa'
import { Pergunta } from './pergunta'

/** O que se sabe de uma das versões guardadas neste computador. */
export interface VersaoGuardada {
  /** Quando a pessoa mexeu nela pela última vez. */
  quando: number | null
  capa: string | null
}

const SEM_DADOS: VersaoGuardada = { quando: null, capa: null }
const ESCOLHER = [
  'Qual você quer usar aqui?',
  'A outra continua guardada neste computador.',
] as const

function hora({ quando }: VersaoGuardada): string | null {
  if (quando === null) return null
  const dito = quandoFoi(quando, { hora: true })
  return dito.charAt(0).toUpperCase() + dito.slice(1)
}

/**
 * Há duas versões do mesmo trabalho: a deste computador e a que veio da conta. A que não for
 * escolhida continua guardada aqui, e a pessoa volta para ela pelo mesmo botão. No Kids as duas
 * aparecem lado a lado, com a figura e a hora; da Faísca ao Explorador é só tocar na que se quer.
 */
export function OutraVersao({
  coisa,
  icone,
  carregar,
  trocando,
  aviso,
  onTrocar,
  onFechar,
}: {
  coisa: 'jogo' | 'desenho' | 'modelo'
  /** O desenho de quem não tem miniatura guardada. */
  icone: LucideIcon
  carregar: () => Promise<{ daqui: VersaoGuardada; outra: VersaoGuardada }>
  trocando: boolean
  aviso: string | null
  onTrocar: () => void
  onFechar: () => void
}) {
  const { kids, primeiras, faisca, faixa } = useFaixaDaAtividade()
  const chamar = useChamarAdulto()
  const { rascunho } = useLessonCopy()
  const [escolhida, setEscolhida] = useState<'daqui' | 'outra'>(primeiras ? 'daqui' : 'outra')
  const [versoes, setVersoes] = useState({ daqui: SEM_DADOS, outra: SEM_DADOS })
  const [ler] = useState(() => carregar)
  useEffect(() => {
    if (!kids) return
    let vivo = true
    // Sem a data ou a miniatura, a escolha continua valendo.
    ler()
      .then((lidas) => vivo && setVersoes(lidas))
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [kids, ler])
  if (!kids)
    return (
      <Pergunta
        titulo={rascunho.outraVersaoTitulo}
        frases={[rascunho.outraVersaoExplica]}
        falha={aviso}
        onFechar={onFechar}
        acao={{
          rotulo: rascunho.trazer,
          icone: ArrowLeftRight,
          fazendo: trocando && 'Trazendo',
          onClick: onTrocar,
        }}
      />
    )
  const trazer = !primeiras && escolhida === 'outra'
  const titulo = faisca
    ? 'Qual destes é o seu?'
    : primeiras
      ? `Este ${coisa} mudou em outro computador`
      : rascunho.outraVersaoTitulo
  const nomes: [string, string] = faisca ? ['Este', 'Este outro'] : ['O daqui', 'O outro']
  const frases = faisca
    ? []
    : primeiras
      ? ESCOLHER
      : [
          'Trazer troca as duas de lugar: a de agora fica guardada aqui, e você pode voltar para ela do mesmo jeito.',
        ]
  return (
    <Pergunta
      titulo={titulo}
      larga={
        faixa === 'inventor' ||
        faixa === 'arquiteto' ||
        faixa === 'visionario' ||
        faixa === 'realizador'
      }
      aEsquerda={false}
      frases={frases}
      lidas={
        faisca
          ? [titulo, ...nomes]
          : primeiras
            ? [`${titulo}.`, ESCOLHER[0], 'O daqui ou o outro?', ESCOLHER[1]]
            : undefined
      }
      falha={aviso}
      onFechar={onFechar}
      nao={primeiras ? null : undefined}
      outra={faisca ? chamar?.({}) : null}
      acao={{
        rotulo: faisca ? 'É este' : trazer ? rascunho.trazer : 'Usar este',
        icone: trazer ? Download : Check,
        fazendo: trocando && 'Trazendo',
        onClick: escolhida === 'outra' ? onTrocar : onFechar,
      }}
    >
      <Escolhas
        rotulo={faisca ? titulo : ESCOLHER[0]}
        colunas={2}
        className="w-full"
        escolhidas={[escolhida]}
        onEscolher={setEscolhida}
        desligada={trocando}
        opcoes={(['daqui', 'outra'] as const).map((id) => ({
          id,
          texto: id === 'daqui' ? nomes[0] : nomes[1],
          frase: faisca ? null : hora(versoes[id]),
          foto: <Foto src={versoes[id].capa} icone={icone} className="aspect-video" />,
        }))}
      />
    </Pergunta>
  )
}
