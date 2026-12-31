import { animar, cultivos, tem } from '../autoria'
import type { Painel } from './painel'

export function jardim({
  e,
  d,
  n,
  id,
  linha,
  botao,
  testar,
  mudar,
  escolher,
  bits,
  livro,
  cultivar,
  projeto,
}: Painel<6 | 7>) {
  if (id === 6) {
    const canteiro = livro.canteiros[e.selecionado]
    linha(
      livro.canteiros.map((c, i) =>
        botao(
          'solo' + i,
          i + 1 + ' · ' + (c ? c.planta + (c.etapa === 2 ? ' ✓' : '') : 'Terra'),
          () => {
            e.selecionado = i
            e.recado = ''
          },
          e.selecionado === i,
          'sprout',
        ),
      ),
    )
    const fazer = (acao: string) => {
      const j = e.selecionado
      const texto = cultivar([[j, acao]])
      if (!texto) return
      if (acao === 'colher' && canteiro) {
        d.cesta |= 1 << cultivos.indexOf(canteiro.planta)
        e.concluido = true
      }
      if (acao === 'regar') d.agua |= 1 << j
      e.recado = texto
    }
    if (!canteiro)
      linha(
        cultivos.map((v, i) =>
          botao('plantar' + i, 'Plantar ' + v, () => {
            mudar('semente', i)
            fazer(v)
          }),
        ),
      )
    else
      linha(
        canteiro.etapa === 1
          ? botao('mao', 'Regar à mão', () => fazer('regar'), false, 'droplet')
          : botao(
              'colher',
              'Colher ' + canteiro.planta,
              () => fazer('colher'),
              false,
              'apple',
              true,
            ),
        ...escolher('destino', ['Café', 'Feira', 'Quintal']),
      )
    linha(
      botao(
        'calha',
        tem(d.calha, e.selecionado) ? 'Tirar calha' : 'Encaixar calha',
        () => mudar('calha', d.calha ^ (1 << e.selecionado)),
        false,
        'wrench',
      ),
      bits('fluxo', ['Porta 1', 'Porta 2', 'Porta 3']),
      testar(
        'Abrir água',
        () => {
          const ops = livro.canteiros.flatMap<[number, string]>((c, i) =>
            tem(d.fluxo & d.calha, i) && c?.etapa === 1 ? [[i, 'regar']] : [],
          )
          if (!ops.length) {
            animar(e, 'A água parou. Ligue uma calha e abra a porta do canteiro plantado.')
            return
          }
          if (!cultivar(ops)) return
          d.agua |= d.fluxo & d.calha
          animar(
            e,
            'A água chegou a ' + ops.map(([i]) => i + 1).join(' e ') + '. Colha quando quiser.',
            true,
          )
        },
        'droplet',
      ),
    )
    return [
      'Escolha um canteiro. Plante, encaixe a calha e distribua a água.',
      n > 2
        ? 'Abra duas portas juntas para regar dois canteiros.'
        : 'Ligue a porta com o mesmo número da terra.',
    ]
  }
  const cesta = livro.colheitas.flatMap((q, i) => (q ? [i] : []))

  linha(
    ...(cesta.length
      ? cesta.map((i) =>
          botao(
            'cesta' + i,
            cultivos[i] + ' × ' + livro.colheitas[i],
            () => {
              mudar('cesta', i)
              d.festa = 1
            },
            d.cesta === i && d.festa === 1,
            'apple',
          ),
        )
      : [
          botao(
            'amostra',
            'Cesta da Capi',
            () => {
              mudar('festa', 2)
              d.cesta = 1
            },
            d.festa === 2,
            'apple',
          ),
        ]),
    !e.visitante && botao('estufa', 'Ir à estufa', () => projeto(6), false, 'sprout'),
  )
  linha(
    botao(
      'placaA',
      'Entrada A · ' + ['Sem placa', 'Sossego', 'Festa'][d.entrada],
      () => mudar('entrada', (d.entrada + 1) % 3),
      false,
      'signpost',
    ),
    botao(
      'placaB',
      'Entrada B · ' + ['Sem placa', 'Sossego', 'Festa'][d.saida],
      () => mudar('saida', (d.saida + 1) % 3),
      false,
      'signpost',
    ),
  )
  linha(
    botao(
      'mesas',
      d.mesa ? 'Sombra à direita' : 'Sombra à esquerda',
      () => mudar('mesa', 1 - d.mesa),
      false,
      'umbrella',
    ),
    testar('Receber', () => {
      if (!d.festa || (d.festa === 1 && !livro.colheitas[d.cesta])) {
        e.recado = 'Escolha a cesta que vai à mesa.'
        return
      }
      if (!d.entrada || !d.saida || d.entrada === d.saida) {
        animar(e, 'Os convidados se perderam na entrada. Use duas placas diferentes.')
        return
      }
      if ((d.entrada === 1) !== (d.mesa === 0)) {
        animar(e, 'A ovelha chegou à festa. Aponte a placa de sossego para a sombra.')
        return
      }
      if (n >= 4 && !d.ensaio) {
        d.ensaio = 1
        d.mesa = 1 - d.mesa
        animar(e, 'O sol mudou de lado. Reorganize as entradas.')
        return
      }
      animar(
        e,
        'O grupo chegou à festa e a ovelha à sombra. A colheita continua disponível para o piquenique.',
        true,
      )
    }),
  )
  return [
    'Leve cada visitante à mesa que prefere.',
    'A entrada A leva à esquerda. A B leva à direita. Sombra é sossego.',
  ]
}
