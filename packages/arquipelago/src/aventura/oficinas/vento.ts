import { animar, cores, falhaPista, passos, valor } from '../autoria'
import { controleDePista } from '../percursoLivre'
import type { Painel } from './painel'

export function vento({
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
  correr,
}: Painel<3 | 4 | 21 | 5 | 13>) {
  if (id === 3) {
    linha(
      escolher('cauda', ['Curta', 'Dupla', 'Longa']),
      botao(
        'pano',
        'Pipa ' + cores[d.pano]!.toLowerCase(),
        () => mudar('pano', (d.pano + 1) % 3),
        false,
        'palette',
      ),
    )
    linha(
      botao('recolher', 'Recolher', () => mudar('linha', Math.max(0, d.linha - 1)), false, 'minus'),
      botao('soltar', 'Dar linha', () => mudar('linha', Math.min(2, d.linha + 1)), false, 'plus'),
      botao(
        'vento',
        ['Oeste', 'Sul', 'Leste'][d.vento]!,
        () => mudar('vento', (d.vento + 1) % 3),
        false,
        'wind',
      ),
      testar('Voar', () => {
        const h = 2 * d.linha + d.cauda
        if (h < 4 || h > 5) {
          animar(
            e,
            h < 4
              ? 'A cauda prendeu no pomar. Dê linha ou aumente a cauda.'
              : 'Passou acima das fitas. Recolha um pouco.',
          )
          return
        }
        if (n >= 4 && !d.ensaio) {
          d.ensaio = 1
          d.vento = (d.vento + 1) % 3
          d.linha = 0
          animar(e, 'O vento mudou. Faça a volta com a nova direção.')
          return
        }
        animar(e, 'A fita chegou ao Moinho. Esse vento vai aparecer na pista.', true)
      }),
    )
    return [
      'Passe entre o pomar e a fita alta.',
      'Use a cauda longa e um trecho de linha, ou a dupla com a linha inteira.',
    ]
  }
  if (id === 4 || id === 21) {
    const j = e.selecionado
    linha(
      passos.map((v, i) =>
        botao(
          'pad' + i,
          i === 0 ? 'Partida' : i === 6 ? 'Fim' : String(i),
          () => {
            e.selecionado = i
            e.recado = passos[i]!
          },
          i === j,
        ),
      ),
    )
    linha(
      botao(
        'esq',
        'Esquerda',
        () => mudar('p' + j, Math.max(0, valor(d, 'p' + j) - 1)),
        false,
        'arrow-left',
      ),
      botao(
        'dir',
        'Direita',
        () => mudar('p' + j, Math.min(4, valor(d, 'p' + j) + 1)),
        false,
        'arrow-right',
      ),
      botao(
        'obstaculo',
        ['Rampa', 'Tronco', 'Degrau'][d.obstaculo]!,
        () => mudar('obstaculo', (d.obstaculo + 1) % 3),
        false,
        'box',
      ),
      id === 4 &&
        botao(
          'vento',
          ['Oeste', 'Calmo', 'Leste'][d.vento]!,
          () => mudar('vento', (d.vento + 1) % 3),
          false,
          'wind',
        ),
    )
    controleDePista({ e, d, linha, botao, mudar })
    const falha = falhaPista(id, d)
    linha(
      ...['andar', 'pular', 'tempo'].map((modo, i) =>
        botao(
          modo,
          [id === 4 ? 'Passarela' : 'Raízes', id === 4 ? 'Com vento' : 'Copas', 'Contra o relógio'][
            i
          ]!,
          () => {
            if (falha >= 0) {
              e.selecionado = falha
              e.recado =
                'Revise ' +
                passos[falha] +
                '. Aproxime ou abaixe a peça. Você pode guardar o rascunho.'
              return
            }
            correr(modo)
          },
          false,
          ['footprints', 'arrow-up', 'timer'][i],
          i === 1,
        ),
      ),
    )
    return [
      'Escolha uma peça e mova no terreno. Teste com seu avatar.',
      falha >= 0
        ? 'Aproxime ' + passos[falha] + ' da peça anterior.'
        : n >= 4
          ? 'Teste sem saltos e depois pelo alto.'
          : 'Siga as marcas até a chegada.',
    ]
  }
  linha(
    escolher('altura', ['Raiz', 'Galho', 'Copa']),
    botao(
      'cipo',
      'Cipó · ' + (d.cipo + 1),
      () => mudar('cipo', (d.cipo + 1) % 3),
      false,
      'chevrons-up',
    ),
  )
  linha(bits('tabuas', ['Tábua 1', 'Tábua 2', 'Tábua 3']))
  const iniciar = (baixo: boolean) => {
    if (!baixo && (d.altura !== d.cipo || d.tabuas !== 7)) {
      animar(
        e,
        d.tabuas !== 7
          ? 'Há uma abertura na ponte.'
          : 'O cipó e a ponte ficaram em alturas diferentes.',
      )
      return
    }
    e.travessia = baixo ? 'trilha' : id === 13 ? 'esquilo' : 'copa'
    d.ninho = baixo ? 1 : 2
    animar(
      e,
      id === 13
        ? 'Veja as pegadas novas nas tábuas.'
        : 'O ninho está junto da folha dourada. Observe pelo visor.',
    )
  }
  linha(
    id === 5 && botao('trilha', 'Trilha baixa', () => iniciar(true), false, 'footprints'),
    testar(id === 13 ? 'Chamar esquilo' : 'Usar elevador', () => iniciar(false)),
    e.travessia &&
      botao(
        'ninho',
        id === 13 ? 'Ler as marcas' : 'Ver o ninho',
        () => {
          if (!e.chegou) {
            e.recado = 'Acompanhe a travessia primeiro.'
            return
          }
          e.visor = 2
          e.concluido = true
          e.recado =
            id === 13
              ? 'As marcas ligam as duas árvores.'
              : 'Você registrou o ninho no alto da clareira.'
        },
        false,
        'eye',
      ),
  )
  return [
    id === 13
      ? 'Ligue os galhos para o esquilo.'
      : 'Procure a folha dourada por cima ou por baixo.',
    'Alinhe os níveis e complete as três tábuas. A trilha também chega ao ninho.',
  ]
}
