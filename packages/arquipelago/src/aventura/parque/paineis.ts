import type { Botao, Estado, Faixa } from '../contratos'
import type { Avancar, Icone, Linha, Menu, Painel } from '../interface/tipos'
import { atracoes, simbolos } from '../passeios'
export const salas: Record<string, [string, number, number, string]> = {
  patio: ['Salão real', 112, -96, 'castle'],
  biblioteca: ['Biblioteca', 102, -103, 'book-open'],
  escada: ['Torre do Sol', 122, -102, 'chevrons-up'],
  real: ['Trono', 112, -106, 'star'],
  passagem: ['Passagem secreta', 102, -110, 'gem'],
  saida: ['Sair do castelo', 112, -82, 'door-open'],
}
export function paineisDoParque({
  b,
  band,
  go,
  g,
  ico,
  visita,
  ler,
}: {
  b: Botao
  band: number
  go: Avancar
  g: Estado
  ico: Icone
  visita: typeof import('../passeios').visitas[Faixa]
  ler: () => { localAtual: string; sequencia: string; acao: string; aviso: string }
}) {
  function painelLocal(): Painel {
    const { localAtual, sequencia, acao } = ler()
    const atracao = atracoes.find((a) => a.id === localAtual)
    const mais = b('parque', 'Parque', 'ferris-wheel')
    if (atracao)
      return [
        atracao.nome,
        acao
          ? ''
          : band === 0
            ? 'Entre a pé ou toque em Brincar.'
            : 'Explore a pé ou use o atalho.',
        go('embarcar', acao || 'Brincar', 'play') + mais,
      ]
    const salasBtn = b('castelo', 'Salas', 'castle')
    switch (localAtual) {
      case 'parque':
        return [
          'Parque de diversões',
          (g.brinquedos?.length ?? 0) + ' de ' + atracoes.length + ' brinquedos',
          go('parque', 'Brinquedos', 'ticket'),
        ]
      case 'castelo':
        return ['Castelo do Sol', '', go('sala:patio', 'Entrar', 'door-open')]
      case 'trono':
        return ['Trono real', '', go('sentar', 'Sentar', 'star') + salasBtn]
      case 'torre':
        return ['Torre do Sol', '', go('subir', 'Subir', 'chevrons-up') + salasBtn]
      case 'mirante':
        return [
          'Torre da Lua',
          '',
          go('olhar', 'Ver o parque', 'eye') + b('descer', 'Descer', 'arrow-down'),
        ]
      case 'passarela':
        return [
          'Passarela das torres',
          'Siga até a luneta na outra ponta.',
          go('descer', 'Descer', 'arrow-down'),
        ]
      case 'livros':
        return [
          'Biblioteca',
          g.castelo ? 'A estante se abriu.' : 'Há um segredo nos livros.',
          (g.castelo
            ? go('sala:passagem', 'Passar')
            : go('enigma', sequencia ? 'Continuar' : 'Investigar', 'book-open')) + salasBtn,
        ]
      case 'tesouro':
        return [
          g.castelo === 2 ? 'Tesouro encontrado!' : 'Tesouro do castelo',
          '',
          (g.castelo === 2 ? '' : go('tesouro', 'Abrir', 'gift')) + salasBtn,
        ]
      default:
        return [
          'Salão real',
          'Explore as salas e procure a passagem.',
          go('castelo', 'Salas', 'castle'),
        ]
    }
  }
  function menuLocal(id: string, row: Linha): Menu {
    const { localAtual, sequencia, aviso } = ler()
    if (id === 'parque')
      return [
        'Parque de diversões',
        '<p class="selos">' +
          ico('ticket') +
          ' ' +
          (g.brinquedos?.length ?? 0) +
          ' de ' +
          atracoes.length +
          ' brinquedos visitados</p><p>' +
          visita.ajuda +
          '</p><div class="atracoes">' +
          atracoes
            .map((a, i) =>
              b(
                'estacao:' + a.id,
                a.nome,
                g.brinquedos?.includes(i) ? 'circle-check' : a.icone,
                g.brinquedos?.includes(i) ? 'selected' : '',
                'aria-label="' + a.nome + (g.brinquedos?.includes(i) ? ', visitado' : '') + '"',
              ),
            )
            .join('') +
          '</div>',
      ]
    if (id === 'cavalos')
      return [
        'Escolha um cavalinho',
        '<div class="atracoes">' +
          ['Coral', 'Dourado', 'Verde', 'Azul', 'Violeta', 'Rosa']
            .map((cor, i) => b('cavalo:' + i, '<i class="sela"></i>' + cor))
            .join('') +
          '</div>',
      ]
    if (id === 'castelo')
      return [
        'Castelo do Sol',
        (g.castelo
          ? row('repetir', 'Refazer o enigma', 'Sua passagem continua aberta.', 'rotate-ccw')
          : '') +
          Object.entries(salas)
            .map(([k, [nome, , , ic]]) =>
              k === 'passagem' && !g.castelo ? '' : row('sala:' + k, nome, '', ic),
            )
            .join(''),
      ]
    return [
      'O segredo da estante',
      '<p>' +
        visita.pista +
        '</p><p role="status">' +
        (aviso || (sequencia ? 'Continue de onde parou.' : 'Escolha os símbolos na ordem.')) +
        '</p><div class="simbolos">' +
        simbolos.map((n, i) => b('simbolo:' + i, n, ['sun', 'moon', 'star'][i])).join('') +
        '</div><p>' +
        sequencia.length +
        ' de ' +
        visita.codigo.length +
        '</p><div class="passos" aria-label="Símbolos escolhidos">' +
        Array.from(visita.codigo, (_, i) => {
          const n = sequencia[i]
          return n === undefined
            ? '<span>' + (i + 1) + '</span>'
            : '<span class="feito" role="img" aria-label="' +
                simbolos[+n] +
                '">' +
                ico(['sun', 'moon', 'star'][+n]!) +
                '</span>'
        }).join('') +
        '</div>' +
        row('pista', 'Ver sequência', '', 'lightbulb'),
    ]
  }

  return { painelLocal, menuLocal }
}
