import type { Botao } from '../contratos'
import type { Icone } from './tipos'
export function menuAvatar(
  b: Botao,
  ico: Icone,
  faixa: string,
  local: string,
  livre: boolean,
  missao: boolean,
  leitura: boolean,
) {
  const item = (id: string, nome: string, icone: string, ativo = true) =>
    b(id, '<span>' + nome + '</span>', icone, 'atalho', ativo ? '' : 'disabled')
  return (
    '<section class="identidade"><canvas width="192" height="192" aria-hidden="true"></canvas><div><small>' +
    ico('compass') +
    ' Arquipélago Vagalume</small><h2>Minha aventura</h2><p>' +
    faixa +
    ' · ' +
    local +
    '</p></div>' +
    b('close', '', 'x', 'square', 'aria-label="Fechar"') +
    '</section>' +
    '<div class="opcoes"><div class="grade">' +
    item('map', 'Mapa', 'map') +
    item('missoes', 'Missões', 'flag') +
    item('book', 'Diário', 'book-open') +
    item('cuidados', 'Cuidados', 'heart', livre) +
    item('build', 'Construir', 'hammer', !missao && !leitura) +
    item('help', 'Apoios', 'sliders-horizontal') +
    '</div>' +
    (!livre ? '<p>Volte à exploração livre para cuidar do personagem.</p>' : '') +
    '<div class="extras">' +
    (document.fullscreenEnabled
      ? b(
          'full',
          document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia',
          document.fullscreenElement ? 'minimize' : 'maximize',
        )
      : '') +
    b('pause', 'Menu de pausa', 'pause') +
    '</div>' +
    b('close', 'Voltar à ilha', 'arrow-left', 'primary') +
    '</div>'
  )
}
