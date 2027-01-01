import type { criarMissoes, EventoMissao } from '@sistemazero/molda-cenarios-core/v2'
import {
  conferirAtividades,
  type DocumentoDeCenario,
  dentroDaArea,
  type FonteDeAlturas,
  type PontoAtivo,
  pontoAtivo,
  transformacaoDoMarcador,
} from '@sistemazero/molda-cenarios-core/v2'
import {
  Box3,
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Triangle,
  Vector3,
} from 'three'
import type { FonteDeColisao, MundoDoTeste } from './colisoes'
import type { MovimentoDoTeste } from './movimento'

const chave = (p: PontoAtivo) => `@atividade/${p.id}`
const centro = (p: PontoAtivo) => new Vector3(p.x, p.y, p.z)
const cores = {
  area: 0x00ae97,
  portal: 0x205cf4,
  usar: 0xf4ab1d,
  chegar: 0x12ac89,
  sequencia: 0xffad25,
  bloco: 0xe77832,
  placa: 0x784adf,
  portao: 0x2455ac,
}
export function pontosDoTeste(
  doc: DocumentoDeCenario,
  ocultos: ReadonlySet<string>,
  fonte?: FonteDeAlturas,
) {
  const pontos: PontoAtivo[] = []
  for (const m of doc.marcadores) {
    if (ocultos.has(m.id) || m.oculto) continue
    const a = pontoAtivo(m)
    if (a)
      pontos.push({
        ...a,

        ...transformacaoDoMarcador(doc, m, fonte).posicao,
      })
  }
  return pontos
}

/** Peças de ensaio. Somente os comandos de autoria alteram o documento. */
export class AtividadesDoTeste {
  readonly grupo = new Group()
  readonly fontes: FonteDeColisao[] = []
  private readonly pecas = new Map<
    string,
    Mesh<BoxGeometry | CylinderGeometry, MeshStandardMaterial>
  >()
  private mapa?: (PontoAtivo & { feito: boolean })[]
  private readonly feitos = new Set<string>()
  private readonly passos = new Map<string, number>()
  private readonly pontos: PontoAtivo[]
  private readonly chegadas: PontoAtivo[]
  private aviso = ''
  private perto: PontoAtivo | undefined
  private area = ''
  private resumo?: ReturnType<ReturnType<typeof criarMissoes>['estado']>
  private progresso = ''
  private readonly alvoPorPeca = new Map<string, string>()
  private sincronizar() {
    this.resumo = this.missoes?.estado()
    this.progresso = this.missoes?.salvar() ?? ''
  }
  private registrar(id: string, evento: EventoMissao) {
    if (!this.missoes) return
    this.missoes.registrar(id, evento)
    this.sincronizar()
  }
  restaurar(mundo: MundoDoTeste) {
    for (const id of this.missoes?.realizados() ?? []) {
      const p = this.pontos.find((q) => q.id === id)!
      if (p.tipo === 'portal') continue
      this.acender(p)
      if (p.tipo === 'sequencia')
        for (const q of this.pontos)
          if (q.tipo === 'sequencia' && q.grupo === p.grupo) this.acender(q)
      if (p.tipo === 'placa')
        for (const q of this.pontos)
          if (q.grupo === p.grupo) {
            if (q.tipo === 'bloco') {
              this.mover(q, mundo, p.x, p.y + 0.47, p.z)
              this.acender(q)
            }
            if (q.tipo === 'portao') this.mover(q, mundo, q.x, q.y + 6, q.z)
          }
    }
  }
  constructor(
    entrada: PontoAtivo[],
    raio: number,
    private readonly missoes?: ReturnType<typeof criarMissoes>,
  ) {
    this.sincronizar()
    const erros = conferirAtividades(entrada, raio)
    if (erros.length) throw Error(erros.join(' '))
    if (missoes?.reiniciadas.length)
      this.aviso = `Requisitos alterados. Reiniciadas · ${missoes.reiniciadas.join(', ')}`
    const placas = new Map(entrada.filter((p) => p.tipo === 'placa').map((p) => [p.grupo, p.id]))
    const finais = new Map<string, PontoAtivo>()
    for (const p of entrada)
      if (p.tipo === 'sequencia' && p.ordem > (finais.get(p.grupo)?.ordem ?? 0))
        finais.set(p.grupo, p)
    this.pontos = entrada
      .filter((p) => {
        // As duas pontas de uma passagem continuam disponíveis para voltar.
        if (p.tipo === 'portal') return true
        const alvo =
          p.tipo === 'sequencia'
            ? finais.get(p.grupo)!.id
            : p.tipo === 'bloco' || p.tipo === 'portao'
              ? placas.get(p.grupo)!
              : p.id
        this.alvoPorPeca.set(p.id, alvo)
        return !missoes || missoes.visivel(alvo)
      })
      .map((p) => ({ ...p }))
    this.chegadas = this.pontos.filter((p) => p.tipo === 'chegar')
    for (const p of this.pontos) {
      const bloco = p.tipo === 'bloco',
        portao = p.tipo === 'portao',
        placa = p.tipo === 'placa'
      if (p.tipo === 'area') continue
      const solido = !placa && p.tipo !== 'portal' && p.raio > 0
      const r = placa ? 0.62 : solido ? p.raio : p.alcance
      const geometria = bloco
        ? new BoxGeometry(0.94, 0.94, 0.94)
        : portao
          ? new BoxGeometry(3, 3.8, 0.32)
          : new CylinderGeometry(r, r, solido ? 1.5 : 0.035, 32)
      const mesh = new Mesh(
        geometria,
        new MeshStandardMaterial({
          color: cores[p.tipo],
          transparent: !solido && !bloco && !portao,
          opacity: solido || bloco || portao ? 1 : 0.64,
          depthWrite: solido || bloco || portao,
        }),
      )
      mesh.position.set(p.x, p.y + (bloco ? 0.47 : portao ? 1.9 : solido ? 0.75 : 0.024), p.z)
      mesh.updateMatrix()

      this.pecas.set(p.id, mesh)
      this.grupo.add(mesh)
      if (bloco || portao || solido)
        this.fontes.push({ geometria, matriz: mesh.matrix, objeto: chave(p) })
    }
  }
  private mover(p: PontoAtivo, mundo: MundoDoTeste, x: number, y: number, z: number) {
    const mesh = this.pecas.get(p.id)!
    mesh.position.set(x, y, z)
    mesh.updateMatrix()
    mundo.reposicionar(chave(p), mesh.matrix)
  }
  reiniciar(mundo: MundoDoTeste) {
    this.missoes?.reiniciar()
    this.sincronizar()
    this.mapa = undefined
    this.feitos.clear()
    this.passos.clear()
    this.aviso = ''
    this.perto = undefined
    this.area = ''
    for (const p of this.pontos) {
      if (p.tipo === 'area') continue
      const mesh = this.pecas.get(p.id)!
      mesh.material.color.setHex(cores[p.tipo])
      if (p.tipo === 'bloco' || p.tipo === 'portao') {
        this.mover(p, mundo, p.x, p.y + (p.tipo === 'bloco' ? 0.47 : 1.9), p.z)
      }
    }
  }
  private acender(p: PontoAtivo) {
    this.mapa = undefined
    this.feitos.add(p.id)
    this.pecas.get(p.id)!.material.color.setHex(0x0bbb6b)
  }
  private empurrar(p: PontoAtivo, m: MovimentoDoTeste, mundo: MundoDoTeste) {
    const mesh = this.pecas.get(p.id)!,
      b = mesh.position
    const dx = b.x - m.posicao.x,
      dz = b.z - m.posicao.z
    if (
      !m.noChao ||
      Math.abs(b.y - 0.47 - m.posicao.y) > 0.2 ||
      Math.min(Math.abs(dx), Math.abs(dz)) > 0.43
    )
      return 'Fique no chão, atrás do bloco.'
    const passo =
      Math.abs(dx) > Math.abs(dz)
        ? new Vector3(Math.sign(dx), 0, 0)
        : new Vector3(0, 0, Math.sign(dz))
    const fim = b.clone().add(passo)
    const caixa = new Box3().setFromPoints([b, fim]).expandByScalar(0.469)
    const tri = new Triangle()
    let impedido = false
    try {
      mundo.triangulosNaCaixa(caixa, 20000, (_i, _t, c) => {
        if (c.objeto !== chave(p) && !impedido) {
          tri.a.set(c.a.x, c.a.y, c.a.z)
          tri.b.set(c.b.x, c.b.y, c.b.z)
          tri.c.set(c.c.x, c.c.y, c.c.z)
          impedido = caixa.intersectsTriangle(tri)
        }
        return false
      })
    } catch {
      return 'Não consegui conferir o caminho do bloco.'
    }
    if (impedido) return 'O caminho do bloco está ocupado.'
    for (const x of [-0.42, 0, 0.42])
      for (const z of [-0.42, 0, 0.42]) {
        const ponto = new Vector3(fim.x + x, fim.y - 0.445, fim.z + z)
        const apoio = mundo.rastrear(ponto, ponto.clone().setY(ponto.y - 0.05), chave(p))
        if (!apoio || apoio.normal.y < 0.95) return 'O bloco precisa de piso plano.'
      }
    this.mapa = undefined
    this.mover(p, mundo, fim.x, fim.y, fim.z)
    const placa = this.pontos.find((q) => q.tipo === 'placa' && q.grupo === p.grupo)!
    if (Math.hypot(fim.x - placa.x, fim.z - placa.z, fim.y - 0.47 - placa.y) > 0.18)
      return 'Bloco movido. Leve até a placa.'
    this.registrar(placa.id, 'placa')
    this.acender(placa)
    this.acender(p)
    for (const q of this.pontos)
      if (q.tipo === 'portao' && q.grupo === p.grupo) this.mover(q, mundo, q.x, q.y + 6, q.z)
    return 'Placa ativada pelo bloco. Desafio concluído!'
  }
  atualizar(m: MovimentoDoTeste, mundo: MundoDoTeste, soChegadas = false) {
    if (!soChegadas) {
      this.perto = undefined
      this.area = ''
    }
    if (m.modo === 'voo' || m.caiu) return
    let menor = Infinity,
      area = Infinity
    for (const p of soChegadas ? this.chegadas : this.pontos) {
      if (this.feitos.has(p.id) || p.tipo === 'portao' || p.tipo === 'placa') continue
      const pos = p.tipo === 'bloco' ? this.pecas.get(p.id)!.position : p
      const d = Math.hypot(pos.x - m.posicao.x, pos.z - m.posicao.z)
      if (
        d > (p.tipo === 'bloco' ? m.raio + 1 : p.alcance) ||
        (p.tipo !== 'area' && Math.abs(m.posicao.y - pos.y) > m.altura)
      )
        continue
      if (p.tipo === 'area') {
        if (p.alcance < area && dentroDaArea(p, m.posicao)) {
          area = p.alcance
          this.area = p.nome
        }
        continue
      }
      if (d >= menor && p.tipo !== 'chegar') continue
      if (this.missoes && p.tipo !== 'portal' && !this.missoes.aceita(this.alvoPorPeca.get(p.id)!))
        continue
      const de = m.posicao.clone()
      de.y += m.altura * 0.46
      const ate = new Vector3(pos.x, pos.y + (p.tipo === 'bloco' ? 0 : 0.48), pos.z)
      if (mundo.rastrear(de, ate, chave(p), p.objeto)) continue
      if (p.tipo === 'chegar') {
        this.acender(p)
        this.registrar(p.id, 'chegar')
        this.aviso = `Chegou a ${p.nome}`
        continue
      }
      this.perto = p
      menor = d
    }
  }
  readonly aoPasso = (m: MovimentoDoTeste, mundo: MundoDoTeste) => {
    if (this.chegadas.length) this.atualizar(m, mundo, true)
  }
  usar(m: MovimentoDoTeste, mundo: MundoDoTeste) {
    if (m.pausado || m.caiu || m.modo === 'voo') return
    this.atualizar(m, mundo)
    const p = this.perto
    if (!p) return
    if (p.tipo === 'portal') {
      const outro = this.pontos.find(
        (q) => q.tipo === 'portal' && q.grupo === p.grupo && q.id !== p.id,
      )!
      const de = centro(outro)
      de.y += 0.3
      const hit = mundo.rastrear(de, centro(outro).add(new Vector3(0, -0.5, 0)))
      if (
        !hit ||
        hit.normal.y < 0.68 ||
        mundo.resolver(hit.ponto, m.altura, m.raio).posicao.distanceTo(hit.ponto) > 0.01 ||
        mundo.rastrear(
          hit.ponto.clone().setY(hit.ponto.y + 0.01),
          hit.ponto.clone().setY(hit.ponto.y + m.altura),
        )
      ) {
        this.aviso = 'Saída bloqueada. Confira o piso e o espaço livre.'
        return
      }
      m.transferir(hit.ponto)
      this.registrar(p.id, 'atravessar')
      this.aviso = `Chegou a ${outro.nome}`
    } else if (p.tipo === 'bloco') this.aviso = this.empurrar(p, m, mundo)
    else if (p.tipo === 'sequencia') {
      const passo = this.passos.get(p.grupo) ?? 0
      const lista = this.pontos.filter((q) => q.tipo === 'sequencia' && q.grupo === p.grupo)
      if (p.ordem !== passo + 1) {
        this.mapa = undefined
        this.passos.delete(p.grupo)
        for (const q of lista) {
          this.feitos.delete(q.id)
          this.pecas.get(q.id)!.material.color.setHex(cores.sequencia)
        }
        this.aviso = `Ordem incorreta. Recomece por ${lista.find((q) => q.ordem === 1)!.nome}`
      } else {
        this.acender(p)
        this.passos.set(p.grupo, p.ordem)
        if (p.ordem === lista.length) this.registrar(p.id, 'sequencia')
        this.aviso =
          p.ordem === lista.length
            ? 'Sequência concluída!'
            : `Próximo passo · ${lista.find((q) => q.ordem === p.ordem + 1)!.nome}`
      }
    } else {
      this.acender(p)
      this.registrar(p.id, 'usar')
      this.aviso = `${p.nome} · concluído!`
    }
    this.atualizar(m, mundo)
  }
  estado() {
    this.mapa ??= this.pontos.map((q) => ({
      ...q,
      ...(q.tipo === 'bloco'
        ? { x: this.pecas.get(q.id)!.position.x, z: this.pecas.get(q.id)!.position.z }
        : {}),
      feito: this.feitos.has(q.id),
    }))
    const p = this.perto
    return {
      missoes: this.resumo,
      progresso: this.progresso,
      area: this.area,
      aviso: this.aviso,
      acao: p
        ? (p.tipo === 'portal' ? 'Atravessar' : p.tipo === 'bloco' ? 'Empurrar' : 'Usar') +
          ' · ' +
          p.nome
        : '',
      pontos: this.mapa,
    }
  }
  descartar() {
    this.grupo.removeFromParent()
    for (const mesh of this.pecas.values()) {
      mesh.material.dispose()
      mesh.geometry.dispose()
    }
    this.pecas.clear()
  }
}
