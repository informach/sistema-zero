import { Cartao, type CorDeFuncao, Ladrilho } from '@sistemazero/member-shell/components/kids'
import { Coins, Flame, type LucideIcon, Route, Zap } from 'lucide-react'
import { Parte } from '../moldura/parte'

export interface NumerosDoPercurso {
  /** `null` com os dias seguidos escondidos pela família. */
  dias: { atual: number; recorde: number } | null
  xp: number
  /** "120", ou "Sem limite de" para quem é da equipe. */
  moedas: string | null
  /** Os nomes das trilhas completas; `null` quando não vieram. */
  trilhas: readonly string[] | null
}

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** Do Construtor em diante: os quatro números da pessoa, com o nome de cada um. */
export function Percurso({ dias, xp, moedas, trilhas }: NumerosDoPercurso) {
  const numeros: [LucideIcon, CorDeFuncao, string, string][] = []
  if (dias)
    numeros.push([
      Flame,
      'laranja',
      contar(dias.atual, 'dia seguido', 'dias seguidos'),
      `Recorde: ${contar(dias.recorde, 'dia', 'dias')}`,
    ])
  numeros.push([Zap, 'azul', `${xp.toLocaleString('pt-BR')} XP`, 'Desde o começo'])
  if (moedas)
    numeros.push([
      Coins,
      'amarelo',
      moedas === '1' ? '1 moeda' : `${moedas} moedas`,
      'Para gastar aqui',
    ])
  if (trilhas)
    numeros.push([
      Route,
      'verde',
      contar(trilhas.length, 'trilha completa', 'trilhas completas'),
      trilhas.length === 1
        ? (trilhas[0] ?? '')
        : trilhas.length
          ? 'Até agora'
          : 'A primeira está a caminho',
    ])
  return (
    <Parte id="meu-percurso" titulo="Meu percurso">
      <Cartao como="ul" className="kz-numeros-grandes kz-percurso">
        {numeros.map(([icone, cor, nome, frase]) => (
          <li key={frase}>
            <Ladrilho icone={icone} cor={cor} />
            <span>
              <b className="kz-nome">{nome}</b>
              <span className="kz-apoio">{frase}</span>
            </span>
          </li>
        ))}
      </Cartao>
    </Parte>
  )
}
