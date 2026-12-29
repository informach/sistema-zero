import { expect, test } from 'bun:test'
import { novoArranjo, SONORA } from '@sistemazero/core/activity-games/sonora'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { ContaSonora, type EstadoSonora } from '../src/components/sonora/conta'
import { chaveSonora, type Musica, sonsDoPerfil } from '../src/components/sonora/galeria'
import { creationsCloudFor } from '../src/lib/canonical-creations-cloud'
import type { FetchLike } from '../src/lib/creations-cloud'

// Dois discos independentes. Só o servidor simulado e os bytes gzip são compartilhados.
function servidor() {
  type Item = {
    itemId: string
    revision: number
    name: string
    kind: string
    bytes: number
    itemUpdatedAt: string
  }
  const itens = new Map<string, Item>(),
    objetos = new Map<string, Uint8Array<ArrayBuffer>>(),
    reservas = new Map<string, Item>()
  const resposta = (data: unknown, status = 200) => Response.json(data, { status })
  const fetch: FetchLike = async (input, init) => {
    const url = new URL(String(input), 'https://app.test')
    const [, , , , ferramenta, id, acao] = url.pathname.split('/')
    if (url.host === 'r2.test') {
      const k = url.pathname.slice(1)
      if (init?.method === 'PUT') objetos.set(k, new Uint8Array(init.body as Uint8Array))
      return new Response(objetos.get(k))
    }
    const meio = url.pathname.startsWith('/api/criacoes/livres/sonora')
    const itemId = meio ? id : ferramenta
    const op = meio ? acao : id
    if (!itemId) return resposta({ items: [...itens.values()], nextCursor: null })
    const item = itens.get(itemId)
    const endereco = `https://r2.test/${itemId}`
    if (op === 'download' || op === 'baixar')
      return resposta({ downloadUrl: endereco, revision: item?.revision, item, parts: [] })
    if (op === 'upload' || op === 'reservar') {
      const body = JSON.parse(String(init?.body))
      const r = body.request ?? body
      if ((item?.revision ?? 0) !== r.baseRevision)
        return resposta(
          { error: { code: 'CREATION_STALE_BASE' }, details: { currentRevision: item?.revision } },
          409,
        )
      const revision = r.baseRevision + 1
      reservas.set(itemId, {
        itemId,
        name: r.name,
        kind: r.kind,
        revision,
        bytes: r.bytes,
        itemUpdatedAt: new Date().toISOString(),
      })
      return resposta({
        revision,
        bytes: r.bytes,
        formatVersion: 1,
        operationId: r.acceptance?.operationId,
        uploadUrl: endereco,
        method: 'PUT',
        headers: { 'content-type': 'application/gzip', 'if-none-match': '*' },
        parts: [],
      })
    }
    if (op === 'commit' || op === 'confirmar') {
      const salvo = reservas.get(itemId)!
      itens.set(itemId, salvo)
      return resposta({ item: { ...salvo, tool: 'sonora' } })
    }
    return resposta({}, 404)
  }
  return { fetch, itens }
}
async function cenario(band: AgeBand, audience: 'adult' | 'kids', fonte: 'canonical' | 'legacy') {
  const viewerId = crypto.randomUUID()
  const perfil = audience === 'kids' ? viewerId : `adult:${viewerId}`
  const key = chaveSonora(perfil, band)
  const anterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const servidorCompartilhado = servidor()
  const musica: Musica = { id: 'antiga', nome: 'Minha criação', band, ...novoArranjo(band) }
  if (SONORA[band].sequencia) musica.seq.push([2, 0])
  else {
    musica.partes[0]!.fx.push(0)
    musica.fx[0]!.eco = 20
  }
  const versoes = { antiga: [{ p: { ...musica, nome: 'Primeira' }, data: 123 }] }
  const a = new Map([[key, JSON.stringify({ lista: [musica], versoes })]]),
    b = new Map<string, string>()
  let estado: EstadoSonora = 'aqui'
  let conectado = false
  const abrir = (disco: Map<string, string>) => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => disco.get(k) ?? null,
        setItem: (k: string, v: string) => disco.set(k, v),
      },
    })
    return new ContaSonora(
      band,
      { viewerId, audience },
      () => {},
      (e) => {
        estado = e
      },
      () => undefined,
      creationsCloudFor(fonte, {
        tool: 'sonora',
        viewerId,
        audience,
        maxFormatVersion: 1,
        fetch: (input, init) =>
          conectado
            ? servidorCompartilhado.fetch(input, init)
            : Promise.reject(new TypeError('Sem conexão')),
        idleMs: 1,
      }),
    )
  }
  let sync = abrir(a)
  try {
    const original = a.get(key)
    expect(await sync.atualizar()).toBe(false)
    expect(a.get(key)).toBe(original)
    expect(String(estado)).toBe('aqui')
    expect(servidorCompartilhado.itens.size).toBe(0)
    conectado = true
    expect(await sync.atualizar()).toBe(true)
    await sync.concluir()
    expect(servidorCompartilhado.itens.get('antiga')?.revision).toBe(1)
    expect(String(estado)).toBe('guardado')
    sync.fechar()
    sync = abrir(b)
    await sync.atualizar()
    expect(sync.ler()?.lista).toEqual([musica])
    expect(sync.ler()?.versoes).toEqual(versoes)
    expect(sonsDoPerfil(perfil, band)[0]?.role).toBe('music')
    expect(sonsDoPerfil('outra', band)).toEqual([])
    const editar = (nome: string) => {
      const db = sync.ler()!
      sync.guardar({ ...db, lista: [{ ...musica, nome }] }, db)
    }
    editar('Segundo dispositivo')
    await sync.concluir()
    sync.fechar()
    sync = abrir(a)
    editar('Primeiro dispositivo')
    await sync.concluir()
    expect(
      sync
        .ler()
        ?.lista.map((m) => m.nome)
        .sort(),
    ).toEqual(['Primeiro dispositivo (cópia)', 'Segundo dispositivo'])
    expect(servidorCompartilhado.itens.size).toBe(2)
    sync.fechar()
    sync = abrir(b)
    await sync.atualizar()
    expect(sync.ler()?.lista).toHaveLength(2)
    expect(Object.values(sync.ler()!.versoes).map((v) => v.length)).toEqual([1, 1])
    await sync.atualizar()
    expect(servidorCompartilhado.itens.size).toBe(2)
  } finally {
    sync.fechar()
    if (anterior) Object.defineProperty(globalThis, 'localStorage', anterior)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
}
for (const fonte of ['legacy', 'canonical'] as const) {
  for (const faixa of AGE_BANDS)
    test(`Sonora ${fonte} migra, restaura e conserva edições simultâneas em ${faixa}`, () =>
      cenario(faixa, 'kids', fonte))
  test(`Sonora Família ${fonte} recupera a galeria de adulto`, () =>
    cenario('realizador', 'adult', fonte))
}
