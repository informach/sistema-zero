import { cestaPedida, compraPedida } from '../../../packages/core/src/activity-games/oficina'
import { nomeDoDedo } from '../../../packages/ui/src/kids/computador/fala-da-digitacao'
import {
  alvoDe,
  maoDoShift,
  marks,
  virtualKey,
} from '../../../packages/ui/src/kids/computador/teclas'
import type { Faixa } from '../computador/missao'
import oficina from './oficina.json'
import { projeto } from './projetos'
import teclado from './teclado.json'

type Area = 'digitacao' | 'empreendedorismo'
const tecladoDaFaixa: Record<Faixa, string> = {
  faisca:
    'Use uma fila de cinco vogais OU de três números, conforme a rodada. Aponte o desenho da vez e toque junto. Sem leitura, nomes dos dedos ou cobrança de postura.',
  explorador:
    'Mostre as três filas e a barra. Indique a mão azul ou roxa. O acento aparece quando a palavra pede. Demonstre um gesto por vez.',
  construtor:
    'Divida a escrita em pequenos trechos. A faixa colorida indica o dedo. Compare Shift na tela e no teclado físico se o modelo exigir.',
  inventor:
    'Separe nome, código e unidade. Mostre a faixa de cor do dedo e confira cada grupo antes de avançar.',
  arquiteto:
    'Localize o ponto colorido no canto da tecla. Compare a notação com o dado de origem e teste o efeito de trocar um sinal.',
  visionario:
    'Parta do aviso que o público receberá. Mostre a pista pelo ponto colorido e confira data, unidade ou quantidade no contexto.',
  realizador:
    'Mostre onde o registro será usado. Ofereça a pista dos pontos coloridos e faça uma revisão por campos, respeitando o ritmo de quem está começando.',
}
const pistas = [
  'A tecla da vez acende a cada toque.',
  'Dê tempo para procurar antes de mostrar a pista que aparece na pausa.',
  'Deixe tentar primeiro. Mostre a pista depois de uma troca ou ao usar Dica.',
]
export function ensino(area: Area, f: Faixa, n: number) {
  const [historia, cena] = (area === 'digitacao' ? teclado : oficina)[f][n - 1]!
  if (!historia || !cena) throw Error('Falta uma cena em ' + area + '/' + f + '/' + n)
  const aplicar = projeto(area, f, n)
  const gesto =
    area === 'digitacao'
      ? [
          tecladoDaFaixa[f],
          pistas[Math.floor((n - 1) / 3)],
          'Mostre um engano e a retomada no mesmo lugar. Aguarde o resultado da rodada.',
        ].join(' ')
      : 'No quadro da Oficina, mostre um teste que falha e leia o sinal que explica por quê. Mude só a escolha necessária. Aponte Conferir no lugar real e mostre o resultado.'
  const autoria = aplicar
    ? ' Depois das três rodadas, abra Texto no computador simulado. Mostre como completar Registro com duas ou mais palavras e seis caracteres ao todo, reler, salvar e responder embaixo. Use um exemplo diferente de “' +
      aplicar.title +
      '”.'
    : ''
  const camera =
    f === 'faisca' || f === 'explorador'
      ? 'Faça o gesto junto, dê uma instrução por vez e narre também o que a figura mostra.'
      : 'Compare o antes e o depois na mesma escala. Dê tempo de observar a consequência.'
  return { historia, aplicar, plano: [historia, cena, gesto, camera].join(' ') + autoria }
}

// A pista acompanha a grafia real, inclusive os dois gestos das teclas de acento.
export function guia(f: Faixa, frase: string, i: number) {
  const letras = [...frase]
  if (f === 'faisca') {
    if (letras.length === 1)
      return /\d/.test(frase)
        ? 'Procure o desenho igual entre 1, 2 e 3.'
        : 'Procure a letra com o mesmo desenho.'
    if (letras[0] === letras[1]) return 'Toque e solte. A mesma tecla pode acender de novo.'
    if (letras.at(-1) === letras[0]) return 'Veja qual tecla abre a fila. Ela volta no fim.'
    return 'Um toque por desenho. Olhe qual vem agora.'
  }
  const foco =
    letras.find((x) => /[^a-zA-Z0-9 ]/.test(x)) ??
    letras.find((x) => /[A-Z0-9]/.test(x)) ??
    (letras.includes(' ') ? ' ' : letras[Math.floor((i * (letras.length - 1)) / 2)]!)
  if (foco === ' ') return 'Use o polegar na barra comprida. Um toque por espaço.'
  const t = alvoDe(foco)
  if (f === 'explorador') {
    if (t.tecla === '´' || t.tecla === '~')
      return t.tecla === '~'
        ? 'Ache a ondinha perto do Ç. Toque, solte e procure a vogal.'
        : 'Toque no acento perto do P. Solte e procure a vogal.'
    if (t.tecla === 'ç') return 'O Ç fica perto do L, do lado roxo. É um toque só.'
    const lado = t.dedo < 5 ? 'azul, da mão esquerda' : 'roxo, da mão direita'
    return 'Procure ' + t.tecla.toUpperCase() + ' no lado ' + lado + '.'
  }
  const gesto = (a: typeof t) =>
    (a.shift ? 'Shift com o ' + nomeDoDedo(maoDoShift(a.dedo)).toLowerCase() + ' e ' : '') +
    '“' +
    a.tecla.toUpperCase() +
    '” com o ' +
    nomeDoDedo(a.dedo).toLowerCase()
  const tecla = virtualKey(t.tecla, t.shift, false)
  if (marks[tecla])
    return (
      'Para “' +
      foco +
      '”, use ' +
      gesto(t) +
      '. Solte. Depois, ' +
      gesto(alvoDe(foco, tecla)) +
      '.'
    )
  return 'Para “' + foco + '”, use ' + gesto(t) + '.'
}

const estrategias: Record<Exclude<Faixa, 'faisca' | 'explorador'>, [string, string, string]> = {
  construtor: [
    'Confira a procura pelo preço que escolheu.',
    'Calcule o gasto com tudo o que preparou.',
    'Compare venda, sobra e lucro com a meta.',
  ],
  inventor: [
    'Separe a necessidade da solução sugerida.',
    'Qual parte resolve o obstáculo da pessoa?',
    'Teste o conjunto contra as duas condições.',
  ],
  arquiteto: [
    'Conte os dias de espera e de produção.',
    'Inclua a última diária no custo.',
    'Confira prazo e resultado do pedido juntos.',
  ],
  visionario: [
    'Compare a previsão com a capacidade.',
    'Mantenha o lote e varie um fator por vez.',
    'Compare a despesa inicial com o caixa e o uso com a meta.',
  ],
  realizador: [
    'Confira o preço e o percentual máximo do sinal.',
    'Desconte o primeiro gasto do caixa com a entrada.',
    'Separe dinheiro disponível hoje de lucro na entrega.',
  ],
}
export function pistaOficina(f: Faixa, i: number, dica: string, dia: number) {
  if (f === 'faisca') {
    const pedido = cestaPedida(dia)
    if (pedido.length === 1) return 'Olhe o desenho do pedido. Ache a mesma fruta na banca.'
    if (new Set(pedido).size === 1) return 'A mesma fruta volta. Um toque para cada desenho.'
    if (new Set(pedido).size < pedido.length)
      return i === 0
        ? 'Qual fruta aparece duas vezes?'
        : 'Ache o par. Depois procure a fruta que ficou sozinha.'
    return i === 2
      ? 'Compare os desenhos um por um. Tem alguma fruta a mais?'
      : 'A cada toque, procure o desenho que ainda falta.'
  }
  if (f === 'explorador') {
    const pedido = compraPedida(dia)
    const tipos = {
      com: 'Separe a fruta pedida e conte as moedas que restam.',
      sem: 'Veja antes qual fruta fica de fora.',
      iguais: 'Escolha um tipo só. Conte o preço a cada toque.',
      variadas: 'Inclua pelo menos dois tipos na cesta.',
      cada: 'Procure um lugar para cada tipo de fruta.',
      '': 'Conte o preço de cada fruta uma só vez.',
    }
    return (
      tipos[pedido.regra] +
      ' ' +
      (pedido.ate ? 'Pode sobrar dinheiro.' : 'O total precisa ser exato.')
    )
  }

  const acao = estrategias[f][i]!
  return acao + ' ' + dica
}
