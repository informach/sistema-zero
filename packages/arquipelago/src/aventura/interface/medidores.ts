import type { Necessidades } from '../../sistemas/necessidades'
import type { Botao } from '../contratos'
import { nivelCuidado } from '../cuidados'
import type { Icone } from './tipos'

const itens = [
  ['fome', 'Alimentação', 'apple', 'lanche'],
  ['energia', 'Energia', 'zap', 'descansoLivre'],
  ['diversao', 'Diversão', 'smile', 'dancaLivre'],
] as const

export function focoCuidado(chave?: string) {
  return itens.find((i) => i[0] === chave)?.[3]
}

export function criarMedidores(painel: HTMLElement, b: Botao, ico: Icone, pequenos: boolean) {
  painel.innerHTML = itens
    .map(([chave, nome, icone]) =>
      b(
        'cuidados:' + chave,
        '<span class="valor">' +
          ico(icone) +
          '<strong></strong></span><progress aria-hidden="true" max="100"></progress><span class="nome">' +
          nome +
          '</span>',
        '',
        chave,
      ),
    )
    .join('')
  const medidores = itens.map(([chave, nome], i) => {
    const botao = painel.querySelectorAll('button')[i]!
    const barra = botao.querySelector('progress')!
    const texto = botao.querySelector('strong')!
    let ultimo = -1
    return (n: Necessidades) => {
      const valor = nivelCuidado(n[chave])
      if (valor === ultimo) return
      ultimo = valor
      const baixo = valor <= 20
      botao.classList.toggle('baixo', baixo)
      barra.value = valor
      texto.textContent = pequenos ? (baixo ? 'Baixa' : valor < 50 ? 'Média' : 'Boa') : valor + '%'
      botao.setAttribute(
        'aria-label',
        nome + ', ' + valor + '%' + (baixo ? ', precisa de atenção' : '') + '. Abrir cuidados',
      )
    }
  })
  return (n: Necessidades) => {
    for (const atualizar of medidores) atualizar(n)
  }
}
