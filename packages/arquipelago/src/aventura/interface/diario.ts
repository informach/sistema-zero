import type { Pagina } from '../expedicoes'
import type { Diario, Linha, Menu } from './tipos'

type Versao = 'rascunho' | 'atual' | 'primeira' | 'anterior'
type Previa = (p: Pagina, versao?: Versao) => string

import { especies as bichos, desenho, resumo } from '../autoria'
import { caderno, dupla, finais, marcas } from '../bilhetes'
import { miniatura } from '../cartoes'
import { locais } from '../expedicoes'
import { cuidadosDoBosque } from '../habitats'
import { rastros } from '../vida'

const temporadas = ['Luz', 'Vento', 'Jardim', 'Cena']
const titulo = (id: number, j: number, n: number) => locais[id]!.grupos[j]!.split('|')[n + 1]
const assinatura = (id: number, v: number[]) => v.map((n, j) => titulo(id, j, n)).join(' · ')

export function diario({
  praca,
  faixa,
  mapa,
  pagina,
  liberado,
  concluidas,
  g,
  livro,
  sinais,
  b,
  go,
  leitura,
}: Diario &
  Omit<ReturnType<typeof import('../oficinas/paginas').paginasDoDiario>, 'guardar'> & {
    praca: { menu(id: string, row: Linha, previa: Previa): Menu | undefined }
    leitura: boolean
  }) {
  function previa(p: Pagina, versao: Versao = p.rascunho ? 'rascunho' : 'atual') {
    if (!p[versao]) return ''
    const r = versao === 'rascunho'
    return miniatura(
      p.id,
      desenho(
        p.id,
        r ? p.rascunho!.faixa : faixa,
        r ? p.rascunho!.pecas : p[versao],
        p.desenhos?.[versao],
      ),
    )
  }
  function registro(j: number) {
    const p = pagina(j + 12),
      d = p.desenhos?.atual
    const lugar = ['Lago', 'Casa na árvore', 'Vila', 'Clareira', 'Bosque Rosa', 'Piquenique'][j]
    const notas = rastros[j]!.map((texto, i) =>
      (d?.visitasCampo ?? 0) & (1 << i) ? ['Manhã', 'Tarde', 'Noite'][i] + ' · ' + texto : '',
    ).filter(Boolean)
    return [
      lugar,
      ...(d?.protecao ? [cuidadosDoBosque[j]![4]] : []),
      ...(notas.length ? notas : [p.atual ? locais[p.id]!.resultado : locais[p.id]!.convite]),
    ].join('<br>')
  }
  function menu(id: string, row: Linha, indice = -1): Menu | undefined {
    if (['montarPraca', 'escolherAto'].includes(id)) return praca.menu(id, row, previa)
    if (id === 'bilheteIris' && marcas[indice]) {
      const mask = mapa().bilhetes ?? 0,
        par = dupla(mask, indice)
      return [
        marcas[indice][2],
        '<p>' +
          marcas[indice][6] +
          '</p><p>' +
          (par ? finais[indice % 3] : 'Procure a marca irmã na outra ilha.') +
          '</p>' +
          (mask === 63
            ? '<p>Íris desembrulhou a receita. Bento assinou a carta de Vila Doce!</p>'
            : '') +
          row('segredos', 'Ler os bilhetes', 'Diário de Íris', 'book-open'),
      ]
    }
    if (id === 'boasVindas') {
      const ultima = mapa().ultima,
        p = ultima === undefined ? null : pagina(ultima)
      return [
        'Minha próxima aventura',
        (p && ultima !== undefined && liberado(ultima)
          ? '<div class="ultimaObra">' +
            previa(p) +
            '<p>Da última vez · ' +
            locais[ultima]!.nome +
            (p.rascunho ? ' · Rascunho' : ' · Estreia guardada') +
            '</p></div>'
          : '') +
          row('abrirProjeto:10', 'Quero brincar', 'Dirigir a festa no parque', 'ferris-wheel') +
          row('abrirProjeto:0', 'Quero descobrir', 'Seguir o reflexo sob a passarela', 'star') +
          (p && ultima !== undefined && liberado(ultima)
            ? row(
                'abrirProjeto:' + ultima,
                'Quero terminar o meu',
                resumo(
                  ultima,
                  desenho(
                    ultima,
                    p.rascunho?.faixa ?? faixa,
                    p.rascunho?.pecas ?? p.atual,
                    p.desenhos?.rascunho ?? p.desenhos?.atual,
                  ),
                ),
                'play',
              )
            : row('build', 'Quero construir', 'Abrir minha casa', 'house')) +
          row('close', 'Explorar livremente', 'Voltar à ilha', 'compass'),
      ]
    }

    const final = sinais.lembrancas.length === 4 && livro.paginas.length === 6 && sinais.bandeira
    const ultima = mapa().ultima
    const lista = (ids: number[]) =>
      ids
        .map((j) => {
          const l = locais[j]!,
            a = pagina(j)
          return liberado(j)
            ? row(
                'abrirProjeto:' + j,
                previa(a, id === 'museu' ? 'atual' : undefined) + l.nome,
                (a.rascunho ? 'Continuar · ' : a.atual ? 'Rever · ' : '') +
                  (l.ilha ? 'Bosque' : 'Faísca'),
                l.icone,
                !!a.atual,
              )
            : b('bloqueio', l.nome + ' · Acenda o Farol', 'lock-keyhole')
        })
        .join('')
    if (id === 'segundoMapa') {
      let html = '<p>Íris deixou dois desenhos do mesmo caminho. Descubra por quê.</p>'
      const recomendados = locais.map((l, i) => i).filter(liberado)
      const escolha = recomendados[Math.floor(Date.now() / 86400000) % recomendados.length]!
      html += row(
        'abrirProjeto:' + escolha,
        'Ideia de hoje',
        locais[escolha]!.nome,
        locais[escolha]!.icone,
      )
      if (ultima !== undefined && liberado(ultima)) {
        const p = pagina(ultima)
        html += row(
          'abrirProjeto:' + ultima,
          previa(p) + 'Continuar · ' + locais[ultima]!.nome,
          p.desenhos?.rascunho || p.desenhos?.atual
            ? resumo(ultima, desenho(ultima, faixa, null, p.desenhos.rascunho ?? p.desenhos.atual))
            : assinatura(ultima, p.rascunho?.pecas ?? p.atual ?? locais[ultima]!.desejo),
          'play',
        )
      }
      html +=
        row('boasVindas', 'Escolher meu passeio', 'Brincar, descobrir ou continuar', 'compass') +
        row('montarPraca', 'Estreia dos Lumis', 'Apresentar minhas criações na praça', 'sparkles') +
        row('ano', 'As doze aventuras', 'Luz, vento, jardim e cena', 'sun') +
        row(
          'bestiario',
          'Álbum de campo',
          bichos.filter((_, j) => pagina(j + 12).atual).length + ' de 6 comportamentos',
          'paw-print',
        ) +
        row('segredos', 'Caminhos secretos', 'Pegadas, ruínas e o palco do Sol', 'footprints') +
        row('museu', 'Meu acervo', concluidas().length + ' criações · Rever e refazer', 'house') +
        row(
          'cartasIris',
          'O segundo mapa',
          final ? 'Ler a continuação' : 'Depois da carta inteira da Íris',
          'notebook-pen',
        ) +
        row('book', 'Diário de aventuras', '', 'book-open')
      return ['O segundo mapa da Íris', html]
    }
    if (id === 'ano')
      return [
        'As doze aventuras',
        '<p>Comece por onde quiser. Todas as edições ficam aqui.</p>' +
          temporadas
            .map((n, k) => '<h3>' + n + '</h3>' + lista([k * 3, k * 3 + 1, k * 3 + 2]))
            .join('') +
          row('segundoMapa', 'Voltar', '', 'arrow-left'),
      ]
    if (id === 'bestiario')
      return [
        'Álbum de campo',
        bichos
          .map((n, j) =>
            row(
              'abrirProjeto:' + (12 + j),
              previa(pagina(j + 12)) + n,
              registro(j),
              locais[12 + j]!.icone,
              !!pagina(12 + j).atual,
            ),
          )
          .join('') + row('segundoMapa', 'Voltar', '', 'arrow-left'),
      ]
    if (id === 'segredos')
      return [
        'Caminhos secretos',
        '<p>Procure os sinais nos caminhos mais longos. Use as pistas ou visite os lugares diretamente.</p>' +
          lista([18, 19, 20, 21, 22]) +
          caderno(mapa().bilhetes ?? 0, faixa) +
          row('segundoMapa', 'Voltar', '', 'arrow-left'),
      ]
    if (id === 'museu') {
      const ids = concluidas().map((s) => s.id)
      return [
        'Meu acervo',
        (ids.length
          ? '<p>Escolha uma criação para rever a estreia ou criar outra versão.</p>' + lista(ids)
          : '<p>Suas estreias ficarão aqui. A primeira versão de cada projeto é preservada.</p>') +
          row('montarPraca', 'Estreia dos Lumis', 'Montar o espetáculo na praça', 'sparkles') +
          row('abrirProjeto:11', 'Montar minha exposição', 'Escolher obras e versões', 'palette') +
          row('ano', 'Brincar nas ilhas', '', 'sparkles') +
          row('segundoMapa', 'Voltar', '', 'arrow-left'),
      ]
    }
    if (id === 'cartasIris') {
      if (!final)
        return [
          'O primeiro mapa',
          '<p>Reúna as seis páginas, as quatro lembranças e a bandeira para ler a história desde o início. Você já pode brincar nas duas margens assim que abrir a ponte.</p>' +
            row('sinais', 'Os sinais da Íris', '', 'book-open') +
            row('segundoMapa', 'Voltar', '', 'arrow-left'),
        ]
      /** @type {[number,string,string][]} */ const capitulos: [number, string, string][] = [
        [
          0,
          'A carta molhada',
          'Búzio trouxe um papel que parecia em branco. Quando o barco entrou na sombra, vi a minha estrela torta. Eu tinha desenhado uma seta embaixo dela. Para onde será que apontava?',
        ],
        [
          1,
          'Onde a luz não chega',
          'Pitanga iluminou o caminho inteiro. Nada de sapo. Ipê cobriu uma lanterna com a folha e uma pegada apareceu. O sapo precisava da sombra para chegar ao lago.',
        ],
        [
          2,
          'Duas respostas',
          'Estrelinha queria uma festa. Búzio queria sossego. Sobrepus os papéis. Por cima, as luzes. Por baixo, um abrigo. O Cinza diminuiu quando deixei as duas respostas na mesma página.',
        ],
        [
          11,
          'A próxima página',
          'Vi seu símbolo no Farol e deixei meu lápis aqui. Este segundo mapa é seu. Quando voltar, desenhe outra vez por cima de uma cópia. Eu quero lembrar como começou. — Íris',
        ],
      ]
      let html = ''
      for (const [j, h, texto] of capitulos) {
        if (!pagina(j).atual) {
          html += row('abrirProjeto:' + j, h, locais[j]!.convite, locais[j]!.icone)
          break
        }
        html += '<h3>' + h + '</h3>' + previa(pagina(j), 'atual') + '<p>' + texto + '</p>'
        html += row(
          'abrirProjeto:' + j,
          'Revisitar · ' + locais[j]!.nome,
          [
            'Seu percurso está no cais e chegou à festa das margens.',
            'As folhas que você escolheu dão sombra ao caminho do sapo.',
            'As lanternas da praça repetem a sua escolha.',
            'Sua exposição também aparece nas duas casas.',
          ][[0, 1, 2, 11].indexOf(j)]!,
          locais[j]!.icone,
        )
      }
      return ['Uma carta da Íris', html + row('segundoMapa', 'Voltar', '', 'arrow-left')]
    }
    if (id === 'bloqueio')
      return [
        'O Bosque dos Bichos',
        '<p>Leve o filhote ao abrigo e acenda o Farol para abrir a ponte.</p>' +
          row('mission', 'Ajudar a Capi', '', 'paw-print') +
          row('segundoMapa', 'Voltar', '', 'arrow-left'),
      ]
  }

  return { previa, menu }
}
