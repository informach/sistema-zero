import { nomes, trecho } from '../aguas'
import type { Consulta, Ponto, Uso, Viagem } from '../contratos'
import { painelEstufa } from '../estufaCasa'
import { animais as animal, percursos, ponteAberta, tarefa } from '../jornada'
import { lugares } from '../sinais'
import { atualizarTrecho } from './conteudo'
import type { Painel, Tela } from './tipos'
export function atualizarPainel({
  container,
  band,
  island,
  atSite,
  $,
  ico,
  mission,
  nearLabel,
  b,
  g,
  livre,
  cuidados,
  ritmo,
  opts,
  correr,
  naTorre,
  ride,
  molhado,
  go,
  missionUI,
  nadando,
  user,
  emPista,
  livro,
  plataforma,
  salto,
  paginaPerto,
  lembrancaPerto,
  sinais,
  nearPet,
  localSinal,
  roteiro,
  challenge,
  frutaPerto,
  faixa,
  nearToken,
  localAtual,
  oficinaNico,
  recantoLocal,
  painelLocal,
  destinos,
  quiet,
  uso,
  buildings,
  raw,
}: Tela & {
  container: HTMLElement
  band: number
  $: Consulta
  nearLabel: string
  livre: () => boolean
  ritmo: { pausa: number }
  correr: () => boolean
  naTorre: boolean
  molhado: boolean
  missionUI: () => Painel
  nadando: boolean
  user: Ponto
  emPista: number
  plataforma: number
  salto: object | null
  paginaPerto: number
  nearPet: number
  challenge: number
  frutaPerto: boolean
  nearToken: number
  localAtual: string
  oficinaNico: string
  recantoLocal?: { titulo: string; texto: string; botao: string }
  painelLocal: () => Painel
  destinos: readonly string[]
  quiet: boolean
  uso: (Uso & { texto?: string }) | null
  buildings: { vasos: { locais: unknown[] } }[]
  raw: Record<string, string>
}) {
  container.dataset.band = String(band)
  const u = island(),
    nearHome = atSite === u + ':0'
  $('#medidores').hidden = !livre() || !!uso
  const local = mission ? 'Trilha da Capi' : nearLabel || (u ? 'Bosque dos Bichos' : 'Ilha Faísca')
  const luz = g.phase >= 4 || ponteAberta(g) ? 1 : 0
  atualizarTrecho(
    $('#local'),
    b('map', '<span>' + local + '</span>', 'compass', '', 'aria-label="Mapa · ' + local + '"') +
      b(
        'book',
        ico('lightbulb') + luz + '/1' + ico('gem') + g.found.length + '/20',
        '',
        '',
        'aria-label="Diário · ' + luz + ' de 1 luz e ' + g.found.length + ' de 20 baús"',
      ),
  )
  let movimento =
    b(
      'speed',
      livre() && cuidados.fome <= 20
        ? 'Comer'
        : livre() && ritmo.pausa
          ? 'Respirar'
          : opts.fast
            ? 'Correr'
            : 'Andar',
      'footprints',
      correr() ? 'selected' : '',
    ) + b('jump', 'Pular', 'arrow-up')
  if (naTorre) movimento = b('speed', opts.fast ? 'Correr' : 'Andar', 'footprints')
  container.classList.toggle('passeando', !!ride?.tipoParque)
  if (molhado || ride?.type === 'sail') movimento = ''
  atualizarTrecho($('#motion'), movimento)
  container.classList.toggle(
    'busy',
    !!(mission || ride) && !(ride?.type === 'sail' && !ride.guiado),
  )
  container.classList.toggle('solving', !!mission)
  if (mission) $('#note').hidden = true
  let h = '',
    d = '',
    a = '',
    face = 'happy',
    special = false
  if (ride) {
    const titulos: Partial<Record<Viagem['type'], string>> = {
      bridge: 'A ponte está pronta!',
      cross: 'Travessia do Bosque',

      sail: 'Passeio de barco',
      night: 'Noite no acampamento',
      look: 'Mirante da árvore',
    }
    h = titulos[ride.type] ?? ''
    a = go(
      'exitride',
      ride.type === 'bridge' ? 'Atravessar' : ride.type === 'cross' ? 'Chegar ao Bosque' : 'Voltar',
    )
    face = 'celebrating'
    if (ride.type === 'sail') {
      h = nomes[ride.i]!
      d = ride.guiado
        ? band === 0
          ? 'Toque em Remar para dirigir.'
          : 'Passeio de canoa'
        : band === 0
          ? 'Mova o controle redondo ou use as setas.'
          : 'Use o controle ou as setas para remar.'
      a =
        (ride.guiado ? go('remar', 'Remar', 'sailboat') : go('guiar', 'Passeio guiado', 'route')) +
        b('exitride', 'Sair', 'door-open')
    }
    if (ride.type === 'voo') {
      h = 'Voo da Íris · ' + (ride.parada + 1) + '/4'
      d = lugares[ride.parada]!.nome
      a = go('proximaVista', 'Próxima vista', 'arrow-right') + b('exitride', 'Pousar', 'map-pin')
    }
    if (ride.tipoParque) {
      h = ride.titulo
      a = go('exitride', ride.type === 'mirante' ? 'Voltar' : 'Sair', 'door-open')
      if (ride.atracao) a += b('ritmo', ride.lento ? 'Normal' : 'Devagar', 'wind')
    }
  } else if (mission) {
    ;[h, d, a] = missionUI()
    special = true
  } else if (molhado) {
    h = nadando ? 'Nadando' : 'Água rasa'
    d = nomes[trecho(user.x, user.z)]!
    a = go('margem', 'Voltar à margem', 'footprints')
    if (localAtual === 'barco') a += b('embarcar', 'Entrar no barco', 'sailboat')
  } else if (emPista >= 0) {
    const feitos = livro.saltos[emPista] ?? 0
    h = percursos[emPista]!.nome
    d =
      feitos === 6
        ? 'Você encontrou uma página!'
        : feitos +
          ' de 6 · ' +
          (plataforma === feitos
            ? 'Pule até o próximo número.'
            : feitos
              ? 'Volte à plataforma ' + feitos + '.'
              : 'Suba na plataforma com a seta.')
    if (salto) {
      d = 'A caminho da plataforma ' + (feitos + 1) + '.'
      a = b('saltar', 'Saltando…', 'arrow-up', '', 'disabled')
    } else if (feitos === 6)
      a =
        go('ler:' + emPista * 3, 'Ler página', 'book-open') +
        b('repetirPista', 'Repetir', 'rotate-ccw')
    else
      a =
        plataforma === feitos
          ? go('saltar', 'Salto guiado', 'arrow-up')
          : go('retomarPista', feitos ? 'Retomar' : 'Começar', 'flag')
    if (!salto) a += b('sairPista', 'Sair', 'door-open')
  } else if (paginaPerto >= 0) {
    h = 'Página da Íris'
    d = 'Um rascunho do Livro Dourado!'
    a = go('achar', 'Pegar', 'book-open')
  } else if (lembrancaPerto >= 0) {
    h = lugares[lembrancaPerto]!.bicho
    d = 'Uma lembrança da Íris'
    a = go(
      'guardarLembranca',
      sinais.lembrancas.includes(lembrancaPerto) ? 'Reler' : 'Descobrir',
      'heart',
    )
    if (nearPet >= 0) a += b('photo', 'Fotografar', 'camera')
  } else if (localSinal >= 0) {
    ;[h, d, a] = roteiro.painel(localSinal)
  } else if (atSite === '0:8' && sinais.acesos.length === 4 && g.phase !== 4) {
    h = sinais.bandeira ? 'A bandeira das ilhas' : 'Os quatro sinais'
    d = sinais.bandeira
      ? 'Sua criação está no Farol e nas duas casas.'
      : 'Íris deixou um desenho para você.'
    a =
      (sinais.bandeira
        ? go('voar', 'Voar', 'wind') + b('bandeira', 'Bandeira', 'flag')
        : go('bandeira', 'Criar bandeira', 'flag')) + b('sinais', 'História', 'book-open')
  } else if (challenge) {
    h = 'Pomar · ' + g.fruit + ' de 6'
    d = frutaPerto ? 'Você chegou à maçã!' : 'Ande até a maçã vermelha.'
    a =
      (frutaPerto ? go('activity', 'Colher', 'apple') : go('irMaca', 'Ir à maçã', 'footprints')) +
      b('fimPomar', 'Sair', 'door-open')
  } else if (
    atSite === '1:10' &&
    ponteAberta(g) &&
    (livro.piquenique || tarefa(g, livro, faixa) === 'mesa')
  ) {
    h = 'Piquenique da Capi'
    d = livro.piquenique ? 'Os amigos estão reunidos.' : 'A cesta e os convites estão prontos.'
    a = livro.piquenique
      ? go('jornada', 'Ver missão', 'book-open')
      : go('festejar', 'Arrumar a mesa', 'gift')
    if (nearPet >= 0) a += b('photo', 'Fotografar', 'camera')
    if (nearToken >= 0) a += b('collect', 'Abrir baú', 'gem')
  } else if (nearToken >= 0) {
    h = 'Um baú escondido!'
    d = 'Guarde a descoberta no diário.'
    a = go('collect', 'Abrir baú', 'gem')
    if (nearPet >= 0) a += b('photo', 'Fotografar', 'camera')
    else if (atSite === '0:7') a += b('activity', 'Colher maçãs', 'apple')
    else if (atSite === '0:4' || atSite === '1:9') a += b('irSaltos:' + u, 'Parkour', 'footprints')
  } else if (nearPet >= 0 && (!g.pets.includes(nearPet) || !['1:2', '1:5'].includes(atSite))) {
    h = animal[nearPet]!
    d = g.pets.includes(nearPet)
      ? 'Você já conhece este bichinho.'
      : 'Adicione uma imagem ao seu diário.'
    a = go('photo', 'Fotografar', 'camera')
  } else if (localAtual) {
    ;[h, d, a] = painelLocal()
  } else if (atSite === '0:4' || atSite === '1:9') {
    h = atSite === '0:4' ? 'Moinho' : 'Ruínas'
    d = 'Há um percurso de saltos aqui perto.'
    a = go('irSaltos:' + u, 'Parkour', 'footprints')
  } else if (atSite === '1:10') {
    h = 'Piquenique da Capi'
    a = go('jornada', 'Ver missão', 'book-open')
  } else if (atSite === '0:3') {
    h = 'Horta da Íris'
    const total = livro.colheitas.reduce((s, n) => s + n, 0)
    d = total
      ? total === 1
        ? 'Uma colheita na cesta'
        : total + ' colheitas na cesta'
      : 'Plante no seu canteiro.'
    a = go('horta', 'Cuidar', 'sprout') + b('jornada', 'Missão', 'flag')
  } else if (atSite === '0:7') {
    h = 'Pomar'
    a = go('activity', g.fruit ? 'Continuar a colheita' : 'Colher maçãs', 'apple')
  } else if (destinos.includes(atSite)) {
    h = 'Hora de navegar'
    a = go('activity', 'Passear de canoa', 'sailboat')
  } else if (atSite === '1:1') {
    h = 'Fogueira'
    a = go('activity', 'Ver as estrelas', 'moon')
  } else if (atSite === '1:5') {
    h = 'Casa na árvore'
    a = go('activity', 'Subir ao mirante', 'tree-pine')
  } else if (quiet) {
    h = nearLabel
    d = nearHome
      ? 'Entre pela porta ou mude a casa.'
      : 'Procure baús, visite o parque e conheça os bichos.'
    a = b('quest', 'Aventura', 'flag')
  } else if (g.phase === 0) {
    const naPraca = atSite === '0:1'
    h = naPraca ? 'Vamos ajudar a Capi?' : 'Minha aventura'
    d = naPraca ? 'Ela está aqui na praça.' : 'Toque no seu retrato para abrir o Mapa e o Diário.'
    a = go('quest', naPraca ? 'Falar com a Capi' : 'Ir à praça')
  } else if (g.phase === 1) {
    h = 'Um filhote perdido'
    d = 'O Cinza apagou as placas. Ajude a Capi a levar o filhote ao abrigo.'
    a = go('quest', 'Ajudar a Capi', 'paw-print')
  } else if (g.phase === 2) {
    h = 'O Livro Dourado'
    d = 'Íris deixou um rascunho no livro. Abra a passagem e teste o caminho.'
    a = go('quest', 'Abrir livro', 'book-open')
  } else if (g.phase === 3) {
    h = 'A trilha da Capi'
    a = go('quest', 'Retomar', 'flag')
  } else if (g.phase === 4) {
    const far = atSite === '0:8'
    h = far ? 'Acenda o Farol' : 'O filhote chegou!'
    d = far ? 'Use a luz para reconstruir a ponte.' : 'Leve a primeira luz ao Farol.'
    a = go('quest', far ? 'Acender' : 'Ir ao Farol', 'sun')
    face = 'celebrating'
  } else if (g.phase === 5) {
    h = 'Ponte aberta'
    a = go('quest', 'Atravessar', 'footprints')
  } else {
    h = nearHome ? 'Sua casa' : 'Explore as duas ilhas'
    d = livro.piquenique
      ? 'Procure as páginas da Íris nas duas ilhas.'
      : 'A Capi quer reunir os bichos para um piquenique.'
    a = livro.piquenique
      ? go('paginas', 'Livro Dourado', 'book-open')
      : go('jornada', 'Piquenique', 'flag')
  }
  if (!ride && !mission && localSinal < 0 && atSite === '0:1' && g.phase >= 6)
    a += b('sinais', 'Sinais da Íris', 'sparkles')
  const busca = lugares.findIndex(
    (l, j) =>
      atSite === (j >> 1) + ':' + l.visita &&
      sinais.acesos.includes(j) &&
      !sinais.lembrancas.includes(j),
  )
  if (busca >= 0 && !mission && !ride && paginaPerto < 0 && lembrancaPerto < 0) {
    const bicho = lugares[busca]
    if (nearToken < 0) d = bicho!.pista
    a += b('seguirBicho:' + busca, 'Seguir pista', 'footprints')
  }
  if (!ride && !mission && !molhado && destinos.includes(atSite)) {
    if (!a.includes('data-id="activity"')) a += b('activity', 'Canoa', 'sailboat')
    a += b('nadar', 'Nadar', 'waves')
  }
  if (atSite === '0:7' && !ride && !mission && !challenge && !uso)
    a += b('objetivo:luzesMirante', 'Luzes do Mirante', 'lightbulb')
  if (recantoLocal && !ride && !mission && !uso && !molhado) {
    h = recantoLocal.titulo
    d = recantoLocal.texto
    a = recantoLocal.botao
  }
  a += oficinaNico
  container.classList.toggle('usando', !!uso)
  if (uso?.id === 'pot') {
    const painel = $('#dial')
    painel.className = 'cultivo'
    atualizarTrecho(
      painel,
      painelEstufa(
        { vaso: uso.vaso, texto: uso.texto },
        g.mapa?.vasos?.[u] ?? [],
        livro.colheitas,
        buildings[u]!.vasos.locais.length,
        faixa,
        b,
        go,
      ),
    )
    return
  }
  if (uso) {
    h = {
      plantar: 'Cultivando',
      deitar: 'Dormindo',
      sentar: 'Sentado',
      comer: 'Hora do lanche',
      brincar: 'Hora de dançar',
    }[uso.jeito]
    d =
      (uso.jeito === 'brincar' ? 'Diversão' : uso.jeito === 'comer' ? 'Alimentação' : 'Energia') +
      ' <strong id="medidorUso"></strong>'
    a = go(
      'levantar',
      ['comer', 'brincar'].includes(uso.jeito) ? 'Continuar' : 'Levantar',
      'footprints',
    )
  }
  $('#dial').className = special ? 'puzzle' : a.includes('data-id="rodar:') ? 'sinal' : ''
  atualizarTrecho(
    $('#dial'),
    '<img alt="Zappy" src="' +
      raw[face] +
      '"><section><h2>' +
      h +
      '</h2>' +
      (d ? '<p>' + d + '</p>' : '') +
      '</section><div class="buttons">' +
      a +
      '</div>',
  )
  container.style.setProperty('--dh', $('#dial').offsetHeight + 'px')
}
