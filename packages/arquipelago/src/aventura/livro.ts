import type { Diario, Linha, Menu } from './interface/tipos'
import {
  animais,
  convites,
  filaDeConvidados,
  paginas,
  percursos,
  plantas,
  ponteAberta,
  tarefa,
} from './jornada'
import retratos from './retratos.json'

const imagens = ['deer', 'squirrel', 'bunny', 'panda', 'duck', 'sheep']
function retrato(id: string) {
  const imagem = Object.hasOwn(retratos, id) ? retratos[id as keyof typeof retratos] : undefined
  if (!imagem) return ''
  return '<img class="retrato" alt="" src="' + imagem + '">'
}

export function menuDoLivro(
  id: string,
  {
    g,
    livro,
    faixa,
    row,
    b,
    go,
    recado,
    pagina,
    dica,
  }: Omit<Diario, 'sinais'> & { row: Linha; recado: string; pagina: number; dica: boolean },
): Menu | undefined {
  const cesta = livro.colheitas.map((n, i) => n + ' × ' + plantas[i]).join(' · ')
  const fila = filaDeConvidados(livro, faixa)
  const { ordem, pista } = convites[faixa]
  const estado = tarefa(g, livro, faixa)
  const aviso = recado ? '<p role="status" class="recado">' + recado + '</p>' : ''
  if (id === 'caminho') {
    const descrever = (rota: number[]) =>
      rota.map((n) => (n < 0 ? '← Esquerda' : n > 0 ? 'Direita →' : '?')).join(' · ')
    return [
      'O caminho da Capi',
      '<p>“Guardei o seu mapa no Livro Dourado. Um rascunho pode mudar, e foi assim que o filhote chegou ao abrigo.”</p><p>Íris</p>' +
        (livro.primeiraRota
          ? '<p>Primeiro rascunho<br><strong>' + descrever(livro.primeiraRota) + '</strong></p>'
          : '') +
        (livro.rotaFinal
          ? '<p class="recado">Caminho que funcionou<br><strong>' +
            descrever(livro.rotaFinal) +
            '</strong></p>'
          : '') +
        row('verTrilha', 'Ver a trilha', 'Visite as placas no Bosque.', 'route') +
        row('reset', 'Refazer a missão', 'A ponte continua aberta.', 'rotate-ccw'),
    ]
  }
  if (id === 'horta')
    return [
      'Horta da Íris',
      '<p>Escolha o que plantar em cada canteiro. Regue os brotos e colha para a cesta.</p>' +
        livro.canteiros
          .map(
            (c, j) =>
              '<section class="canteiro" role="group" aria-label="Canteiro ' +
              (j + 1) +
              '"><strong>Canteiro ' +
              (j + 1) +
              (c ? ' · ' + c.planta : '') +
              '</strong><div>' +
              (c
                ? go(
                    (c.etapa === 1 ? 'regar:' : 'colher:') + j,
                    c.etapa === 1 ? 'Regar' : 'Colher',
                    c.etapa === 1 ? 'waves' : 'sprout',
                  )
                : plantas
                    .map((planta, k) =>
                      b(
                        planta + ':' + j,
                        retrato(['cenoura', 'tomato', 'folhas'][k]!) +
                          ['Cenoura', 'Tomate', 'Couve'][k],
                      ),
                    )
                    .join('')) +
              '</div></section>',
          )
          .join('') +
        '<p>Na cesta · ' +
        cesta +
        '</p>' +
        row('jornada', 'O Piquenique da Capi', 'Ver o próximo passo', 'book-open'),
    ]
  if (id === 'convites')
    return [
      'Convites da Capi',
      '<p>' +
        pista +
        '</p>' +
        (faixa === 'faisca' || faixa === 'explorador'
          ? '<div class="figuras" aria-hidden="true">' +
            ordem
              .map(
                (n, i) =>
                  '<span class="' +
                  (i < fila.length ? 'pronto' : '') +
                  '">' +
                  retrato(imagens[n]!) +
                  '</span>',
              )
              .join(' → ') +
            '</div>'
          : '') +
        aviso +
        '<p class="fila">' +
        (fila.length ? fila.map((n) => animais[n]).join(' → ') : 'Quem vem primeiro?') +
        ' · ' +
        fila.length +
        ' de ' +
        ordem.length +
        '</p>' +
        '<div class="bichos">' +
        animais
          .map((nome, j) =>
            b(
              'chamar:' + j,
              retrato(imagens[j]!) + nome,
              fila.includes(j) ? 'circle-check' : '',
              (dica || faixa === 'faisca') && ordem[fila.length] === j ? 'proximo' : '',
              fila.includes(j) ? 'disabled' : '',
            ),
          )
          .join('') +
        '</div>' +
        (dica
          ? '<p role="status">Agora convide ' + animais[ordem[fila.length]!] + '.</p>'
          : row('ajudaFila', 'Uma pista', 'Ver o próximo animal', 'lightbulb')),
    ]
  if (id === 'pagina')
    return [
      paginas[pagina]![0],
      '<p class="recado">Uma página da Íris</p><p>' +
        paginas[pagina]![2] +
        '</p>' +
        row('paginas', 'Livro Dourado', livro.paginas.length + ' de 6 páginas', 'book-open'),
    ]
  if (id === 'paginas')
    return [
      'Livro Dourado',
      '<p>' +
        (livro.paginas.length === 6
          ? 'Você reuniu as seis páginas! O Cinza não apagou a história da Íris.'
          : 'O Cinza espalhou os rascunhos da Íris. Encontre as seis páginas nas duas ilhas.') +
        '</p>' +
        (g.phase >= 5
          ? row('caminho', 'Meu caminho da Capi', 'A história das placas', 'route')
          : '') +
        paginas
          .map(([nome, local], j) =>
            livro.paginas.includes(j)
              ? row('ler:' + j, nome, 'Ler de novo', 'circle-check')
              : row(
                  'pistaPagina:' + j,
                  j < 3 ? 'Ilha Faísca' : 'Bosque dos Bichos',
                  local,
                  'compass',
                ),
          )
          .join(''),
    ]
  if (id === 'jornada') {
    const passos: Record<typeof estado, Parameters<Linha>> = {
      ponte: [
        'missaoCapi',
        'Ajudar a Capi',
        'Recupere as placas do abrigo e acenda o Farol.',
        'lightbulb',
      ],
      horta: [
        'irHorta',
        'Ir à horta da Íris',
        'Plante, regue e colha um alimento para a cesta.',
        'sprout',
      ],
      foto: [
        'irFoto',
        'Encontrar o coelho',
        'Fotografe um animal do Bosque para ilustrar os convites.',
        'camera',
      ],
      convites: ['convites', 'Preparar os convites', 'Coloque os bichos em ordem.', 'paw-print'],
      mesa: ['irMesa', 'Levar a cesta', 'Vá até o piquenique e arrume a mesa.', 'gift'],
      festa: [
        'irMesa',
        'Rever a festa',
        'A cesta está pronta. Os amigos estão reunidos!',
        'circle-check',
      ],
    }
    return [
      'O Piquenique da Capi',
      '<p>O Cinza apagou a lista de convidados da Capi. Íris deixou uma ideia no Livro Dourado. Vamos fazer novos convites com os bichos do Bosque?</p>' +
        row(...passos[estado]) +
        '<ol class="tarefas">' +
        [
          [ponteAberta(g), 'Reconstruir a ponte'],
          [livro.colheitas.some(Boolean), 'Colher na horta'],
          [g.pets.length, 'Fotografar um bicho'],
          [livro.piquenique || fila.length === ordem.length, 'Organizar os convites'],
          [livro.piquenique, 'Preparar o piquenique'],
        ]
          .map(
            ([feito, t]) =>
              '<li class="' + (feito ? 'feito' : '') + '">' + (feito ? '✓ ' : '○ ') + t + '</li>',
          )
          .join('') +
        '</ol>' +
        (livro.piquenique
          ? row('reconvidar', 'Refazer os convites', 'A festa continua no Bosque.', 'rotate-ccw')
          : '') +
        row('paginas', 'Páginas da Íris', livro.paginas.length + ' de 6 encontradas', 'book-open'),
    ]
  }
  if (id === 'festa')
    return [
      'A mesa está pronta!',
      '<p>“O Cinza apagou a minha lista, mas agora cada amigo tem um lugar!”</p><p>Com carinho, Capi</p>' +
        row('close', 'Ver o piquenique', 'Volte quando quiser.', 'paw-print') +
        row('paginas', 'Ler o Livro Dourado', 'Procure as páginas da Íris.', 'book-open'),
    ]
  if (id === 'percursos')
    return [
      'Parkour',
      '<p>Corra e pule de uma plataforma à outra. Se quiser ajuda, use Salto guiado ou a tecla E. Você pode voltar ao último salto.</p>' +
        percursos
          .map(({ nome }, i) =>
            row(
              'irSaltos:' + i,
              nome,
              i && !ponteAberta(g)
                ? 'Acenda o Farol para abrir a ponte.'
                : livro.saltos[i] + ' de 6 saltos',
              i && !ponteAberta(g) ? 'lock-keyhole' : 'footprints',
            ),
          )
          .join(''),
    ]
}
