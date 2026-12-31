import type { Plano } from './autoria'
import type { Botao, Cubo, Faixa, Objeto, Pagina, Ponto, Shape, Solido, Terreno } from './contratos'
import type { Mapa } from './expedicoes'
import type { Avancar, Linha, Menu, Modal } from './interface/tipos'
import type { Cena } from './palcos/pecas'
export type Lumi = Awaited<ReturnType<typeof import('./lumisDaPraca').carregarLumis>>
type Versao = 'atual' | 'primeira' | 'anterior'
type Ato = NonNullable<Mapa['praca']>[number]
export type CenaPreparada = ReturnType<typeof prepararAtos>[number]
export interface Programa {
  lista: CenaPreparada[]
  indice: number
  tempo: number
  passo: number
  fala?: number
}

import * as T from 'three'
import { desenho, emblemas, percurso, rotaRio, sequencia, tem } from './autoria'
import { miniatura, moldura } from './cartoes'
import { locais, niveis } from './expedicoes'
import { atualizarTrecho } from './interface/conteudo'

export const versoes: Versao[] = ['atual', 'primeira', 'anterior']
const nomes = ['Atual', 'Estreia', 'Anterior']
export const falas = [
  'Escolha uma criação e toque em Assistir. Siga a estrela!',
  'Observe primeiro a saída e depois a curva dos Lumis.',
  'Ordene duas cenas. Qual pista uma deixa para a outra?',
  'Experimente inverter as cenas. O que mudou na chegada?',
  'Combine uma cena do rio, uma do Bosque e a volta à praça.',
  'Veja do alto e de frente. Dá para entender o caminho sem as cores?',
  'Monte três atos. Compare a estreia com uma revisão e convide alguém para assistir.',
]
const entradas = [
  'Búzio achou uma estrela dobrada no rio.',
  'Pitanga perdeu o sapo de vista. Ipê trouxe uma folha.',
  'Estrelinha quer uma festa. Búzio quer dormir.',
  'O vento levou a fita de Pitanga para o moinho.',
  'Ipê viu a primeira fita no alto do salto.',
  'Búzio procura o ninho por baixo da ponte.',
  'Íris deixou três sementes para Ipê cuidar.',
  'Quem vem tomar café com Búzio?',
  'Pitanga trouxe uma cesta de cada ilha.',
  'Estrelinha apontou o espelho para a torre.',
  'Búzio quer ver a festa lá do alto.',
  'Ipê encontrou duas versões do mesmo desenho.',
  'Búzio achou uma pena rodando na água.',
  'Pitanga ouviu cascas caindo do galho.',
  'Ipê viu pegadas dos dois lados da poça.',
  'Estrelinha ficou quieta. Uma orelha se mexeu!',
  'Pitanga seguiu as pétalas até a sombra.',
  'Búzio estendeu a toalha. Por onde vem o rebanho?',
  'Ipê encontrou duas pegadas diferentes na pedra.',
  'Estrelinha viu duas metades da lua entre os arcos.',
  'Ipê desenhou um teto para os brotos da vila.',
  'Pitanga inventou um salto sobre as raízes.',
  'Os quatro Lumis abriram as cortinas do castelo.',
]
export function ato(p: Pagina, k: Versao | undefined, faixa: Faixa): Ato | undefined {
  if (!k || !p?.[k] || !versoes.includes(k)) return
  return {
    id: p.id,
    versao: versoes.indexOf(k),
    pecas: [...p[k]],
    plano: desenho(p.id, faixa, p[k], p.desenhos?.[k]),
  }
}
export function prepararAtos(lista: Ato[], faixa: Faixa) {
  return lista.map((s) => {
    const d: Plano = desenho(s.id, faixa, s.pecas, s.plano)
    return {
      ...s,
      d,
      pg: { id: s.id, atual: s.pecas, desenhos: { atual: d } },
      pista: s.id === 4 || s.id === 21 ? percurso(s.id, d) : null,
      marcas: s.id === 10 ? sequencia(d).map((k) => k % 3) : emblemas(s.id, d),
    }
  })
}
export function posicao(a: CenaPreparada, t: number) {
  const f = Math.min(1, Math.max(0, t))
  const { d, id, pista } = a
  let z: number
  if (pista) {
    const u = f * 6,
      i = Math.min(5, Math.floor(u)),
      r = u - i
    z = ((1 - r) * pista[i]!.x + r * pista[i + 1]!.x - locais[id]!.x) * 0.48
  } else if (id === 0) z = rotaRio(d, f) * 0.52
  else if (id === 1 || id === 2) {
    const k = Math.min(2, Math.floor(f * 3))
    z =
      (tem(id === 2 ? (d.alto ?? 0) : (d.folhas ?? 0), k) ? -1 : 1) *
      Math.sin((Math.PI * f * 3) % Math.PI) *
      1.35
  } else z = 1.48 * Math.sin(Math.PI * f * 2) * (a.marcas[1]! - 1) + 0.46 * (a.marcas[2]! - 1)
  return { x: 9 * f - 4.5, z }
}

export function painelDaPraca(
  lista: CenaPreparada[],
  faixa: Faixa,
  b: Botao,
  go: Avancar,
  aviso: string,
): Menu {
  const dica = aviso || falas[niveis[faixa]]
  return [
    'Estreia dos Lumis',
    '<p role="status">' +
      dica +
      '</p>' +
      lista
        .map(
          (s, i) =>
            '<div class="atoDaPraca">' +
            miniatura(s.id, s.d) +
            '<strong>' +
            (i + 1) +
            ' · ' +
            locais[s.id]!.nome +
            '<small>' +
            nomes[s.versao] +
            '</small></strong>' +
            (i
              ? b(
                  'subirAto:' + i,
                  '',
                  'arrow-up',
                  'square',
                  'aria-label="Adiantar cena ' + (i + 1) + '"',
                )
              : '') +
            b('tirarAto:' + i, '', 'x', 'square', 'aria-label="Retirar cena ' + (i + 1) + '"') +
            '</div>',
        )
        .join('') +
      (lista.length ? go('assistirLumis', 'Assistir', 'play') : '') +
      b('fixarLumis', 'Guardar na praça', 'flag') +
      (lista.length < 3 ? b('escolherAto', 'Adicionar uma cena', 'square-plus') : '') +
      b('segundoMapa', 'Voltar ao diário', 'book-open'),
  ]
}
export function montarEstreia({
  scene,
  land,
  cube,
  luz,
  emblema,
  lumi,
  solid,
  shape,
}: {
  scene: Objeto
  land: Terreno
  cube: Cubo
  luz: Cena['luz']
  emblema: Cena['emblema']
  lumi: Lumi
  solid: Solido
  shape: Shape
}) {
  const palco = new T.Group(),
    x = 13,
    z = 32.8,
    y = land(x, z)
  palco.position.set(x, y, z)
  scene.add(palco)
  const bloco = (a: number, h: number, b: number, w: number, alt: number, d: number, cor: number) =>
    cube(palco, a, h, b, w, alt, d, cor)
  // Área de dança plana e atravessável. Apenas a moldura e as colunas são sólidas.
  for (const lado of [-1, 1]) {
    bloco(lado * 5.45, 2.42, -2.38, 0.28, 4.84, 0.28, 0x693724)
    solid(x + lado * 5.45, z - 2.38, 0.32, 0.32, 0, false, y, 4.84)
    shape('lampiao', lado * 5.45, 4.72, -2.38, 1.18, 0, palco)
    for (let j = 0; j < 4; j++)
      bloco(
        lado * (2.56 + j * 0.76),
        4.75 - j * 0.08,
        -2.38,
        0.53,
        0.43,
        0.12,
        [0x175bfa, 0xffbf24, 0xf35685, 0x21cbaa][j]!,
      )
    const fio = bloco(lado * 3.8, 4.91, -2.4, 3.4, 0.06, 0.05, 0xffebb7)
    fio.rotation.z = -lado * 0.11
  }
  bloco(0, 3.55, -2.43, 4.9, 2.8, 0.24, 0x763920)
  for (const i of [-1, 1]) {
    bloco(i * 1.97, 1.1, -2.43, 0.22, 2.2, 0.23, 0x763920)
    solid(x + i * 1.97, z - 2.43, 0.27, 0.32, 0, false, y, 2.4)
  }
  const tela = moldura(palco, 0, 3.55, -2.28, 4.62)
  const abertura = emblema(palco, 0, 3.55, -2.22, 0, 1.2)
  const elenco = ['estrelinha', 'buzio', 'pitanga', 'ipe'].map((n) => lumi(palco, n, 1.44))
  const pegadas = Array.from({ length: 25 }, (_, i) => luz(palco, 0, 0.06, 0, i % 4 ? 0.077 : 0.16))
  const placas = [-1, 0, 1].map((i) =>
    [0, 1, 2].map((k) => emblema(palco, i * 3.64, i ? 2.7 : 1.3, -2.12, k, 0.63)),
  )
  const modelos = [
    'boat',
    'sapo',
    'estrelaMar',
    'pipa',
    'rodaVento',
    'cesto',
    'cenoura',
    'suco',
    'carrinho',
    'livro',
    'baloes',
    'flag2',
    'duck',
    'squirrel',
    'bunny',
    'deer',
    'panda',
    'sheep',
    'sapo',
    'arcoSelva',
    'leaf',
    'tronco',
    'livro',
  ]
  const aderecos = new Map<string, Objeto>()
  let anterior: CenaPreparada | null | undefined = null
  return (
    u: Ponto,
    lista: CenaPreparada[],
    programa: Programa | undefined,
    t: number,
    reduzir: boolean,
    ativo: boolean,
  ) => {
    palco.visible = !!programa || (!ativo && Math.hypot(u.x - x, u.z - z) < 78)
    if (!palco.visible) return
    const cena = programa?.lista ?? lista
    const tempo = programa ? programa.tempo : reduzir ? 0 : t
    const a = cena.length
      ? cena[programa ? programa.indice : Math.floor(tempo / 12) % cena.length]
      : undefined
    const f = reduzir ? (programa?.passo ?? 2) / 3 : (tempo % 12) / 12
    if (anterior !== a) {
      anterior = a
      abertura.visible = !a
      tela(a?.pg)
      for (const objeto of aderecos.values()) objeto.visible = false
      if (a) {
        const nome = modelos[a.id]!
        if (!aderecos.has(nome)) {
          const prop = shape(nome, 3.7, 0.06, -2, 1.3, -0.34, palco)
          prop.scale.multiplyScalar(
            Math.min(1, 1.7 / new T.Box3().setFromObject(prop).getSize(new T.Vector3()).length()),
          )
          aderecos.set(nome, prop)
        }
        aderecos.get(nome)!.visible = true
      }
      placas.forEach((ops, j) => {
        ops.forEach((o, k) => {
          o.visible = !!a && a.marcas[j] === k
        })
      })
      pegadas.forEach((o, i) => {
        o.visible = !!a
        if (a) {
          const p = posicao(a, i / 24)
          o.position.set(p.x, land(x + p.x, z + p.z) - y + 0.075, p.z)
        }
      })
    }
    elenco.forEach((m, i) => {
      const k = Math.max(0, Math.min(1, (f - i * 0.073) / 0.55))
      const pos = a ? posicao(a, k) : { x: 0, z: 0 }
      const fim = f > 0.77
      const passo = Math.min(1, Math.max(0, (f - 0.77) * 6))
      const fila = pos.x * 0.71 + (1.5 - i) * 1.27
      const tx = a ? fila + ((1.5 - i) * 2.24 - fila) * passo : (1.5 - i) * 2.25
      const tz = a ? (pos.z + (i % 2 ? 1.04 : -0.16)) * (1 - passo) + 1.3 * passo : 0
      m(
        tx,
        land(x + tx, z + tz) - y + 0.07,
        tz,
        !a || fim ? 0 : 1.12,
        !a ? 'parado' : fim ? 'feliz' : k > 0 && k < 1 ? 'andar' : 'trabalhar',
        reduzir ? 0 : tempo + i * 0.14,
      )
    })
  }
}
export function producao({
  faixa,
  mapa,
  pagina,
  liberado,
  concluidas,
  b,
  go,
  modal,
  guardar,
}: Omit<ReturnType<typeof import('./oficinas/paginas').paginasDoDiario>, 'guardar'> & {
  faixa: Faixa
  b: Botao
  go: Avancar
  modal: Modal
  guardar(roteiro: Ato[]): boolean
}) {
  const roteiro = structuredClone(mapa().praca ?? [])
  let aviso = '',
    cartaz = prepararAtos(roteiro, faixa)

  function menu(
    id: string,
    row: Linha,
    previa: (p: Pagina, v: Versao) => string,
  ): Menu | undefined {
    if (id === 'montarPraca') {
      const html = painelDaPraca(prepararAtos(roteiro, faixa), faixa, b, go, aviso)
      aviso = ''
      if (!concluidas().length)
        html[1] =
          '<p>Faça sua primeira criação. Depois os Lumis vão apresentá-la aqui.</p>' +
          row('abrirProjeto:0', 'Barquinho de Búzio', 'Começar no rio', 'sailboat') +
          row('ano', 'Escolher uma aventura', '', 'sun')
      return html
    }
    if (id === 'escolherAto')
      return [
        'Escolha uma versão',
        concluidas()
          .filter((p) => liberado(p.id))
          .map(
            (p) =>
              '<div class="obraPraca">' +
              previa(p, 'atual') +
              '<strong>' +
              locais[p.id]!.nome +
              '</strong><div class="linhaProjeto">' +
              versoes
                .map((k, i) => (p[k] ? b('inserirAto:' + (p.id * 3 + i), nomes[i]!) : ''))
                .join('') +
              '</div></div>',
          )
          .join('') + b('montarPraca', 'Voltar', 'arrow-left'),
      ]
  }
  function acao(id: string, v: string, assistir: (p: Programa) => void) {
    if (
      ![
        'montarPraca',
        'escolherAto',
        'inserirAto',
        'subirAto',
        'tirarAto',
        'assistirLumis',
        'fixarLumis',
      ].includes(id)
    )
      return false
    if (id === 'escolherAto') {
      modal(id)
      return true
    }
    if (id === 'inserirAto') {
      const i = Math.floor(+v / 3),
        cena = ato(pagina(i), versoes[+v % 3], faixa)
      if (cena && liberado(i) && roteiro.length < 3) roteiro.push(cena)
    }
    if (id === 'subirAto' && +v > 0 && roteiro[+v]) {
      const i = +v
      ;[roteiro[i - 1], roteiro[i]] = [roteiro[i]!, roteiro[i - 1]!]
    }
    if (id === 'tirarAto') roteiro.splice(+v, 1)
    if (id === 'fixarLumis') {
      if (guardar(structuredClone(roteiro))) {
        cartaz = prepararAtos(roteiro, faixa)
        aviso = cartaz.length
          ? 'Apresentação guardada. Os Lumis vão repetir suas cenas na praça.'
          : 'Os Lumis vão aguardar uma nova estreia.'
      } else aviso = 'Não foi possível guardar. Seu ensaio continua aqui.'
    }
    if (id === 'assistirLumis' && roteiro.length && roteiro.every((c) => liberado(c.id))) {
      assistir({ lista: prepararAtos(roteiro, faixa), indice: 0, tempo: 0, passo: 0 })
      return true
    }
    modal('montarPraca')
    return true
  }
  function painel(
    a: { programa: Programa; pausa?: boolean },
    trilhas: HTMLElement,
    reduzir: boolean,
  ) {
    const p = a.programa,
      atual = p.lista[p.indice]!
    const k = reduzir ? p.passo : Math.min(3, Math.floor(p.tempo / 3))
    const fala = [
      entradas[atual.id],
      atual.id === 0
        ? 'Búzio virou para ' + ['a esquerda', 'o centro', 'a direita'][atual.d.curva ?? 1] + '.'
        : atual.id === 1 && atual.d.tracoIris
          ? 'A dobra encaixou. Olhe a pegada na sombra!'
          : locais[atual.id]!.resultado,
      p.indice === p.lista.length - 1
        ? 'Ipê guardou os desenhos. Até os rascunhos de Íris!'
        : 'Pitanga achou a próxima pista. ' + locais[p.lista[p.indice + 1]!.id]!.nome + '!',
      'Os quatro Lumis celebram sua criação!',
    ][k]
    const foco = trilhas.querySelector<HTMLElement>(':focus')?.dataset.id
    atualizarTrecho(
      trilhas,
      '<h2>' +
        (p.indice + 1) +
        ' / ' +
        p.lista.length +
        ' · ' +
        locais[atual.id]!.nome +
        '</h2><p>' +
        fala +
        '</p><div class="linhaProjeto atelier">' +
        b('outraCena:-1', 'Anterior', 'arrow-left') +
        (reduzir
          ? go('avancarLumis', 'Avançar etapa', 'footprints')
          : go('pausarLumis', a.pausa ? 'Continuar' : 'Pausar', a.pausa ? 'play' : 'hand')) +
        b('outraCena:1', 'Próxima', 'arrow-right') +
        b('vistaLumis', 'Outra vista', 'eye') +
        b('montarPraca', 'Editar cenas', 'notebook-pen') +
        b('sairProjeto', 'Voltar', 'door-open') +
        '</div>',
    )
    p.fala = k
    if (foco)
      trilhas.querySelector<HTMLElement>('[data-id="' + foco + '"]')?.focus({ preventScroll: true })
  }
  return {
    menu,
    acao,
    painel,
    get cartaz() {
      return cartaz
    },
  }
}
export function trocarAto(p: Programa, passo: number) {
  p.indice = (p.indice + passo + p.lista.length) % p.lista.length
  p.passo = 0
  p.tempo = 0
}
