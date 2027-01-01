import { expect, test } from 'bun:test'
import { documentoSonora, novoArranjo, SONORA } from '@sistemazero/core/activity-games/sonora'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { capaEmDados } from '../src/components/sonora/capa'
import { ContaSonora, type EstadoSonora } from '../src/components/sonora/conta'
import {
  chaveSonora,
  faixaDaMusica,
  type Musica,
  sonsDoPerfil,
} from '../src/components/sonora/galeria'
import { musicasProntas } from '../src/components/sonora/prontas'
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
    thumb: string | null
    deletedAt?: string
  }
  /** `recusa`: a conta lê, e não tem licença para guardar; ou nem a leitura ela aceita. */
  const casa: { recusa: false | 'guardar' | 'tudo' } = { recusa: false }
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
    if (casa.recusa === 'tudo') return resposta({ error: { code: 'FORBIDDEN' } }, 403)
    if (!itemId) return resposta({ items: [...itens.values()], nextCursor: null })
    const item = itens.get(itemId)
    if (init?.method === 'DELETE') {
      const base = JSON.parse(String(init.body)).baseRevision
      if (!item || item.revision !== base)
        return resposta({ error: { code: 'CREATION_STALE_BASE' } }, 409)
      const apagada = { ...item, revision: base + 1, deletedAt: new Date().toISOString() }
      itens.set(itemId, apagada)
      return resposta({ itemId, revision: apagada.revision, item: apagada })
    }
    const endereco = `https://r2.test/${itemId}`
    if (op === 'download' || op === 'baixar') {
      if (!item || item.deletedAt) return resposta({ error: { code: 'NOT_FOUND' } }, 404)
      return resposta({ downloadUrl: endereco, revision: item?.revision, item, parts: [] })
    }
    if (op === 'upload' || op === 'reservar') {
      if (casa.recusa) return resposta({ error: { code: 'FORBIDDEN' } }, 403)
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
        itemUpdatedAt: r.itemUpdatedAt ?? new Date().toISOString(),
        thumb: r.thumb ?? null,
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
  return { fetch, itens, casa }
}
type Fonte = 'canonical' | 'legacy'
type Disco = Map<string, string>
interface Casa {
  servidor: ReturnType<typeof servidor>
  musica: Musica
  versoes: Record<string, { p: Musica; data: number }[]>
  perfil: string
  /** O aparelho onde a música nasceu e um segundo, vazio. */
  a: Disco
  b: Disco
  ligar(): void
  estado(): EstadoSonora
  /** Abre o Sonora num aparelho e fecha o que estava aberto. A faixa muda quando a criança cresce. */
  abrir(disco: Disco, faixa?: AgeBand, ativa?: string): ContaSonora
}
async function emCasa(
  band: AgeBand,
  audience: 'adult' | 'kids',
  fonte: Fonte,
  provar: (casa: Casa) => Promise<void>,
) {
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
  let aberta: ContaSonora | undefined
  const abrir = (disco: Disco, faixa = band, ativa?: string) => {
    aberta?.fechar()
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => disco.get(k) ?? null,
        setItem: (k: string, v: string) => disco.set(k, v),
      },
    })
    aberta = new ContaSonora(
      faixa,
      { viewerId, audience },
      () => {},
      (e) => {
        estado = e
      },
      () => ativa,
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
    return aberta
  }
  try {
    await provar({
      servidor: servidorCompartilhado,
      musica,
      versoes,
      perfil,
      a,
      b,
      ligar: () => {
        conectado = true
      },
      estado: () => estado,
      abrir,
    })
  } finally {
    aberta?.fechar()
    if (anterior) Object.defineProperty(globalThis, 'localStorage', anterior)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
}

test('a conta sem licença para guardar diz que a música fica aqui, e ela não se perde', async () => {
  for (const [fonte, recusa] of [
    ['canonical', 'guardar'],
    ['legacy', 'guardar'],
    ['canonical', 'tudo'],
    ['legacy', 'tudo'],
  ] as const)
    await emCasa('realizador', 'adult', fonte, async (casa) => {
      casa.servidor.casa.recusa = recusa
      casa.ligar()
      const sync = casa.abrir(casa.a)
      await sync.atualizar()
      await sync.concluir()
      expect(casa.estado()).toBe('soAqui')
      expect(sync.ler()?.lista.map((m) => m.nome)).toEqual(['Minha criação'])
      expect(casa.servidor.itens.size).toBe(0)
    })
})

const cenario = (band: AgeBand, audience: 'adult' | 'kids', fonte: Fonte) =>
  emCasa(band, audience, fonte, async (casa) => {
    const { a, b, musica, versoes, perfil, abrir, estado } = casa
    const servidorCompartilhado = casa.servidor
    const key = chaveSonora(perfil, band)
    let sync = abrir(a)
    const original = a.get(key)
    expect(await sync.atualizar()).toBe(false)
    expect(a.get(key)).toBe(original)
    expect(estado()).toBe('aqui')
    expect(servidorCompartilhado.itens.size).toBe(0)
    casa.ligar()
    expect(await sync.atualizar()).toBe(true)
    await sync.concluir()
    expect(servidorCompartilhado.itens.get('antiga')?.revision).toBe(1)
    expect(estado()).toBe('guardado')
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
    sync = abrir(b)
    await sync.atualizar()
    expect(sync.ler()?.lista).toHaveLength(2)
    expect(Object.values(sync.ler()!.versoes).map((v) => v.length)).toEqual([1, 1])
    await sync.atualizar()
    expect(servidorCompartilhado.itens.size).toBe(2)
  })

test('a música leva a capa e a hora em que mudou; as antigas ganham as delas', () =>
  emCasa('construtor', 'kids', 'legacy', async ({ a, abrir, ligar, servidor, musica }) => {
    ligar()
    const sync = abrir(a)
    await sync.atualizar()
    await sync.concluir()
    const enviada = servidor.itens.get('antiga')
    expect(enviada?.thumb).toBe(capaEmDados(musica))
    // Como as de antes das capas: na conta sem a imagem e, no aparelho, sem a hora.
    servidor.itens.set('antiga', { ...enviada!, thumb: null })
    const db = sync.ler()!
    delete db.nuvem!.antiga!.em
    a.set([...a.keys()][0]!, JSON.stringify(db))
    await sync.atualizar()
    await sync.concluir()
    const agora = servidor.itens.get('antiga')
    expect(agora).toMatchObject({ revision: 2, thumb: capaEmDados(musica) })
    expect(agora?.itemUpdatedAt).toBe(enviada!.itemUpdatedAt)
    await sync.atualizar()
    await sync.concluir()
    expect(servidor.itens.get('antiga')?.revision).toBe(2)
  }))

test('mudar o nome, copiar e apagar valem na conta e nos outros aparelhos', () =>
  emCasa('explorador', 'kids', 'canonical', async ({ a, b, abrir, ligar, servidor, musica }) => {
    ligar()
    let sync = abrir(b)
    await sync.atualizar()
    sync = abrir(a)
    await sync.atualizar()
    await sync.concluir()
    sync.renomear('antiga', 'Festa na lua')
    const copia = sync.copiar('antiga', 'Festa na lua 2')
    await sync.concluir()
    expect(servidor.itens.get('antiga')?.name).toBe('Festa na lua')
    expect(servidor.itens.get(copia)?.name).toBe('Festa na lua 2')
    expect(sync.ler()?.lista.find((m) => m.id === copia)?.seq).toEqual(musica.seq)
    sync = abrir(b)
    await sync.atualizar()
    expect(sync.ler()?.lista).toHaveLength(2)
    await sync.apagar('antiga')
    await sync.apagar(copia)
    // A última música também sai, e a galeria vazia continua abrindo.
    expect(sync.ler()?.lista).toEqual([])
    sync = abrir(a)
    await sync.atualizar()
    expect(sync.ler()?.lista).toEqual([])
    await sync.concluir()
    expect([...servidor.itens.values()].every((item) => item.deletedAt)).toBe(true)
  }))

test('o que mudou aqui depois de apagado em outro aparelho continua, como música nova', () =>
  emCasa('explorador', 'kids', 'legacy', async ({ a, b, abrir, ligar, servidor }) => {
    ligar()
    let sync = abrir(a)
    await sync.atualizar()
    await sync.concluir()
    sync = abrir(b)
    await sync.atualizar()
    await sync.apagar('antiga')
    // O primeiro aparelho ainda não sabe e muda a música.
    sync = abrir(a)
    sync.renomear('antiga', 'Mudei depois')
    await sync.concluir()
    await sync.atualizar()
    await sync.concluir()
    const [viva] = sync.ler()!.lista
    expect(sync.ler()?.lista).toHaveLength(1)
    expect(viva?.nome).toBe('Mudei depois')
    expect(viva?.id).not.toBe('antiga')
    expect(servidor.itens.get(viva!.id)?.deletedAt).toBeUndefined()
    expect(servidor.itens.get('antiga')?.deletedAt).toBeDefined()
  }))

test('as músicas crescem com a criança: continuam na faixa nova, e nada some', () =>
  emCasa(
    'faisca',
    'kids',
    'canonical',
    async ({ a, b, perfil, abrir, ligar, servidor, musica }) => {
      // Sem internet, a que nunca subiu passa sozinha para a galeria da faixa nova.
      let sync = abrir(a, 'construtor')
      await sync.atualizar()
      expect(sync.ler()?.lista).toEqual([musica])
      expect(sync.ler()?.versoes.antiga).toHaveLength(1)
      expect(JSON.parse(a.get(chaveSonora(perfil, 'faisca'))!).lista).toEqual([])
      // Na conta ela guarda a faixa em que foi feita: soa igual, e a faixa de antes ainda a acha.
      ligar()
      await sync.atualizar()
      await sync.concluir()
      expect(servidor.itens.get('antiga')).toMatchObject({ revision: 1, kind: 'sonora-faisca' })
      sync = abrir(b, 'realizador')
      await sync.atualizar()
      expect(sync.ler()?.lista).toEqual([musica])
      expect(sonsDoPerfil(perfil, 'realizador')[0]).toMatchObject({ name: 'Minha criação' })
      // Quem está numa faixa de antes não recebe o que não cabe nela.
      const grande: Musica = {
        id: 'grande',
        nome: 'Oito',
        band: 'realizador',
        ...novoArranjo('realizador'),
      }
      sync.guardar({ lista: [grande], versoes: {} }, null)
      await sync.concluir()
      sync = abrir(new Map(), 'faisca')
      expect(await sync.atualizar()).toBe(true)
      expect(sync.ler()?.lista.map((m) => m.id)).toEqual(['antiga'])
    },
  ))

test('ao ser mudada, a música antiga ganha o tamanho da faixa e nunca vira grade', () => {
  expect(faixaDaMusica('faisca', 'explorador')).toBe('explorador')
  expect(faixaDaMusica('construtor', 'visionario')).toBe('visionario')
  expect(faixaDaMusica('faisca', 'arquiteto')).toBe('explorador')
  expect(faixaDaMusica('explorador', 'realizador')).toBe('explorador')
  for (const band of AGE_BANDS) expect(faixaDaMusica(band, band)).toBe(band)
})

test('sem internet a música não sai: nada some só de um lado', () =>
  emCasa('explorador', 'adult', 'legacy', async ({ a, abrir }) => {
    const sync = abrir(a)
    await sync.atualizar()
    sync.renomear('antiga', 'Outro nome')
    await expect(sync.apagar('antiga')).rejects.toThrow()
    expect(sync.ler()?.lista.map((m) => m.nome)).toEqual(['Outro nome'])
  }))

test('a música tirada da galeria não aparece no Estúdio', () => {
  const p = { id: 'tirada', nome: 'Tirada', band: 'faisca', ...novoArranjo('faisca') } as const
  const anterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => JSON.stringify({ lista: [p], versoes: {} }) },
  })
  try {
    expect(sonsDoPerfil('ana', 'faisca').length).toBeGreaterThan(0)
    expect(sonsDoPerfil('ana', 'faisca', new Set(['tirada']))).toEqual([])
  } finally {
    if (anterior) Object.defineProperty(globalThis, 'localStorage', anterior)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})

test('a capa cheia cabe no limite da conta, e a de cada música é só dela', () => {
  for (const band of AGE_BANDS) {
    const cheia = novoArranjo(band)
    if (SONORA[band].sequencia)
      cheia.seq = Array.from({ length: SONORA[band].sequencia }, (_, i) => [0, i % 8])
    else cheia.partes[0]!.mel = Array.from({ length: 128 }, (_, i) => i)
    for (const som of [0, 1, 2, 3])
      expect(capaEmDados({ ...cheia, som, band }).length).toBeLessThan(12_000)
  }
  const [uma, outra] = musicasProntas('faisca')
  expect(capaEmDados(uma!)).not.toBe(capaEmDados(outra!))
})

test('as músicas prontas são válidas e têm o tamanho da faixa', () => {
  for (const band of AGE_BANDS) {
    const prontas = musicasProntas(band)
    expect(prontas).toHaveLength(SONORA[band].sequencia ? 6 : 0)
    for (const musica of prontas) {
      expect(musica.seq).toHaveLength(SONORA[band].sequencia)
      expect(documentoSonora.safeParse({ v: 1, musica, versoes: [] }).success).toBe(true)
    }
  }
})

for (const fonte of ['legacy', 'canonical'] as const) {
  test(`Sonora ${fonte} confirma o nome na conta e traz a mesma música em outro aparelho`, () =>
    emCasa('construtor', 'kids', fonte, async (casa) => {
      casa.ligar()
      const primeiro = casa.abrir(casa.a)
      await primeiro.atualizar()
      await primeiro.concluir()
      primeiro.renomear('antiga', 'Canção da Lua')
      expect(await primeiro.nomeConfirmado('antiga', 'Canção da Lua')).toBe(true)
      expect(await primeiro.nomeConfirmado('antiga', 'Outra')).toBe(false)
      const segundo = casa.abrir(casa.b)
      await segundo.atualizar()
      expect(segundo.ler()?.lista).toEqual([{ ...casa.musica, nome: 'Canção da Lua' }])
      expect(segundo.ler()?.versoes).toEqual(casa.versoes)
    }))

  for (const faixa of AGE_BANDS)
    test(`Sonora ${fonte} migra, restaura e conserva edições simultâneas em ${faixa}`, () =>
      cenario(faixa, 'kids', fonte))
  test(`Sonora Família ${fonte} recupera a galeria de adulto`, () =>
    cenario('realizador', 'adult', fonte))
}

test('um pedido da família não substitui a música em edição nem encerra uma gravação recusada', () =>
  emCasa('explorador', 'kids', 'canonical', async ({ a, abrir, ligar, servidor, musica }) => {
    ligar()
    const mesa = abrir(a, 'explorador', 'antiga')
    await mesa.atualizar()
    await mesa.concluir()
    expect(mesa.renomearPelaFamilia('antiga', 'O vento')).toBeFalse()
    expect(mesa.ler()?.lista[0]?.nome).toBe(musica.nome)
    const galeria = abrir(a)
    await galeria.atualizar()
    servidor.casa.recusa = 'guardar'
    expect(galeria.renomearPelaFamilia('antiga', 'O vento')).toBeTrue()
    const confirmou = await galeria.nomeConfirmado('antiga', 'O vento').catch(() => false)
    expect(confirmou).toBeFalse()
    expect(servidor.itens.get('antiga')?.name).toBe(musica.nome)
    expect(galeria.ler()?.lista.find((m) => m.id === 'antiga')?.nome).toBe('O vento')
  }))

test('Sonora • em outro aparelho adianta só a próxima música e conserva a ordem da conta', async () => {
  await emCasa('faisca', 'kids', 'canonical', async (casa) => {
    casa.ligar()
    const origem = casa.abrir(casa.a)
    await origem.atualizar()
    await origem.concluir()
    for (const nome of ['Outra', 'Mais uma', 'Última']) {
      origem.copiar('antiga', nome)
      await origem.concluir()
    }
    const ids = [...casa.servidor.itens.keys()]
    expect(ids).toHaveLength(4)
    const destino = casa.abrir(casa.b)
    const original = casa.servidor.fetch
    const espera = Promise.withResolvers<void>()
    const segunda = Promise.withResolvers<void>()
    const pedidos: string[] = []
    casa.servidor.fetch = async (input, init) => {
      const url = new URL(String(input), 'https://app.test')
      if (url.host === 'r2.test') {
        pedidos.push(url.pathname.slice(1))
        if (pedidos.length === 1) await espera.promise
        else if (pedidos.length === 2) segunda.resolve()
      }
      return original(input, init)
    }
    const leitura = destino.atualizar()
    try {
      await Promise.race([segunda.promise, Bun.sleep(1000)])
      await Bun.sleep(5)
      expect(pedidos).toEqual(ids.slice(0, 2))
      expect(destino.ler()).toBeNull()
    } finally {
      espera.resolve()
      await leitura
    }
    expect(await leitura).toBe(true)
    expect(destino.ler()?.lista.map((m) => m.id)).toEqual(ids)
    expect(pedidos).toEqual(ids)
  })
})

test('Sonora • uma transferência com falha não apaga nem impede as outras e pode ser refeita', async () => {
  await emCasa('realizador', 'adult', 'canonical', async (casa) => {
    casa.ligar()
    const origem = casa.abrir(casa.a)
    await origem.atualizar()
    await origem.concluir()
    const ausente = origem.copiar('antiga', 'Na fila')
    await origem.concluir()
    const ultima = origem.copiar('antiga', 'Outra')
    await origem.concluir()
    const destino = casa.abrir(casa.b)
    const original = casa.servidor.fetch
    casa.servidor.fetch = async (input, init) => {
      if (String(input) === `https://r2.test/${ausente}`) return new Response(null, { status: 403 })
      return original(input, init)
    }
    expect(await destino.atualizar()).toBe(false)
    expect(destino.ler()?.lista.map((m) => m.id)).toEqual(['antiga', ultima])
    casa.servidor.fetch = original
    expect(await destino.atualizar()).toBe(true)
    expect(destino.ler()?.lista.map((m) => m.id)).toEqual(['antiga', ultima, ausente])
  })
})
