import { Minus, Plus } from 'lucide-react'
import { memoria } from './local'
import { bar, beat } from './musica'

export const lengths = [
  'Semibreve',
  'Mínima',
  'Semínima',
  'Colcheia',
  'Semicolcheia',
  'Fusa',
  'Semifusa',
]
export function nomeDuracao(t) {
  const simples = lengths[Math.log2(bar / t)]
  const pontuada = lengths[Math.log2((1.5 * bar) / t)]
  if (simples) return simples
  if (pontuada) return `${pontuada} pontuada`
  return `${(t / beat).toLocaleString('pt-BR')} tempos`
}
export function lerGrade(chave, maximo) {
  const [modo, grade] = memoria.getItem(chave)?.split('/').map(Number) ?? []
  const nivel = Number.isInteger(modo) && modo >= 0 && modo <= maximo ? modo : 0
  return [nivel, [4, 8, 16, 32].slice(0, nivel + 2).includes(grade) ? grade : 8]
}

export function PassosNota({ chosen, unit, total, update, Btn }) {
  const dur = chosen[0].duration
  const diferentes = chosen.some((n) => n.duration !== dur)
  function tamanho(n, delta) {
    // Uma figura mais curta que a divisão da grade não deve crescer ao ser encurtada.
    if (delta < 0) return n.duration <= unit ? n.duration : Math.max(unit, n.duration - unit)
    return Math.min(total - n.start, n.duration + unit)
  }
  const botao = (delta, icon, label) => (
    <Btn
      icon={icon}
      label={label}
      disabled={chosen.every((n) => tamanho(n, delta) === n.duration)}
      onClick={() =>
        update((n) => {
          const duration = tamanho(n, delta)
          return duration === n.duration ? n : { ...n, original: false, duration }
        })
      }
    />
  )
  return (
    <fieldset className="line passosNota" aria-label="Duração em passos">
      {botao(-1, Minus, 'Encurtar nota')}
      <b aria-live="polite">
        {diferentes
          ? 'Durações diferentes'
          : (dur / unit).toLocaleString('pt-BR') + (dur === unit ? ' passo' : ' passos')}
      </b>
      {botao(1, Plus, 'Alongar nota')}
    </fieldset>
  )
}
