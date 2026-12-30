import {
  animar,
  cores,
  cultivos,
  especies,
  falhaPista,
  familias,
  nomes,
  ordens,
  passos,
  pista,
  proxima,
  resumo,
  revisar,
  sequencia,
  tem,
  testarRio,
} from './autoria'
import { escolherCaminho, passoSolar, salasDoSol } from './caminhoDoSol'
import { locais } from './expedicoes'
import { feira } from './feira'
import { atracoes } from './passeios'
import { controleDePista } from './percursoLivre'
import { festa, observar } from './vida'

// As ações da oficina também são as ações acessíveis pelo teclado. Cada clique
// altera o próprio modelo da cena. Só a estreia substitui a versão publicada.
export function oficina(e, contexto) {
  const { id, d, n } = e
  const linhas = [],
    acoes = new Map()
  function botao(chave, nome, acao, selecionado = false, icone = '', principal = false) {
    acoes.set(chave, acao)
    return { chave, nome, selecionado, icone, principal }
  }
  function linha(...itens) {
    linhas.push(itens.flat().filter(Boolean))
  }
  const mudar = (k, v) =>
    revisar(e, () => {
      d[k] = v
      if (pista(id)) {
        d.ensaio = 0
        e.rastro = []
        e.inverterVento = false
      }
    })
  const escolher = (k, nomes, funcao) =>
    nomes.map((nome, i) =>
      botao(
        k + i,
        nome,
        () => {
          mudar(k, i)
          funcao?.(i)
        },
        d[k] === i,
      ),
    )
  const bits = (k, nomes) =>
    nomes.map((nome, i) => botao(k + i, nome, () => mudar(k, d[k] ^ (1 << i)), tem(d[k], i)))
  const testar = (nome, acao, icone = 'play') => botao('testar', nome, acao, false, icone, true)
  const estado = { ...contexto, botao, linha, mudar, escolher, bits, testar, e, d, n, id }
  const [convite, ajuda] =
    id <= 2
      ? luz(estado)
      : id <= 5 || id === 13 || id === 21
        ? vento(estado)
        : id <= 8
          ? id === 8
            ? feira(estado)
            : jardim(estado)
          : id <= 11 || id === 22
            ? cena(estado)
            : campo(estado)
  if (id >= 12 && id <= 17) {
    if (e.campo) {
      linhas.length = 0
      acoes.clear()
    }
    observar(estado)
  }
  if (id === 10) festa(estado)
  return { linhas, acoes, convite, ajuda }
}
function luz({ e, rioGuardado, d, n, id, linha, botao, testar, mudar, escolher, bits }) {
  if (id === 0) {
    const avancado = n >= 4
    const marca = (k, i) => {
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
      const alvo = rioGuardado.curva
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
                  ? ' Escolha ' + ['Esquerda', 'Centro', 'Direita'][rioGuardado.curva] + '.'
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
function vento({ e, d, n, id, linha, botao, testar, mudar, escolher, bits, correr }) {
  if (id === 3) {
    linha(
      escolher('cauda', ['Curta', 'Dupla', 'Longa']),
      botao(
        'pano',
        'Pipa ' + cores[d.pano].toLowerCase(),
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
        ['Oeste', 'Sul', 'Leste'][d.vento],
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
  if (pista(id)) {
    const j = e.selecionado
    linha(
      passos.map((v, i) =>
        botao(
          'pad' + i,
          i === 0 ? 'Partida' : i === 6 ? 'Fim' : String(i),
          () => {
            e.selecionado = i
            e.recado = passos[i]
          },
          i === j,
        ),
      ),
    )
    linha(
      botao(
        'esq',
        'Esquerda',
        () => mudar('p' + j, Math.max(0, d['p' + j] - 1)),
        false,
        'arrow-left',
      ),
      botao(
        'dir',
        'Direita',
        () => mudar('p' + j, Math.min(4, d['p' + j] + 1)),
        false,
        'arrow-right',
      ),
      botao(
        'obstaculo',
        ['Rampa', 'Tronco', 'Degrau'][d.obstaculo],
        () => mudar('obstaculo', (d.obstaculo + 1) % 3),
        false,
        'box',
      ),
      id === 4 &&
        botao(
          'vento',
          ['Oeste', 'Calmo', 'Leste'][d.vento],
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
          ],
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
  const iniciar = (baixo) => {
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
function jardim({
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
}) {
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
    const fazer = (acao) => {
      const j = e.selecionado
      const texto = cultivar([[j, acao]])
      if (!texto) return
      if (acao === 'colher') {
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
          const ops = livro.canteiros.flatMap((c, i) =>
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
function cena({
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
  paginas,
  projeto,
  expor,
  externo,
  caminhar,
}) {
  if (id === 9 || id === 22) {
    const etapa = d.etapa
    if (escolherCaminho({ e, d, linha, botao, caminhar })) {
      e.concluido = false
      const sala = salasDoSol[passoSolar(d)]
      return [sala.pista, n < 3 ? sala.pista : sala.curta]
    }
    if (etapa === 0)
      linha(
        escolher('angulo', ['Oeste', 'Torre', 'Praia']),
        testar('Refletir', () => {
          if (d.angulo !== 1) {
            animar(e, 'O feixe não alcançou a janela. Procure a torre.')
            return
          }
          d.etapa = 1
          d.achados = 0
          animar(e, 'No salão, o feixe desenhou parte de uma estrela. Vá à biblioteca.')
        }),
      )
    if (etapa === 1)
      linha(
        botao(
          'livro',
          'Abrir livro vazado',
          () => {
            d.etapa = 2
            e.recado = 'Na biblioteca, encontre o recorte da torre.'
          },
          false,
          'book-open',
          true,
        ),
      )
    if (etapa === 2)
      linha(
        escolher('molde', ['Estrela', 'Seta', 'Lua']),
        testar('Levar ao mirante', () => {
          if (d.molde !== 0) {
            e.recado = 'As pontas não encaixam na janela do salão.'
            return
          }
          d.etapa = 3
          e.recado = 'Faça a roda da praça caber na janela do molde.'
        }),
      )
    if (etapa === 3)
      linha(
        botao('girar', 'Girar molde', () => mudar('torre', (d.torre + 1) % 3), false, 'rotate-cw'),
        botao('alinhar', 'Mover visor', () => mudar('janela', (d.janela + 1) % 3), false, 'move'),
        testar('Projetar no pátio', () => {
          if (d.torre !== 1 || d.janela !== 1) {
            e.recado = d.janela !== 1 ? 'Centralize o visor na roda.' : 'Gire a ponta para o alto.'
            return
          }
          d.etapa = 4
          animar(e, 'A sombra revelou o palco do Sol. Ele vai aparecer em cada estreia.', true)
        }),
      )
    if (etapa === 4) linha(escolher('finale', ['Estrela', 'Seta', 'Lua']))
    if (etapa === 4)
      linha(
        botao('voltar', 'Voltar ao espelho', () => mudar('etapa', 0), false, 'undo-2'),
        botao(
          'palco',
          'Levantar o palco',
          () => animar(e, 'O espetáculo pode começar.', true),
          false,
          'sun',
          true,
        ),
      )
    return [
      [
        'Gire o espelho da curva leste.',
        'Siga o feixe até o salão.',
        'Que figura está faltando?',
        'Alinhe o recorte com a roda.',
        'A sombra chegou ao pátio.',
      ][etapa],
      'Torre, estrela, visor central e ponta para cima.',
    ]
  }
  if (id === 10) {
    const k = ['ceu', 'ritmo', 'fim'][e.selecionado]
    const selecionadas = proxima(d)
    linha(
      ordens[d.ordem].map((j, i) =>
        botao(
          'ato' + j,
          i + 1 + ' · ' + atracoes[selecionadas[j]].nome,
          () => {
            e.selecionado = j
            e.recado = ''
          },
          e.selecionado === j,
          atracoes[selecionadas[j]].icone,
        ),
      ),
      botao(
        'ordem',
        'Trocar ordem',
        () => {
          mudar('ordem', (d.ordem + 1) % 6)
          d.ensaio = 0
        },
        false,
        'shuffle',
      ),
    )
    linha(
      familias[e.selecionado].map((x, i) =>
        botao(
          k + i,
          atracoes[x].nome,
          () => {
            mudar(k, i)
            d.ensaio = 0
          },
          d[k] === i,
        ),
      ),
      botao(
        'solo',
        'Só este ato',
        () => {
          e.solo = e.selecionado
          e.pausa = false
          animar(e, atracoes[selecionadas[e.selecionado]].nome + ' em cena.')
        },
        false,
        'play',
      ),
    )
    const pontos = ['Praça', 'Roda', 'Castelo']
    linha(
      botao(
        'luz',
        tem(d.fontes, e.selecionado) ? 'Apagar foco' : 'Acender foco',
        () => {
          mudar('fontes', d.fontes ^ (1 << e.selecionado))
          d.ensaio = 0
        },
        false,
        'sun',
      ),
      botao('dia', d.dia ? 'Entardecer' : 'Dia', () => mudar('dia', 1 - d.dia), false, 'moon'),
      botao(
        'pulso',
        ['Lento', 'Médio', 'Rápido'][d.pulso],
        () => mudar('pulso', (d.pulso + 1) % 3),
        false,
        'timer',
      ),
      botao(
        'pausa',
        e.pausa ? 'Continuar' : 'Congelar',
        () => {
          e.pausa = !e.pausa
        },
        e.pausa,
        'pause',
      ),
    )
    linha(
      pontos.map((v, i) =>
        botao(
          'ver' + i,
          v + (tem(d.ensaio, i) ? ' ✓' : ''),
          () => {
            e.visor = i
            e.recado = 'Vista da ' + v + '. Confira o ensaio.'
          },
          e.visor === i,
        ),
      ),
      testar('Ensaiar', () => {
        e.solo = -1
        e.pausa = false
        const luz = [0, 1, 2].filter((i) => tem(d.fontes, i)).length
        if (!luz || (n >= 5 && luz !== 2)) {
          animar(
            e,
            n >= 5
              ? 'Use só dois focos para os três atos.'
              : 'Acenda um foco para iluminar a praça.',
          )
          return
        }
        d.ensaio |= 1 << e.visor
        const vistas = [0, 1, 2].filter((i) => tem(d.ensaio, i)).length
        const ok = vistas >= (n >= 5 ? 3 : n >= 2 ? 2 : 1)
        animar(
          e,
          ok ? 'Estreia pronta. A ordem muda o final.' : 'Faça outro ensaio de um ponto diferente.',
          ok,
        )
      }),
    )
    externo?.(linha, botao)
    return [
      'Monte os três atos. Escolha cada brinquedo e ensaie.',
      n >= 5
        ? 'Apague um foco. Teste da praça, da roda e do castelo.'
        : 'Troque a ordem, congele e compare os pontos de vista.',
    ]
  }
  const obras = paginas.filter((p) => p.atual && p.id !== 11)
  linha(
    [0, 1, 2].map((i) =>
      botao(
        'quadro' + i,
        d.ensaio & (1 << i)
          ? locais[d['quadro' + i]].nome + (tem(d.versoes, i) ? ' · Estreia' : ' · Atual')
          : 'Quadro ' + (i + 1),
        () => {
          e.selecionado = i
          e.exposicao = null
          e.recado = ''
        },
        e.selecionado === i,
        'palette',
      ),
    ),
  )
  linha(
    obras.map((p) =>
      botao(
        'pendurar' + p.id,
        locais[p.id].nome,
        () => {
          mudar('quadro' + e.selecionado, p.id)
          d.versoes &= ~(1 << e.selecionado)
          e.exposicao = null
          d.ensaio |= 1 << e.selecionado
          e.selecionado = (e.selecionado + 1) % 3
        },
        false,
        locais[p.id].icone,
      ),
    ),
  )
  const atual = d['quadro' + e.selecionado]
  linha(
    tem(d.ensaio, e.selecionado) &&
      obras.some((p) => p.id === atual && p.primeira) &&
      botao(
        'versaoParede',
        tem(d.versoes, e.selecionado) ? 'Pendurar atual' : 'Pendurar estreia',
        () => mudar('versoes', d.versoes ^ (1 << e.selecionado)),
        tem(d.versoes, e.selecionado),
        'palette',
      ),
    obras.length < 3 &&
      !e.visitante &&
      botao(
        'criar',
        'Criar uma obra',
        () => projeto([0, 3, 6].find((i) => !obras.some((p) => p.id === i)) ?? 0),
        false,
        'plus',
      ),
    !e.visitante &&
      tem(d.ensaio, e.selecionado) &&
      botao('comparar', 'Ver antes e depois', () => expor(atual), false, 'eye'),
    botao(
      'bandeira',
      'Minha bandeira',
      () => {
        e.bandeira = ((e.bandeira || 0) % 3) + 1
        e.recado = ['Morada', 'Farol', 'Dirigível'][e.bandeira - 1]
      },
      false,
      'flag',
    ),
    testar('Expor', () => {
      const ids = [d.quadro0, d.quadro1, d.quadro2]
      if (
        d.ensaio !== 7 ||
        new Set(
          ids.map((v, i) => {
            const p = obras.find((p) => p.id === v)
            const k = tem(d.versoes, i) ? 'primeira' : 'atual'
            return v + JSON.stringify(p?.desenhos?.[k] ?? p?.[k])
          }),
        ).size !== 3 ||
        !ids.every((i) => obras.some((p) => p.id === i))
      ) {
        e.recado = 'Escolha três obras ou versões diferentes do seu acervo.'
        return
      }
      e.bandeira = 0
      animar(e, 'Íris deixou o lápis. Este segundo mapa é seu.', true)
    }),
  )
  return [
    'Pendure três obras. Para expor duas versões, escolha a mesma obra em dois quadros e mude um para a estreia.',
    'Escolha um quadro e depois uma obra. Você pode guardar o museu incompleto.',
  ]
}
function campo({ e, d, n, id, linha, botao, testar, mudar, escolher, bits }) {
  switch (id) {
    case 12:
      linha(
        botao(
          'pena',
          'Seguir a pena',
          () => {
            mudar('juncos', 1)
            e.recado = 'A pena girou perto das folhas. Os patinhos estão escondidos.'
          },
          false,
          'wind',
        ),
        escolher('visor', ['Banco', 'Margem', 'Juncos']),
      )
      linha(
        testar('Observar', () => {
          d.filhotes = d.juncos && d.visor === 2 ? 1 : 0
          animar(
            e,
            d.filhotes
              ? 'O pato voltou com dois filhotes. A canoa ainda tem passagem.'
              : 'O pato ouviu passos. Procure o esconderijo da pena.',
            !!d.filhotes,
          )
        }),
      )
      return ['Uma pena gira junto ao lago.', 'Siga a pena e use o visor atrás dos juncos.']
    case 14:
    case 20: {
      const alvo = id === 14 ? 3 : 5
      linha(bits('telhado', ['Folha oeste', 'Folha do meio', 'Folha leste']))
      linha(
        botao(
          'chuva',
          d.chuva ? 'Parar chuva' : 'Fazer chover',
          () => mudar('chuva', 1 - d.chuva),
          !!d.chuva,
          'droplet',
        ),
        testar(id === 14 ? 'Chamar o coelho' : 'Ver os brotos', () => {
          d.seco = Number(!!d.chuva && (d.telhado & alvo) === alvo)
          animar(
            e,
            !d.chuva
              ? 'Teste com chuva.'
              : !d.seco
                ? 'Uma poça ainda molha o caminho.'
                : id === 14
                  ? 'Um segundo coelho cruzou pelo caminho seco!'
                  : 'Os brotos viraram uma cobertura na entrada da vila.',
            !!d.seco,
          )
        }),
      )
      return [
        id === 14 ? 'Ligue as pegadas ao redor da poça.' : 'Proteja os dois brotos da chuva.',
        id === 14 ? 'Cubra o oeste e o meio.' : 'Cubra as duas pontas.',
      ]
    }
    case 15:
      linha(
        escolher('posto', ['Trilha', 'Banco', 'Pedra'], () => {
          d.espera = 0
        }),
        botao(
          'esperar',
          'Ficar imóvel',
          () => {
            d.espera = d.posto ? Math.min(3, d.espera + 1) : 0
            animar(
              e,
              [
                'Os passos assustaram o cervo.',
                'As orelhas se levantaram.',
                'Ele olhou em volta.',
                'O cervo voltou a pastar.',
              ][d.espera],
            )
          },
          false,
          'eye',
        ),
      )
      linha(
        testar(
          'Registrar o gesto',
          () => {
            d.gesto = Number(d.espera === 3)
            animar(
              e,
              d.gesto ? 'Você registrou a volta ao pasto.' : 'Espere até o cervo abaixar a cabeça.',
              !!d.gesto,
            )
          },
          'camera',
        ),
      )
      return [
        'Observe de longe. O que se move primeiro?',
        'Escolha o banco ou a pedra. Fique imóvel por três observações.',
      ]
    case 16:
      linha(
        botao(
          'petala',
          'Seguir pétala ' + Math.min(3, d.petalas + 1),
          () => {
            mudar('petalas', Math.min(3, d.petalas + 1))
            e.recado =
              d.petalas < 3 ? 'Outra pétala caiu mais adiante.' : 'O rastro termina sob o toldo.'
          },
          false,
          'flower-2',
        ),
        botao(
          'toldo',
          'Girar toldo',
          () => mudar('sombra', (d.sombra + 1) % 3),
          false,
          'rotate-cw',
        ),
        testar('Olhar tronco', () => {
          d.tronco = Number(d.petalas === 3 && d.sombra === 2)
          animar(
            e,
            d.tronco
              ? 'O panda seguiu a sombra. O tronco tem uma lua!'
              : 'O panda ainda está na frente do desenho.',
            !!d.tronco,
          )
        }),
      )
      return [
        'Para onde as pétalas levaram o panda?',
        'Siga três pétalas e vire o toldo para o lado direito.',
      ]
    case 17:
      linha(escolher('entrada', ['Pela toalha', 'Pela cerca', 'Pelo lago']))
      linha(
        escolher('saida', ['Voltar', 'Cercado', 'Grupo']),
        testar('Soltar ovelha', () => {
          d.volta = Number(d.entrada === 1 && d.saida === 2)
          animar(
            e,
            d.volta
              ? 'Ela contornou a toalha e chegou ao grupo.'
              : d.entrada !== 1
                ? 'A toalha está no caminho.'
                : 'A segunda placa levou para longe dos amigos.',
            !!d.volta,
          )
        }),
      )
      return [
        'Use duas placas para contornar a toalha.',
        'Passe pela cerca e vire em direção ao grupo.',
      ]
    case 18:
      linha(bits('molhado', ['Molhar pedra A', 'Molhar pedra B']))
      linha(
        botao('pato', 'Pato', () => mudar('rastro', 1), d.rastro === 1, 'waves'),
        botao('sapo', 'Sapo', () => mudar('rastro', 2), d.rastro === 2, 'paw-print'),
        testar('Comparar', () => {
          d.pegada = Number(d.molhado === 3 && d.rastro === 2)
          animar(
            e,
            d.pegada
              ? 'A segunda pegada é do sapo! O desenho vai para a cabana.'
              : 'Molhe as duas pedras. Compare os dedos da segunda pegada.',
            !!d.pegada,
          )
        }),
      )
      return ['Quem atravessou depois do pato?', 'Veja os dedos abertos do sapo na segunda pedra.']
    case 19:
      linha(
        botao(
          'banco',
          d.banco ? 'Levantar' : 'Sentar no banco',
          () => {
            mudar('banco', 1 - d.banco)
            e.visor = d.banco ? 1 : 0
          },
          !!d.banco,
          'eye',
        ),
        botao(
          'girar',
          'Girar visor',
          () => mudar('angulo', (d.angulo + 1) % 3),
          false,
          'rotate-cw',
        ),
        testar(
          'Fotografar',
          () => {
            d.lua = Number(d.banco && d.angulo === 1)
            animar(
              e,
              d.lua ? 'Os arcos fecharam a lua no reflexo.' : 'Uma metade ficou fora do visor.',
              !!d.lua,
            )
            if (d.lua) e.fotoPendente = 4
          },
          'camera',
        ),
      )
      return ['Feche a lua entre os dois arcos.', 'Sente no banco e centralize o reflexo.']
  }
}
