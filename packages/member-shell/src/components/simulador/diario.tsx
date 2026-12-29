import type { SimConfig } from '@sistemazero/core/activity-games/simulador'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { ArrowLeft, NotebookPen } from 'lucide-react'
import { useState } from 'react'
import { Botao, BotaoComFigura, Campo, desde, Janela } from '../kids'

const CHAVE = 'sz-diario-do-computador:'
const CAMPOS = ['acho', 'descobri'] as const
type Notas = Partial<Record<(typeof CAMPOS)[number], string>>

const PERGUNTAS = {
  acho: ['O que você acha que vai acontecer?', 'Qual é a sua hipótese?'],
  descobri: ['O que você descobriu?', 'O que os testes mostraram?'],
} as const

function ler(guardado: string): Notas {
  try {
    const lidas = JSON.parse(globalThis.localStorage?.getItem(CHAVE + guardado) ?? '{}') as Record<
      string,
      unknown
    > | null
    return Object.fromEntries(
      CAMPOS.flatMap((c) => (typeof lidas?.[c] === 'string' ? [[c, lidas[c]]] : [])),
    )
  } catch {
    return {}
  }
}

/** Do Inventor em diante, como nos outros jogos do mapa. No Realizador, só onde há o que testar. */
export const temDiario = ({ band, panel }: Pick<SimConfig, 'band' | 'panel'>) =>
  desde(band, 'inventor') && (band !== 'realizador' || !!panel)

/** O Diário da missão: o que a pessoa acha antes e o que descobre depois. Fica no aparelho dela. */
export function DiarioDoComputador({
  guardado,
  faixa,
}: Readonly<{ guardado: string; faixa: AgeBand }>) {
  const [aberto, abrir] = useState(false)
  const [notas, setNotas] = useState<Notas>({})
  const mudar = (campo: keyof Notas, texto: string) => {
    const proximas = { ...notas, [campo]: texto }
    setNotas(proximas)
    try {
      globalThis.localStorage?.setItem(CHAVE + guardado, JSON.stringify(proximas))
    } catch {
      // Sem armazenamento (modo privado): a nota vale até sair.
    }
  }
  return (
    <>
      <BotaoComFigura
        icone={NotebookPen}
        cor="laranja"
        onClick={() => {
          setNotas(ler(guardado))
          abrir(true)
        }}
      >
        Diário
      </BotaoComFigura>
      {aberto ? (
        <Janela
          largura="gaveta"
          titulo="Diário de testes"
          ouvir={null}
          onFechar={() => abrir(false)}
          acoes={(fechar) => (
            <Botao papel="outro" icone={ArrowLeft} onClick={fechar}>
              Voltar à missão
            </Botao>
          )}
        >
          {CAMPOS.map((campo) => (
            <Campo
              key={campo}
              linhas={4}
              maxLength={280}
              rotulo={PERGUNTAS[campo][desde(faixa, 'arquiteto') ? 1 : 0]}
              ajuda={campo === 'descobri' ? 'Só você lê. Fica guardado neste aparelho.' : undefined}
              value={notas[campo] ?? ''}
              onChange={(e) => mudar(campo, e.currentTarget.value)}
            />
          ))}
        </Janela>
      ) : null}
    </>
  )
}
