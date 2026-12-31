import { animar, nomes, tem, testarRio } from '../autoria'
import type { Painel } from './painel'

export function luz({
  e,
  rioGuardado,
  d,
  n,
  id,
  linha,
  botao,
  testar,
  mudar,
  escolher,
  bits,
}: Painel<0 | 1 | 2>) {
  if (id === 0) {
    const avancado = n >= 4
    const marca = (k: number, i: number) => {
      d.marcas |= 1 << i
      if (i === 1 && n === 1) d.final = k
    }
    const mapa = [
      'Onde a estrela encaixa?',
      'Primeiro o cais. E depois?',
      'Qual placa vem antes da curva?',
      'Por que o barco voltou?',
      'E se a boia fechar a curva?',
      'A rota funciona sem cor e sem som?',
      'Búzio e Estrelinha conseguem passar?',
    ]
    const base = n === 3
    if (base && !d.marcas) {
      d.marcas = 7
      d.sinal = 0
    }
    if (!tem(d.marcas, 0) || d.sinal !== 0 || n === 0) {
      linha(
        ['Estrela', 'Lua'].map((v, i) =>
          botao(
            'reflexo' + i,
            v,
            () => {
              mudar('sinal', i)
              marca(i, 0)
              e.visor = 1
              if (!i && n === 0) {
                d.cais = 0
                d.curva = 1
                d.final = 2
                d.marcas = 7
              }
            },
            tem(d.marcas, 0) && d.sinal === i,
            i ? 'moon' : 'star',
          ),
        ),
      )
    } else {
      const ponto = e.etapa === 0 ? 'cais' : e.etapa === 1 ? 'curva' : 'final'
      if ((n > 1 && !base) || e.avancada)
        linha(
          ['Cais', 'Curva', 'Abrigo'].map((v, j) =>
            botao(
              'ponto' + j,
              v,
              () => {
                e.etapa = j
              },
              j === e.etapa,
              j === 0 ? 'anchor' : j === 1 ? 'route' : 'house',
            ),
          ),
        )
      if (!base || e.avancada)
        linha(
          nomes.map((v, i) =>
            botao(
              'margem' + i,
              (n === 1 ? ['Cais', 'Curva'][e.etapa] + ' · ' : '') + v,
              () => {
                mudar(ponto, i)
                marca(i, e.etapa + 1)
                if (e.etapa === 0) {
                  e.etapa = 1
                  e.recado = 'Saída marcada. Agora escolha a curva.'
                } else if (n === 1) {
                  d.final = i
                  e.recado = 'Veja o trecho do cais até a curva.'
                }
              },
              d[ponto] === i && tem(d.marcas, e.etapa + 1),
            ),
          ),
        )
      if (n >= 2)
        linha(
          botao(
            'placas',
            d.ordem ? 'Curva → Cais' : 'Cais → Curva',
            () => mudar('ordem', d.ordem ? 0 : 1),
            false,
            'rotate-cw',
          ),
          n >= 5 &&
            botao(
              'contraste',
              d.contraste ? 'Com contorno' : 'Sem contorno',
              () => {
                mudar('contraste', 1 - d.contraste)
                e.mono = true
              },
              !!d.contraste,
              'eye',
            ),
        )
    }
    if (n === 0 && d.marcas === 7 && !e.avancada)
      linha(
        botao('rota', 'Desenhar a curva', () => {
          e.avancada = true
          e.etapa = 1
        }),
      )
    if (n === 0 && e.avancada) linha(escolher('curva', nomes))
    if (n !== 1 || tem(d.marcas, 2))
      linha(
        escolher('luz', ['Refúgio', 'Desfile']),
        testar('Soltar', () => {
          if (n >= 5) e.mono = true
          testarRio(e)
          if (avancado && d.ensaio) e.etapa = 1
        }),
      )
    else linha(testar('Soltar', () => testarRio(e)))
    if (d.ensaio && avancado)
      linha(
        botao(
          'comparar',
          e.comparar ? 'Ver o desvio' : 'Ver a primeira curva',
          () => {
            e.comparar = !e.comparar
            e.tempo = 0
          },
          e.comparar,
          'route',
        ),
      )
    return [
      mapa[n],
      [
        'Escolha a estrela. A Capi completa a curva.',
        'Marque o cais e depois uma margem na curva.',
        'Escolha a estrela e ordene as placas do cais para a curva.',
        'Solte e veja a seta. Toque nas placas para inverter.',
        'Teste a primeira curva e mude só o trecho fechado.',
        'Use o contorno e desvie da boia sem usar cor.',
        'Comece com luz baixa e contorno. Desvie da boia e acenda o desfile.',
      ][n],
    ]
  }
  if (id === 1) {
    if (rioGuardado && (e.concluido || e.revendo)) {
      const alvo = rioGuardado.curva ?? 0
      const nomes = ['Esquerda', 'Centro', 'Direita']
      linha(
        nomes.map((nome, i) =>
          botao(
            'dobra' + i,
            nome,
            () => {
              e.rodar = true
              e.tempo = 0
              if (i !== alvo) {
                e.recado =
                  n < 2
                    ? 'Olhe a estrela. Escolha ' + nomes[alvo] + '.'
                    : 'A dobra não encaixou. Compare a curva do barco com a sombra na margem.'
                return
              }
              d.tracoIris = i + 1
              e.concluido = true
              e.recado =
                'Os dois desenhos de Íris se encaixaram! Estreie para levar as pegadas do lago até a festa.'
            },
            d.tracoIris === i + 1,
            'star',
          ),
        ),
      )
    }
    const seco = !!d.chuva
    const alvo = seco ? 5 : n === 0 ? 2 : n === 1 ? 3 : 6
    linha(bits('folhas', ['Folha do cais', 'Folha da pedra', 'Folha do lago']))
    if (n >= 1)
      linha(
        botao(
          'pegadas',
          d.pegadas === 2
            ? 'Pegadas ligadas'
            : d.pegadas
              ? 'Seguir até o lago'
              : 'Seguir a primeira pegada',
          () => mudar('pegadas', Math.min(2, d.pegadas + 1)),
          d.pegadas === 2,
          'footprints',
        ),
        botao(
          'luar',
          d.luas ? 'Baixar luz' : 'Acender luz',
          () => mudar('luas', d.luas ? 0 : 2),
          !d.luas,
          'moon',
        ),
      )
    if (n >= 2) linha(escolher('ordem', ['Pedra → Lago', 'Lago → Pedra']))
    linha(
      testar('Chamar o sapo', () => {
        const falta = alvo & ~d.folhas
        if (falta || (n >= 1 && d.pegadas < 2) || (n >= 2 && d.ordem === 1) || (n >= 3 && d.luas)) {
          animar(
            e,
            falta
              ? 'Falta sombra ' + (falta & 1 ? 'no cais.' : falta & 2 ? 'na pedra.' : 'no lago.')
              : d.pegadas < 2
                ? 'O rastro termina antes do lago.'
                : d.ordem === 1
                  ? 'A placa aponta de volta.'
                  : 'O clarão esconde a pegada.',
          )
          return
        }
        if (n >= 4 && !seco) {
          d.chuva = 1
          d.folhas = 4
          animar(e, 'Choveu. A pedra sumiu. Crie uma passagem seca entre o cais e o lago.')
          return
        }
        if (n >= 5) e.mono = true
        animar(
          e,
          rioGuardado
            ? 'Onde está a estrela da curva do barco? Una os desenhos de Íris.' +
                (n < 2
                  ? ' Escolha ' + ['Esquerda', 'Centro', 'Direita'][rioGuardado.curva ?? 0] + '.'
                  : '')
            : 'O sapo passou pela sombra. Uma pegada apareceu na margem.',
          true,
        )
      }),
    )
    return [
      seco
        ? 'A pedra está coberta de água. Por onde passar?'
        : 'Cubra o caminho do sapo com folhas.',
      (seco
        ? 'Cubra o cais e o lago.'
        : n === 0
          ? 'Toque na folha da pedra.'
          : 'Siga as pegadas e cubra as marcas.') + (n >= 3 ? ' Baixe a luz.' : ''),
    ]
  }
  linha(
    botao(
      'altura',
      d.ambiente ? 'Trilha de cima' : 'Trilha de baixo',
      () => mudar('ambiente', 1 - d.ambiente),
      !!d.ambiente,
      'chevrons-up',
    ),
  )
  linha(bits(d.ambiente ? 'alto' : 'baixo', ['Luz do cais', 'Luz do arco', 'Luz da praça']))
  linha(
    testar('Ensaiar', () => {
      if (d.baixo & 2) {
        animar(e, 'Búzio parou. Apague a luz debaixo do arco.')
        return
      }
      if (!d.alto || (n >= 2 && (d.alto & 5) !== 5)) {
        animar(e, 'Estrelinha precisa de luz do cais até a praça.')
        return
      }
      if (n >= 4 && !d.ensaio) {
        d.ensaio = 1
        e.visor = 1
        animar(e, 'Veja o caminho do abrigo e confirme o segundo ensaio.')
        return
      }
      animar(e, 'Estrelinha guia o desfile. O túnel de sombra ficou livre para Búzio.', true)
    }),
  )
  return [
    'Sobreponha os dois desenhos da Íris.',
    'Acenda o cais e a praça em cima. Deixe o arco de baixo apagado.',
  ]
}
