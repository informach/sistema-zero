import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Botao,
  Cartao,
  desde,
  Figura,
  Progresso,
  Selo,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Play, RotateCcw, Trophy, Zap } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { type AprenderDesafio, etapasLine, nomeCurtoDaTrilha } from '@/lib/band-tracks'

function Convite({ id, children }: { id: string; children: ReactNode }) {
  return (
    <Cartao
      como="section"
      solto
      aria-labelledby={id}
      className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*0.7)] px-[calc(var(--fx-vao)*0.8)] py-[calc(var(--fx-vao)*0.6)]"
    >
      <Figura className="shrink-0 max-sm:[--kz-vezes:0.8] sm:[--kz-vezes:1.05]">
        <Zappy pose="celebrating" />
      </Figura>
      {children}
    </Cartao>
  )
}

/**
 * O que vem da faixa seguinte, sem obrigar. Faísca e Explorador recebem um convite só; do
 * Construtor em diante, cada trilha de desafio diz a matéria, o que vem e quanto já foi feito. O
 * Realizador é a última faixa e não tem.
 */
export function DesafioDaFaixa({
  faixa,
  desafios,
  nomeDaFaixa,
}: {
  faixa: AgeBand
  desafios: readonly AprenderDesafio[]
  nomeDaFaixa: string
}) {
  if (!desafios.length) return null
  if (!desde(faixa, 'construtor')) {
    const frase =
      faixa === 'faisca' ? null : `São da faixa ${nomeDaFaixa}. Tente e veja até onde você vai!`
    return (
      <Convite id="aprender-desafio">
        <div className="min-w-0 flex-[1_1_12rem]">
          <h2 id="aprender-desafio" className="kz-secao">
            Quer um desafio?
          </h2>
          {frase ? <p className="kz-apoio">{frase}</p> : null}
        </div>
        <ZappyOuvirButton
          textos={['Quer um desafio?', frase ?? '']}
          rotulo="Ouvir o desafio"
          compacto
        />
        <Botao papel="outro" icone={Trophy} como={Link} href="/trilhas/desafio" prefetch={false}>
          {faixa === 'faisca' ? 'Tentar' : 'Ver os desafios'}
        </Botao>
      </Convite>
    )
  }
  return desafios.map((desafio) => {
    const id = `aprender-desafio-${desafio.trackId}`
    const nome = nomeCurtoDaTrilha(desafio.trackName)
    const acao = desafio.done >= desafio.total ? 'Rever' : desafio.done ? 'Continuar' : 'Começar'
    return (
      <Convite key={desafio.trackId} id={id}>
        <div className="flex min-w-[min(100%,12.5rem)] flex-1 flex-col items-start gap-[0.45em] sm:min-w-[min(100%,18.75rem)]">
          <div className="flex flex-wrap items-center gap-[0.5em]">
            <Selo icone={Trophy} className="bg-(--kz-noite) text-white">
              Desafio · faixa {nomeDaFaixa}
            </Selo>
            <Selo tipo="premio" icone={Zap}>
              XP em dobro
            </Selo>
          </div>
          <h2 id={id} className="kz-secao text-[length:calc(var(--fx-secao)*0.92)]">
            {nome}
          </h2>
          {desafio.proxima ? <p className="kz-apoio">{desafio.proxima}</p> : null}
          <Progresso
            feito={desafio.done}
            total={desafio.total}
            rotulo={`Etapas do desafio de ${nome}`}
            conta={etapasLine(desafio.done, desafio.total)}
            cor="amarelo"
            className="kz-progresso-desafio w-full max-w-[23.75rem]"
          />
        </div>
        <Botao
          papel="outro"
          icone={acao === 'Rever' ? RotateCcw : Play}
          como={Link}
          href={`/trilhas/desafio?trilha=${desafio.trackId}`}
          prefetch={false}
          aria-label={`${acao} o desafio de ${nome}`}
        >
          {acao}
        </Botao>
      </Convite>
    )
  })
}
