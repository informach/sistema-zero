import { planta } from '../cameraDoLote'
import type { Casa } from '../construcao/catalogo'
import { furniture } from '../construcao/catalogo'
import { menuCuidados } from '../cuidados'
import { locaisDaAventura, sites } from '../ilhas/geografia'
import { animais as animal, ponteAberta } from '../jornada'
import { menuDoLivro } from '../livro'
import { diarioDeNico } from '../missoes/correspondencia/painel'
import { atende, filtrar, menuGuia, type PainelGuia } from '../missoes/paineis'
import { atracoes } from '../passeios'
import { opcoes, type Preferencia } from './aparelho'
import { atualizarTrecho } from './conteudo'
import { restaurarFoco } from './despacho'
import { menuAvatar } from './menu-avatar'
import type { Linha, Menu, Tela } from './tipos'
export function mostrarDialogo({
  atividadeLocal,
  guia,
  b,
  ico,
  preferencia,
  livre,
  local,
  projetos,
  id,
  indice,
  roteiro,
  lembrancaPerto,
  localSinal,
  g,
  livro,
  faixa,
  go,
  recado,
  pagina,
  dica,
  cuidados,
  island,
  pertoDaCasa,
  menuLocal,
  activeMap,
  mission,
  ride,
  atSite,
  sinais,
  hunting,
  opts,
  efeitos,
  perfis,
  qualidade,
  proposta,
  temp,
  plantasGuardadas,
  perfil,
  dlg,
  foco,
}: Tela & {
  atividadeLocal?: Menu
  guia: PainelGuia
  preferencia: Preferencia
  livre: boolean
  local: string
  projetos?: { menu(id: string, row: Linha, indice?: number): Menu | undefined } | null
  id: string
  indice?: number
  recado: string
  pagina: number
  dica: boolean
  pertoDaCasa: () => boolean
  menuLocal: (id: string, row: Linha) => Menu
  activeMap: number
  hunting: boolean
  efeitos: { ativo: boolean }
  perfis: readonly { nome: string }[]
  qualidade: number
  temp: Casa
  plantasGuardadas: ReadonlySet<number>
  perfil: { somenteLeitura: boolean; patio?: import('../sessao').PerfilAventura['patio'] }
  dlg: HTMLDialogElement
  foco?: string | null
}) {
  let html = '',
    title = '',
    row: Linha = (id, t, sub, ic, active = false) =>
      b(
        id,
        '<span>' +
          t +
          (sub ? '<small>' + sub + '</small>' : '') +
          '</span>' +
          ico(active ? 'check' : 'chevron-right'),
        ic,
        active ? 'selected' : '',
      )
  const menuLivro =
    projetos?.menu(id, row, indice) ??
    roteiro.menu(id, indice ?? (id === 'lembranca' ? lembrancaPerto : localSinal), row) ??
    menuDoLivro(id, { g, livro, faixa, row, b, go, recado, pagina, dica })
  const painelGuia = menuGuia(id, guia, b, ico, row, atSite, island())
  if (id === 'perfil') {
    title = 'Minha aventura'
    html = menuAvatar(b, ico, proposta.nome, local, livre, mission, perfil.somenteLeitura)
  } else if (atividadeLocal) {
    ;[title, html] = atividadeLocal
  } else if (id === 'correspondenciaDiario') {
    ;[title, html] = diarioDeNico(g.correspondencia, row)
  } else if (painelGuia) {
    ;[title, html] = painelGuia
  } else if (id === 'cuidados') {
    ;[title, html] = menuCuidados(
      row,
      cuidados,
      g.houses[island()]!.decor,
      furniture,
      pertoDaCasa(),
    )
  } else if (menuLivro) {
    ;[title, html] = menuLivro
  } else if (['parque', 'cavalos', 'castelo', 'enigma'].includes(id)) {
    ;[title, html] = menuLocal(id, row)
  } else if (id === 'map') {
    title = 'Mapa do Arquipélago'
    html =
      '<div class="seg">' +
      ['Ilha Faísca', 'Bosque dos Bichos']
        .map((v, i) =>
          b('mapTab:' + i, v, i ? 'trees' : 'house', i === activeMap ? 'selected' : ''),
        )
        .join('') +
      (!mission && !ride ? b('vooMapa:' + activeMap, 'Vista aérea', 'eye') : '') +
      '</div>' +
      filtrar(b, guia.filtro) +
      (activeMap && !ponteAberta(g)
        ? row('objetivo:capi', 'Abra a ponte com a Capi', 'Veja como chegar ao Bosque.', 'flag')
        : row(
            'objetivo:' + guia.foco.id,
            'Acompanhando · ' + guia.foco.titulo,
            guia.foco.texto,
            'flag',
          )) +
      '<div id="atlas"><canvas width="510" height="510"></canvas><div class="places">' +
      (perfil.patio?.atlas?.locais ?? locaisDaAventura)
        [activeMap]!.map(([n, x, z, ic], i) =>
          guia.filtro &&
          !guia.todos.some((o) => o.ilha === activeMap && o.ponto === i && atende(o, guia.filtro))
            ? ''
            : b(
                'place:' + i,
                '<strong>' +
                  (i + 1) +
                  '</strong> ' +
                  n +
                  (guia.foco.ilha === activeMap && guia.foco.ponto === i ? ico('flag') : ''),
                ic,
                (atSite === activeMap + ':' + i ? 'selected' : '') +
                  (guia.foco.ilha === activeMap && guia.foco.ponto === i ? ' seguido' : '') +
                  (!activeMap && i >= sites[0]!.length ? ' ramal' : ''),
                activeMap && !ponteAberta(g) ? 'disabled' : '',
              ),
        )
        .join('') +
      '</div></div><p>' +
      (activeMap && !ponteAberta(g)
        ? 'Resolva a missão e acenda o Farol para liberar a visita ao Bosque.'
        : 'Escolha um lugar para ir direto até ele. O ponto azul é você.') +
      '</p>'
  } else if (id === 'book') {
    title = perfil.patio?.capa ? '☀ Meu diário' : 'Meu diário'
    html =
      (!ride && !mission
        ? row('objetivo:' + guia.foco.id, 'Missão · ' + guia.foco.titulo, guia.foco.texto, 'flag') +
          row(
            'explorarMissoes',
            'Explorar',
            livro.paginas.length +
              ' de 6 páginas · ' +
              sinais.lembrancas.length +
              ' de 4 lembranças',
            'compass',
          )
        : '') +
      (!ride && !mission
        ? row(
            'correspondenciaDiario',
            'O correio da Faísca',
            'Entregas e testes do Moinho e do Porto',
            'book-open',
          )
        : '') +
      (!ride && !mission && g.recanto?.entrega
        ? row('diarioRecanto', 'Luzes do Mirante', 'Sinalização do Recanto do Mirante', 'lamp')
        : '') +
      (!ride && !mission ? (perfil.patio?.pagina(row) ?? '') : '') +
      (!ride && !mission
        ? row(
            'segundoMapa',
            'O segundo mapa da Íris',
            g.mapa?.ultima !== undefined
              ? 'Continuar, explorar ou rever'
              : 'Aventuras, pistas e criações',
            'map-pinned',
          )
        : '') +
      row(
        g.phase >= 5 && !ride ? 'caminho' : 'mission',
        'O caminho da Capi',
        g.phase >= 5 ? 'Ponte reconstruída' : 'Continuar a aventura',
        'flag',
      ) +
      (!mission && (!ride || ride.tipoParque)
        ? row(
            'jornada',
            'O Piquenique da Capi',
            livro.piquenique
              ? 'Festa preparada'
              : !ponteAberta(g)
                ? 'Depois de abrir a ponte'
                : 'Ver missão',
            'flag',
          ) +
          (!ride
            ? row(
                'sinais',
                'Os sinais da Íris',
                sinais.acesos.length +
                  ' de 4 lugares · ' +
                  sinais.lembrancas.length +
                  ' de 4 lembranças',
                'sparkles',
              )
            : '') +
          row(
            'paginas',
            'Livro Dourado',
            livro.paginas.length + ' de 6 páginas da Íris',
            'book-open',
          ) +
          row(
            'percursos',
            'Parkour',
            livro.saltos[0] + livro.saltos[1] + ' de 12 saltos',
            'footprints',
          ) +
          row('irHorta', 'Horta da Íris', 'Visitar os três canteiros', 'sprout') +
          row(
            'parque',
            'Parque de diversões',
            (g.brinquedos?.length ?? 0) + ' de ' + atracoes.length + ' brinquedos',
            'ferris-wheel',
          ) +
          row(
            'portao',
            'Castelo',
            g.castelo === 2
              ? 'Tesouro encontrado'
              : g.castelo
                ? 'Passagem aberta'
                : 'Descubra a passagem',
            'castle',
          )
        : '') +
      '<p>' +
      g.found.length +
      ' de 20 baús encontrados · ' +
      g.pets.length +
      ' de 6 bichos registrados</p><div class="places">' +
      animal
        .map((n, j) => b('animal:' + j, n, g.pets.includes(j) ? 'circle-check' : 'paw-print'))
        .join('') +
      '</div><p>Procure baús dourados perto dos pontos do mapa. Os animais vivem no Bosque.</p>' +
      (!mission && !ride
        ? row(
            'hunt',
            hunting ? 'Desligar bússola' : 'Procurar baús',
            'A seta indica o baú mais próximo nesta ilha',
            'compass',
            hunting,
          )
        : '') +
      row('map', 'Mapa', '', 'map')
  } else if (id === 'help') {
    title = 'Como jogar'
    html =
      '<h3>Controles na tela</h3><div class="aparelhos">' +
      opcoes
        .map((o, i) =>
          b(
            'controles:' + o,
            ['Automático', 'Computador', 'Celular ou tablet'][i]!,
            '',
            preferencia === o ? 'selected' : '',
            'aria-pressed="' + (preferencia === o) + '"',
          ),
        )
        .join('') +
      '</div>' +
      row(
        'ritmoLivre',
        'Ritmo de movimento',
        opts.fast ? 'Correndo · mudar para andar' : 'Andando · mudar para correr',
        'footprints',
      ) +
      '<p>Arraste a cena para olhar ao redor. Use o controle redondo, as setas ou WASD para andar. Toque no chão para ir até lá.</p><p>Use Espaço para pular, M para o mapa e E para interagir. A roda do mouse aproxima a câmera.</p>' +
      '<p>No parque, entre nos brinquedos a pé ou use Brincar na seta. No laguinho, entre pela borda e nade no centro. Você também pode subir no barco.</p><p>No Porto, no Rio das Estrelas e no Lago da Lua, escolha Nadar ou Canoa. Entre pela margem para nadar. Use Voltar à margem para sair. Na canoa, escolha Remar para dirigir. E ou Esc encerra o passeio.</p>' +
      '<p>No parque, vá até uma seta ou escolha Brinquedos. Use E ou Esc para sair. Menos movimento mantém a câmera fixa nos passeios.</p>' +
      row(
        'reduce',
        'Menos movimento',
        opts.reduce ? 'Ativado' : 'Desativado',
        'footprints',
        opts.reduce,
      ) +
      row(
        'efeitos',
        'Sons de passos e água',
        efeitos.ativo ? 'Ativados' : 'Desativados',
        'footprints',
        efeitos.ativo,
      ) +
      row('qualidade', 'Qualidade da imagem', perfis[qualidade]!.nome, 'locate-fixed') +
      row('hint', 'Dica da missão', '', 'lightbulb') +
      row('center', 'Centralizar câmera', '', 'locate-fixed') +
      (!ride && !mission
        ? row('unstick', 'Voltar à praça ou à trilha', 'Se ficar preso', 'house')
        : '')
  } else if (id === 'hint') {
    title = 'Dica do Zappy'
    html =
      '<p>' +
      (g.phase < 3
        ? 'Vá à praça e abra o Livro Dourado.'
        : g.phase === 3
          ? proposta.dica
          : g.phase === 4
            ? 'Use a luz no Farol para abrir a ponte.'
            : 'No Diário, abra O Piquenique da Capi. Ele mostra o que falta fazer.') +
      '</p>' +
      go('close', 'Entendi', 'check')
  } else if (id === 'plantas') {
    title = 'Guardar as plantas?'
    html =
      '<p>Confira o quintal. Marque apenas as plantas que quer guardar.</p>' +
      temp.decor
        .map(([tipo, x, z], i) =>
          planta(tipo)
            ? b(
                'incluirPlanta:' + i,
                furniture[tipo][1] + ' · ' + x + ', ' + z,
                plantasGuardadas.has(i) ? 'check' : 'leaf',
                plantasGuardadas.has(i) ? 'selected' : '',
                'aria-pressed="' + plantasGuardadas.has(i) + '"',
              )
            : '',
        )
        .join('') +
      '<p>' +
      plantasGuardadas.size +
      ' selecionadas. Você pode desfazer antes de salvar.</p>' +
      b('close', 'Manter como está', 'undo-2') +
      go('guardarPlantas', 'Guardar plantas', 'leaf')
  } else if (id === 'discard') {
    title = 'Sair da construção?'
    html = b('discard', 'Descartar alterações', 'trash-2') + go('close', 'Continuar construindo')
  } else if (id === 'reset') {
    title = 'Recomeçar a missão?'
    html =
      '<p>Suas casas, descobertas e a ponte já construída serão mantidas.</p>' +
      b('again', 'Recomeçar', 'rotate-ccw') +
      go('close', 'Continuar')
  } else {
    title = 'Arquipélago Vagalume'
    html =
      '<p>' +
      proposta.nome +
      ' · ' +
      (perfil.somenteLeitura ? 'Somente leitura' : 'Salvamento no perfil') +
      '</p>' +
      row('explore', 'Explorar livremente', 'Voltar à missão pelo diário', 'compass') +
      row('book', 'Diário de aventuras', '', 'book-open') +
      row('reset', 'Recomeçar missão', '', 'rotate-ccw') +
      row('classico', 'Mundo anterior', 'Morada e aventuras anteriores', 'house') +
      row('leave', 'Voltar à plataforma', '', 'arrow-left') +
      go('close', 'Continuar', 'play')
  }
  dlg.setAttribute('aria-label', title)
  dlg.className =
    id === 'map' ? 'map' : id === 'perfil' ? 'menuAvatar' : id === 'cuidados' ? 'menuCuidados' : ''
  dlg.dataset.painel = id
  atualizarTrecho(
    dlg,
    id === 'perfil'
      ? html
      : '<div class="row"><h2>' +
          title +
          '</h2>' +
          b('close', '', 'x', 'square', 'aria-label="Fechar"') +
          '</div>' +
          html,
  )
  if (!dlg.open) {
    dlg.showModal()
    dlg.scrollTop = 0
  }
  if (foco) restaurarFoco(dlg, foco)
}
