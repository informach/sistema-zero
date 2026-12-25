'use client'

import { Botao, Ganhos, Janela } from '@sistemazero/member-shell/components/kids'
import { Gift } from 'lucide-react'
import Link from 'next/link'
import { type FaltaParaOBau, frasesDoQueFalta, tituloDoQueFalta } from '@/lib/track-chest'
import { TrailSeal } from '../band-tracks/trail-step'
import { ChestIcon } from '../chest-icon'
import { ChamarAdulto } from './chamar-adulto'
import { useFaixa } from './faixa'
import { ganhosDoPremio } from './ganhos-do-premio'

/**
 * As janelas do baú: o que falta, abrindo, o prêmio e quando não abriu. O baú é o mesmo nas sete
 * faixas; o Realizador chama de recompensa. Quem fala com o servidor é o baú do caminho
 * (`track-chest.tsx`) e o do módulo, no curso (`trail-chest.tsx`).
 */

type Momento = 'fechado' | 'pronto' | 'abrindo' | 'aberto' | 'nao-abriu'

const Bau = ({ momento }: { momento: Momento }) => (
  <span className="kz-bau" data-momento={momento}>
    <ChestIcon open={momento === 'aberto'} className="size-full" />
  </span>
)

export interface PremioDoBau {
  readonly xp: number
  readonly coins: number
}

/** Tocar no baú ainda fechado conta o que falta e leva até lá. */
export function BauFechado({ falta, onFechar }: { falta: FaltaParaOBau; onFechar: () => void }) {
  const faixa = useFaixa()
  const faisca = faixa === 'faisca'
  const frase = frasesDoQueFalta(falta).join(' ')
  const titulo = faisca
    ? tituloDoQueFalta(falta)
    : faixa === 'realizador'
      ? 'A recompensa chega ao concluir a unidade'
      : 'O baú abre quando a unidade terminar'
  const agora = falta.etapas.find((etapa) => !etapa.done)
  const proximo = falta.proximo?.href
  return (
    <Janela
      titulo={titulo}
      frase={faisca ? undefined : frase}
      figura={<Bau momento="fechado" />}
      ouvir={faisca ? [`${titulo}.`] : [`${titulo}.`, frase]}
      onFechar={onFechar}
      acoes={(fechar) =>
        proximo ? (
          <Botao como={Link} papel="seguir" href={proximo}>
            {falta.soCursos ? 'Continuar o curso' : 'Continuar'}
          </Botao>
        ) : (
          <Botao papel="seguir" onClick={fechar}>
            Voltar à trilha
          </Botao>
        )
      }
    >
      <ul
        className="kz-bau-etapas"
        aria-label={`${falta.etapas.length - falta.quantos} de ${falta.etapas.length} feitas`}
      >
        {falta.etapas.map((etapa) => (
          <li key={`${etapa.kind}:${etapa.id}`}>
            <TrailSeal item={etapa} current={etapa === agora} size="janela" />
            <span className="sr-only">
              {etapa.title}
              {etapa.done ? ', feito' : etapa === agora ? ', agora' : ''}
            </span>
          </li>
        ))}
      </ul>
    </Janela>
  )
}

/** Só na Faísca: no caminho ela vê o baú brilhar, e quem abre é o botão grande da janela. */
export function BauPronto({ onAbrir, onFechar }: { onAbrir: () => void; onFechar: () => void }) {
  return (
    <Janela
      titulo="O baú é seu!"
      figura={<Bau momento="pronto" />}
      ouvir={['O baú é seu!']}
      onFechar={onFechar}
      acoes={
        <Botao papel="seguir" icone={Gift} onClick={onAbrir}>
          Abrir o baú
        </Botao>
      }
    />
  )
}

export function BauAbrindo() {
  return (
    <Janela
      semX
      presa
      titulo={useFaixa() === 'realizador' ? 'Abrindo a recompensa' : 'Abrindo o baú'}
      figura={<Bau momento="abrindo" />}
      ouvir={null}
      onFechar={() => {}}
    >
      <span role="status" aria-label="Abrindo" className="kz-espera__anda">
        <i />
        <i />
        <i />
      </span>
    </Janela>
  )
}

/** O que a pessoa terminou para ganhar o baú. O da última unidade fecha a trilha. */
export type DonoDoBau = 'unidade' | 'trilha' | 'modulo'

const CONCLUIDA: Readonly<Record<DonoDoBau, string>> = {
  unidade: 'Unidade concluída',
  trilha: 'Trilha concluída',
  modulo: 'Módulo concluído',
}

/** O que tinha no baú: só o que entrou de verdade agora. */
export function BauAberto({
  premio,
  de,
  nome,
  terminou,
  onFechar,
}: {
  premio: PremioDoBau
  de: DonoDoBau
  /** O que ficou pronto, pelo nome: é o que o Realizador lê. */
  nome: string
  /** "Você terminou Primeiros passos." */
  terminou: string
  onFechar: () => void
}) {
  const faixa = useFaixa()
  const faisca = faixa === 'faisca'
  const recompensa = faixa === 'realizador'
  const titulo = faisca ? 'Olha o que tinha aqui!' : recompensa ? CONCLUIDA[de] : 'Baú aberto!'
  const frase = faisca
    ? undefined
    : recompensa
      ? `${nome}. Você recebeu a recompensa ${de === 'modulo' ? 'deste módulo' : 'desta unidade'}.`
      : `${terminou} Olha o que estava lá dentro:`
  const itens = ganhosDoPremio(premio)
  return (
    <Janela
      semX
      titulo={titulo}
      frase={frase}
      figura={<Bau momento="aberto" />}
      ouvir={[titulo, ...(frase ? [frase] : []), `${itens.map(({ texto }) => texto).join(' e ')}.`]}
      onFechar={onFechar}
      acoes={(fechar) => (
        <Botao papel="seguir" onClick={fechar}>
          {recompensa && de !== 'modulo' ? 'Continuar a trilha' : 'Continuar'}
        </Botao>
      )}
    >
      <Ganhos itens={itens} emQuadros />
      {recompensa && de !== 'modulo' ? (
        <p className="kz-apoio">Inclui as recompensas dos módulos dos cursos desta unidade.</p>
      ) : null}
    </Janela>
  )
}

/** O servidor dá um prêmio só por baú: tentar de novo é seguro, e a frase responde o medo de perder. */
export function BauNaoAbriu({
  onTentar,
  onFechar,
}: {
  onTentar: () => void
  onFechar: () => void
}) {
  const faixa = useFaixa()
  const recompensa = faixa === 'realizador'
  const titulo =
    faixa === 'faisca'
      ? 'O baú não abriu'
      : recompensa
        ? 'A recompensa não abriu agora'
        : 'O baú não abriu agora'
  const frase = recompensa ? 'Ela continua sendo sua.' : 'O prêmio continua lá dentro.'
  return (
    <Janela
      alerta
      titulo={titulo}
      frase={frase}
      figura={<Bau momento="nao-abriu" />}
      ouvir={[`${titulo}.`, frase]}
      onFechar={onFechar}
      acoes={
        <>
          <Botao papel="denovo" onClick={onTentar}>
            Tentar de novo
          </Botao>
          {faixa === 'faisca' ? <ChamarAdulto /> : null}
        </>
      }
    />
  )
}
