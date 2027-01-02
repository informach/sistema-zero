import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'
import { tarefaDoRecanto } from '@sistemazero/arquipelago-contracts/recanto'
import { decorativa } from '@sistemazero/molda-cenarios-core/composicao'
import { Mesh, Scene } from 'three'
import arte from '../src/aventura/cenarios/arte.json'
import fontes from '../src/aventura/cenarios/fontes.json'
import planta from '../src/aventura/cenarios/implantacao.json'
import { implantarCenarios, ramaisDosCenarios } from '../src/aventura/cenarios/montagem'
import type { Colisor, Instancia, Solido, Volume } from '../src/aventura/contratos'
import { locais } from '../src/aventura/expedicoes'
import { type Faixa, propostas } from '../src/aventura/faixas'
import { montarIlha, type Patamar } from '../src/aventura/ilhas/montagem'
import { objetosDaIlha } from '../src/aventura/ilhas/objetos'
import { relevoDasIlhas } from '../src/aventura/ilhas/relevo'
import { liberarDecoracao } from '../src/aventura/ilhas/reserva'
import { abrirLivro, convidar, convites, cultivar, plantas } from '../src/aventura/jornada'
import { catalogo } from '../src/aventura/missoes/catalogo'
import modelos from '../src/aventura/modelos.json'
import { ARQUIPELAGO } from '../src/aventura/motor'
import { atlas, ramais } from '../src/aventura/patio/atlas'
import { nivelar, reservar } from '../src/aventura/patio/terreno'
import recanto from '../src/aventura/recanto/arte.json'
import { comporRecanto } from '../src/aventura/recanto/cena'
import * as mirante from '../src/aventura/recanto/planta'
import { montarRecantos } from '../src/aventura/recantos'
import { montarGeometrias } from '../src/aventura/recursos/acervo'
import { decodificar } from '../src/aventura/recursos/decodificar'
import { restaurarProgresso } from '../src/aventura/sessao/progresso'
import { abrirSinais } from '../src/aventura/sinais'
import { LOTE_DA_CASA_GRANDE } from '../src/sistemas/construcao/lote'

const lote = { ...LOTE_DA_CASA_GRANDE, ocupadas: [] }
function criar(faixa: Faixa, fase = 'inicio') {
  const g = restaurarProgresso({ faixa }, lote)
  const livro = abrirLivro(g)
  g.livro = livro
  if (fase !== 'inicio') {
    g.phase = 6
    for (const [i, planta] of plantas.entries()) cultivar(livro, i, planta)
    if (fase === 'festa') {
      for (const i of plantas.keys()) cultivar(livro, i, 'regar')
      livro.colheitas[0] = 1
      g.pets = [2]
      for (const animal of convites[faixa].ordem) convidar(livro, faixa, animal)
      livro.piquenique = true
    }
  }
  const sinais = abrirSinais(livro)
  const patio = { descoberto: false, concluidos: 0, insigniaRecolhida: false }
  const dados = { g, livro, sinais, patio, faixa, oficinas: locais }
  return catalogo(dados)
}

// O gerador continua sorteando na ordem do jogo. Registrar os traços dos caminhos;
// o ruído por pixel e os glifos de placas não são malhas nem volumes físicos.
const caminhos: { ilha: number; pontos: number[][]; largura: number; cor: string }[] = []
let setor = 0
let pontos: number[][] = []
const pincel = {
  lineWidth: 0,
  strokeStyle: '',
  beginPath() {
    pontos = []
  },
  lineTo(x: number, z: number) {
    pontos.push([x, z + offset(setor)])
  },
  moveTo(x: number, z: number) {
    this.lineTo(x, z)
  },
  stroke() {
    if (pontos.length)
      caminhos.push({ ilha: setor, pontos, largura: this.lineWidth, cor: this.strokeStyle })
  },
  createRadialGradient() {
    return { addColorStop() {} }
  },
  fill() {},
  fillText() {},
  strokeRect() {},
  ellipse() {},
  arc() {},
  roundRect() {},
  closePath() {},
  translate() {},
  scale() {},
  fillRect() {},
  save() {},
  restore() {},
  rotate() {},
}
Object.defineProperty(globalThis, 'document', {
  value: { createElement: () => ({ getContext: () => pincel }) },
  configurable: true,
})
const files = Object.fromEntries(
  await Promise.all(
    Object.entries({ ...modelos, ...arte, ...recanto }).map(async ([id, data]) => [
      id,
      montarGeometrias(await decodificar(id, data)),
    ]),
  ),
)
const flats: Patamar[] = []
const offset = (i: number) => (i ? -700 : 0)
const ilha = (z: number) => (z < -323 ? 1 : 0)
const original = relevoDasIlhas(flats, ARQUIPELAGO, ilha, offset)
const land = (x: number, z: number) => nivelar(x, z, original(x, z))
const areas = atlas.locais.flatMap((lista, i) =>
  lista.map(([nome, x, z], ponto) => ({
    id: (i ? 'b' : 'f') + String(ponto).padStart(2, '0'),
    nome,
    x,
    z: z + offset(i),
    ilha: i,
    ponto,
  })),
)
const pecas: {
  area: string
  id: string
  modelo: string
  matriz: number[]
  volume: boolean
  fase?: string
}[] = []
const solids: Volume[] = []
const solid: Solido = (
  x,
  z,
  w,
  d,
  ang = 0,
  home = false,
  base = land(x, z),
  height = 6,
  circular = false,
) => {
  let ativo = false
  const hit = {
    setEnabled(v: boolean) {
      ativo = v
    },
    isEnabled() {
      return ativo
    },
  } as unknown as Colisor
  if (!home)
    solids.push({
      x,
      z,
      w,
      d,
      ang,
      base,
      height,
      circular,
      hit,
      c: Math.cos(ang),
      s: Math.sin(ang),
    })
  return hit
}
const world = { removeCollider() {} } as unknown as Parameters<typeof reservar>[1]['world']
const navegante = { remover() {} } as unknown as Parameters<typeof reservar>[2]
const scene = new Scene()
const objetos = objetosDaIlha(scene, files, land, solid, -11, (n) => (n ? -650 : 40), ilha)
const chaves = new Map<Instancia, { area: string; id: string }>()
for (const i of [0, 1]) {
  setor = i
  const gerador = montarIlha(i, {
    offset,
    ...objetos,
    flats,
    land,
    geo: ARQUIPELAGO.slice(0, 2),
    lotX: -11,
    pals: [],
    solid,
    solids,
    prepararMapa() {},
    ground: [],
    world,
    ramais: i
      ? undefined
      : [...ramais, mirante.ramalDoRecanto, mirante.recuo, ...ramaisDosCenarios],
  })
  for (const etapa of gerador) if (etapa === 'volumes') break
  const ordem = planta.areas
    .filter((a) => a.ilha === i)
    .flatMap((a) => a.pecas.map((_, j) => ({ area: a.id, id: a.id + '/' + j })))
  let n = 0
  const put: typeof objetos.put = (...args) => {
    const item = objetos.put(...args)
    chaves.set(item, ordem.shift() ?? { area: 'f17', id: 'f17/' + n++ })
    return item
  }
  implantarCenarios(
    i,
    offset(i),
    scene,
    land,
    solid,
    { ...objetos, put },
    { world, solids },
    navegante,
  )
  if (ordem.length) throw Error('Implantação incompleta')
  if (!i) {
    reservar(objetos, { world, solids }, navegante)
    liberarDecoracao(objetos, { world, solids }, navegante, mirante.reservaDoRecanto)
    comporRecanto(put)
  }
}
const proxima = (x: number, z: number) =>
  areas.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)).id
for (const [modelo, lote] of Object.entries(objetos.batch))
  for (const [i, p] of lote.items.entries()) {
    const chave = chaves.get(p) ?? { area: proxima(p.x, p.z), id: 'base/' + modelo + '/' + i }
    pecas.push({ ...chave, modelo, matriz: p.m.toArray(), volume: !!p.collider })
  }
const livro = abrirLivro(restaurarProgresso({ faixa: 'faisca' }, lote))
const inicioDosRecantos = solids.length
const atividades = montarRecantos({ ...objetos, land, solid, scene, livro })
scene.updateMatrixWorld(true)
const proximos = new Map<Mesh, Set<string>>()
for (const fase of ['inicio', 'brotos', 'festa']) {
  livro.piquenique = fase === 'festa'
  livro.colheitas[0] = livro.piquenique ? 1 : 0
  for (const [j, planta] of plantas.entries())
    livro.canteiros[j] = fase === 'inicio' ? null : { planta, etapa: fase === 'brotos' ? 1 : 2 }
  atividades.atualizar()
  for (const [x, z] of [
    [-79, 6],
    [70, -566],
  ] as const) {
    atividades.mostrar(x, z)
    scene.traverseVisible((o) => {
      if (!(o instanceof Mesh) || !o.name || !files[o.name]) return
      const lista = proximos.get(o) ?? new Set<string>()
      lista.add(fase)
      proximos.set(o, lista)
    })
  }
}
for (const [o, fases] of proximos) {
  const { x, z } = o.position
  pecas.push({
    area: proxima(x, z),
    id: 'atividade/' + pecas.length,
    modelo: o.name,
    matriz: o.matrixWorld.toArray(),
    volume: false,
    fase: [...fases].join(','),
  })
}
const volumes = solids.map((v, i) => [
  v.x,
  v.z,
  v.w,
  v.d,
  v.ang,
  Number(v.circular),
  v.base,
  v.height,
  Number(i >= inicioDosRecantos && v.hit.isEnabled()),
])
const todos: Record<string, string> = { ...modelos, ...arte, ...recanto }
const arte3d = Object.fromEntries(pecas.map((p) => [p.modelo, todos[p.modelo]]))
const faixas = Object.keys(propostas) as Faixa[]
const perfis = faixas.map((faixa) => ({
  faixa,
  missoes: criar(faixa),
  brotos: criar(faixa, 'brotos'),
  festa: criar(faixa, 'festa'),
  convite: convites[faixa].pista,
  tarefa: tarefaDoRecanto[faixa],
}))
if (
  areas.length !== 33 ||
  perfis.length !== 7 ||
  perfis.some(
    (p) =>
      p.missoes.length !== 53 ||
      p.missoes.some((m) => !areas.some((a) => a.ilha === m.ilha && a.ponto === m.ponto)),
  )
)
  throw Error('Vínculos incompletos')
const terreno = areas.map((a) =>
  Array.from({ length: 51 * 51 }, (_, j) =>
    land(a.x + (j % 51) - 25, a.z + Math.floor(j / 51) - 25),
  ),
)
// A expansão existe somente na oficina. Estes dados não participam do
// manifesto de implantação e não reservam bits no salvamento.
const ilhas = ARQUIPELAGO.filter((t) => ['sua-ilha', 'bosque', 'vila-doce'].includes(t.id)).map(
  (t) => ({
    id: t.id,
    centro: t.centro,
    nome: t.nome,
    indice: ARQUIPELAGO.indexOf(t),
    ensaio: t.id === 'vila-doce',
  }),
)
const vila = ilhas.find((t) => t.id === 'vila-doce')!
const ensaio = {
  ilhas,
  areas: [
    {
      id: 'doce-cais',
      nome: 'Cais das Cores',
      ilha: vila.indice,
      ponto: 0,
      x: vila.centro.x,
      z: vila.centro.z + 46,
    },
    { id: 'doce-jardim', nome: 'Jardim dos Ecos', ilha: vila.indice, ponto: 1, ...vila.centro },
  ],
  ligacoes: [
    { origem: 'f10', destino: 'b06', meio: 'ponte' },
    { origem: 'b06', destino: 'b10', meio: 'trilha' },
    { origem: 'f05', destino: 'f10', meio: 'trilha' },
    { origem: 'f05', destino: 'doce-cais', meio: 'barco' },
    { origem: 'doce-cais', destino: 'doce-jardim', meio: 'trilha' },
    { origem: 'doce-cais', destino: 'b10', meio: 'barco' },
  ],
}
const dados = {
  areas,
  caminhos,
  planta,
  flats,
  pecas,
  volumes,
  perfis,
  mirante,
  terreno,
  fontes,
  arte: arte3d,
}
const digest = createHash('sha256').update(JSON.stringify(dados)).digest('hex')
const destino = new URL(
  '../../members/src/application/cenarios/ilhas.generated.json',
  import.meta.url,
)
const json =
  JSON.stringify({ digest, conteudo: gzipSync(JSON.stringify(dados)).toString('base64') }) + '\n'
if (process.argv.includes('--check')) {
  const anterior = JSON.parse(readFileSync(destino, 'utf8'))
  if (
    anterior.digest !== digest ||
    gunzipSync(Buffer.from(anterior.conteudo, 'base64')).toString() !== JSON.stringify(dados)
  )
    throw Error('Divergência geométrica ou funcional. Refaça a revisão das ilhas antes de ativar.')
} else writeFileSync(destino, json)
console.log({ digest, pecas: pecas.length, volumes: volumes.length })
// Contrato pequeno usado pelo leitor do jogo e pelo serviço. O acervo não entra no cliente.
const permitidas = pecas.filter(decorativa)
const arquivo = new URL(
  '../../molda-cenarios-core/src/base-aventura.generated.json',
  import.meta.url,
)
// O formato do arquivo pode mudar sem mudar as coordenadas ou o contrato.
function conferirOuGravar(caminho: URL, dados: string, erro: string) {
  if (process.argv.includes('--check')) {
    if (JSON.stringify(JSON.parse(readFileSync(caminho, 'utf8'))) !== dados.trim())
      throw Error(erro)
    return
  }
  const biome = fileURLToPath(new URL('../../../node_modules/.bin/biome', import.meta.url))
  const formatado = execFileSync(biome, ['format', '--stdin-file-path', fileURLToPath(caminho)], {
    input: dados,
  })
  writeFileSync(caminho, formatado)
}
const base =
  JSON.stringify({
    digest,
    pecas: permitidas.map((p) => ({
      id: p.id,
      modelo: p.modelo,
      x: p.matriz[12],
      y: p.matriz[13],
      z: p.matriz[14],
    })),
    protegidos: volumes.filter((v) =>
      permitidas.some(
        (p) =>
          Math.hypot(p.matriz[12]! - v[0]!, p.matriz[14]! - v[1]!) <
          Math.hypot(v[2]!, v[3]!) / 2 + 3,
      ),
    ),
  }) + '\n'
conferirOuGravar(arquivo, base, 'Base da Aventura divergente.')
const expansao = new URL(
  '../../members/src/application/cenarios/ensaio.generated.json',
  import.meta.url,
)
const montagem: typeof pecas = []
const obstaculos: number[][] = []
const caminhosDeTeste: typeof caminhos = []
function compor(
  area: string,
  modelo: string,
  x: number,
  z: number,
  h: number,
  giro = 0,
  solido = true,
) {
  const destino = ensaio.areas.find((a) => a.id === area)!
  const nome = 'cenario_' + modelo
  const f = files[nome]!
  if (!arte3d[nome]) throw Error(nome)
  const item = new Mesh()
  item.position.set(destino.x + x, 2, destino.z + z)
  item.rotation.y = giro
  const escala = h / f.d[1]!
  item.scale.setScalar(escala)
  item.updateMatrix()
  montagem.push({
    area,
    id: area + '/' + montagem.length,
    modelo: nome,
    matriz: item.matrix.toArray(),
    volume: solido,
  })
  if (solido)
    obstaculos.push([
      item.position.x,
      item.position.z,
      f.d[0]! * escala * 0.75,
      f.d[2]! * escala * 0.75,
      giro,
      0,
      2,
      h,
    ])
}
for (const local of ensaio.areas) {
  const { id, x, z, ilha } = local
  caminhosDeTeste.push({
    ilha,
    pontos: [
      [x, z - 23],
      [x, z + 23],
    ],
    largura: 4.6,
    cor: '#ffe2ad',
  })
  for (const lado of [-1, 1]) {
    compor(id, 'banco', lado * 9, 1, 1.1, (-lado * Math.PI) / 2)
    for (const [dx, dz, h] of [
      [15, -11, 7],
      [18, -7, 5],
      [16, 8, 7],
      [13, 12, 5],
    ] as const) {
      compor(id, 'copa', lado * dx, dz, h, lado * 0.45)
      compor(id, 'arbusto', lado * (dx - 2), dz + 1, 1.2, lado, false)
      compor(id, 'flora', lado * (dx - 3), dz + 1.5, 0.64, lado, false)
    }
  }
}
compor('doce-cais', 'quiosque', -7, -5, 4, 0.42)
compor('doce-cais', 'mapa', 4, 4, 2.4, -0.4)
compor('doce-cais', 'guiche', 7, -6, 3.5, -0.42)
compor('doce-jardim', 'pavilhao', 0, -13, 6)
for (const lado of [-1, 1]) compor('doce-jardim', 'lanterna', lado * 4, -3, 2)
compor('doce-jardim', 'lanterna', 0, -6, 2)
const destinos = {
  ...ensaio,
  pecas: montagem,
  volumes: obstaculos,
  caminhos: caminhosDeTeste,
  altura: 2,
}
const texto = JSON.stringify(destinos) + '\n'
conferirOuGravar(expansao, texto, 'Ligações de ensaio divergentes.')
