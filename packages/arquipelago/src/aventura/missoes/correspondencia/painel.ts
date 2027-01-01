import {
  condicoes,
  type FichaCorrespondencia,
  type OficinaDoNico,
  oficinasDoNico,
  outroPier,
  quantidade,
  type Rascunho,
  rumoDoVento,
  sinalDeNico,
} from '@sistemazero/arquipelago-contracts/correspondencia'
import type { Botao } from '../../contratos'
import { oficinas } from './locais'

const direcoes = ['Esquerda', 'Reto', 'Direita']
const formas = ['Estrela', 'Círculo', 'Faixa']
const setas = ['←', '↑', '→']
const glifos = ['★', '●', '━']
export const rotulo = (id: OficinaDoNico, v: number) => (id === 'vento' ? direcoes : formas)[v]!

export function painelOficina({
  id,
  r,
  aviso,
  selecionada,
  b,
  dica,
  pista,
  leitura,
  desfecho,
  chegou,
  concluido,
  podeDesfazer,
}: {
  id: OficinaDoNico
  r: Rascunho
  aviso: string
  selecionada: number
  b: Botao
  dica: number
  pista: string
  leitura: boolean
  desfecho: boolean
  chegou: boolean
  concluido: boolean
  podeDesfazer: boolean
}) {
  const vento = id === 'vento',
    total = condicoes(id, r.faixa)
  const pronto = r.aprovados === total,
    rodada = Math.min(r.aprovados, total - 1)
  const rascunho = r.placas[rodada]!
  const n = quantidade(r.faixa)
  const livre = ['arquiteto', 'visionario', 'realizador'].includes(r.faixa)
  const rolar = (acao: string, txt: string, icone: string, classe = '', bloqueada = false) =>
    b('oficinaNico:' + acao, txt, icone, classe, bloqueada ? 'disabled' : '')
  const mostrar = (v: readonly number[]) =>
    v
      .slice(0, n)
      .map((x) => rotulo(id, x))
      .join(' · ')
  const legenda = vento
    ? rodada
      ? 'Rajada · ajuste as guias'
      : 'Vento inicial · observe a biruta'
    : livre
      ? 'Escolha um código para o píer do Nico'
      : 'Leia os postes do mais baixo ao mais alto'
  const referencia = vento
    ? 'Biruta · ' + mostrar(rumoDoVento(r.faixa, rodada))
    : livre
      ? 'Outro píer · ' +
        mostrar(outroPier) +
        '. Use pelo menos duas formas em posições diferentes.'
      : 'Pedido de Nico · ' + mostrar(sinalDeNico)
  const instrucoes = vento
    ? n === 1
      ? 'Gire a guia para escolher a direção do envelope. Depois, teste a entrega.'
      : 'Gire cada guia e teste a entrega. Se o envelope ficar preso, ajuste a guia indicada.'
    : livre
      ? 'O barco só se aproxima se reconhecer o píer com parte dos sinais ocultos.'
      : 'Gire as placas para enviar a mensagem. Nico espera se a leitura não combinar.'
  const fechamento =
    vento && desfecho
      ? '<p>A cópia do desenho está no Porto.</p>'
      : !vento && concluido && chegou
        ? '<p>Nico recebeu a cópia. Abra o Diário para rever a entrega.</p>'
        : !vento && concluido
          ? '<p>As placas estão instaladas. Nico ainda espera o envelope da Íris.</p>'
          : ''
  return (
    '<section class="oficinaNico"><p>' +
    pista +
    '</p>' +
    (leitura ? '<p>Visita em modo de leitura. As mudanças valem nesta sessão.</p>' : '') +
    fechamento +
    '<div class="referenciaNico"><strong>' +
    legenda +
    '</strong><p>' +
    referencia +
    '</p><small>' +
    instrucoes +
    '</small></div>' +
    '<div class="placasNico">' +
    rascunho
      .slice(0, n)
      .map((v, j) =>
        rolar(
          'placa-' + j,
          '<span aria-hidden="true">' +
            (vento ? setas : glifos)[v] +
            '</span><small>' +
            (vento ? 'Guia ' : 'Poste ') +
            (j + 1) +
            '</small><strong>' +
            rotulo(id, v) +
            '</strong>',
          '',
          j === selecionada ? 'selected' : '',
          pronto,
        ),
      )
      .join('') +
    '</div>' +
    '<p class="recadoNico" role="status">' +
    (aviso ||
      (pronto
        ? 'Teste confirmado. Registre a conclusão.'
        : total > 1
          ? 'Condição ' + (rodada + 1) + ' de ' + total
          : '')) +
    '</p>' +
    (pronto
      ? rolar('guardar', 'Guardar no Diário', 'book-open', 'primary')
      : rolar(
          'testar',
          vento ? 'Testar a entrega' : 'Testar com o barco',
          vento ? 'wind' : 'sailboat',
          'primary',
        )) +
    '<div class="linhaGuia">' +
    (dica < 2 ? rolar('pista', dica ? 'Outra pista' : 'Pista', 'lightbulb') : '') +
    (typeof speechSynthesis !== 'undefined' ? rolar('ouvir', 'Ouvir', 'volume-2') : '') +
    rolar('desfazer', 'Desfazer', 'rotate-ccw', '', !podeDesfazer) +
    rolar('reiniciar', 'Reiniciar', 'rotate-ccw') +
    b('close', 'Sair', 'arrow-left') +
    '</div></section>'
  )
}

export function diarioDeNico(
  registro:
    | import('@sistemazero/arquipelago-contracts/correspondencia').Correspondencia
    | undefined,
  row: import('../../interface/tipos').Linha,
): import('../../interface/tipos').Menu {
  let html = ''
  for (const id of oficinasDoNico) {
    const oficina = oficinas[id]
    const f = registro?.[id]
    const tentativas = (
      ensaio: NonNullable<FichaCorrespondencia['primeira']>,
      n = condicoes(id, ensaio.faixa),
    ) =>
      ensaio.placas
        .slice(0, n)
        .map((p) =>
          p
            .slice(0, quantidade(ensaio.faixa))
            .map((v) => rotulo(id, v))
            .join(' · '),
        )
        .join(' / ')
    html += row(
      'objetivo:' + id,
      oficina.titulo,
      f?.entrega ? 'Concluída' : f?.rascunho ? 'Em andamento' : 'A fazer',
      oficina.icone,
    )
    if (f?.primeira)
      html += '<p><strong>Primeira tentativa</strong><br>' + tentativas(f.primeira, 1) + '</p>'
    if (f?.entrega)
      html += '<p><strong>Solução guardada</strong><br>' + tentativas(f.entrega) + '</p>'
  }
  if (registro?.vento?.entrega && registro.cais?.entrega)
    html +=
      '<div class="referenciaNico"><strong>O desenho chegou ao Nico</strong><p>Ele usou os sinais do cais para encontrar o píer. A cópia do desenho está guardada no Porto.</p></div>'
  return ['O correio da Faísca', html + row('book', 'Voltar ao Diário', '', 'arrow-left')]
}
