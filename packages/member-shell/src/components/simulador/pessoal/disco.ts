import { acoesLivres, reproduzir, type SimConfig } from '@sistemazero/core/activity-games/simulador'
import { catalogo, type Editor } from './catalogo'
import { type Arquivo, criar, type Dados, type Disco, type Marca, pagina } from './modelo'

const cores: Record<string, string> = {
  vermelho: '#ce383e',
  verde: '#158054',
  laranja: '#da6720',
  amarelo: '#f8c22c',
  azul: '#2861d4',
  escuro: '#25344a',
  claro: '#e5ecf5',
}
/** A versão 1 continua intacta, inclusive se um replay antigo não for compatível. */
export function importar(c: SimConfig, registro: string | null): Disco {
  const arquivos: Arquivo[] = []
  if (!registro) return { arquivos, pastas: [] }
  const s = reproduzir(c, acoesLivres.parse(JSON.parse(registro)))
  if (!s) throw Error('Registro antigo incompatível')
  const tipos: Record<string, Editor> = {
    projeto: 'Desenho',
    imagem: 'Desenho',
    texto: 'Texto',
    slides: 'Slides',
    tabela: 'Planilha',
  }
  function incluir(tipo: Editor, body: string, nome: string, lixo = false) {
    if (!body.trim() || !catalogo(c.band).includes(tipo)) return
    const dados: Dados = {}
    if (tipo === 'Desenho') {
      const lado = c.draw?.size ?? 8
      if (!/^\d+$/.test(body) || body.length !== lado * lado || !/[1-9]/.test(body)) return
      const marcas: Marca[] = []
      Array.from(body).forEach((v, i) => {
        if (v === '0') return
        const x = (i % lado) * 60,
          y = Math.floor(i / lado) * 60
        marcas.push({
          tipo: 'Retângulo',
          pontos: [x, y, x + 60, y + 60],
          preencher: true,
          camada: 0,
          espessura: 1,
          cor: cores[c.draw?.colors[Number(v) - 1] ?? ''] ?? cores.azul!,
        })
      })
      Object.assign(dados, { marcas, largura: lado * 60, altura: lado * 60 })
    } else if (tipo === 'Slides')
      dados.paginas = body.split('~').map((texto) => ({ ...pagina(), texto }))
    else if (tipo === 'Planilha') dados.grade = body.split(', ').map((t) => t.split(/ (?=-?\d+$)/))
    else dados.texto = body
    arquivos.push({ ...criar(tipo, arquivos, dados, nome), lixo })
  }
  for (const f of s.files) {
    const tipo = tipos[f.kind]
    if (tipo && !c.files.some((a) => a.id === f.id && a.body === f.body))
      incluir(tipo, f.body, f.name, f.folder === 'lixo')
  }
  for (const tipo of ['Texto', 'Desenho', 'Slides'] as const) {
    const r = s.values['rascunho:' + tipo]
    if (r && !s.files.some((f) => f.body === r && tipos[f.kind] === tipo))
      incluir(tipo, r, 'Rascunho de ' + tipo)
  }
  return { arquivos, pastas: [] }
}

export function discoLocal(chave: string) {
  let banco: Promise<IDBDatabase> | undefined
  function conectar() {
    banco ??= new Promise<IDBDatabase>((ok, erro) => {
      const req = indexedDB.open('sz-kids-computador', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('perfis')
      req.onsuccess = () => ok(req.result)
      req.onerror = () => erro(req.error)
    })
    return banco
  }
  return {
    async ler(): Promise<Disco | undefined> {
      const db = await conectar()
      return new Promise((ok, erro) => {
        const r = db.transaction('perfis').objectStore('perfis').get(chave)
        r.onsuccess = () => ok(r.result)
        r.onerror = () => erro(r.error)
      })
    },
    async gravar(valor: Disco) {
      const db = await conectar()
      return new Promise<void>((ok, erro) => {
        const t = db.transaction('perfis', 'readwrite')
        t.oncomplete = () => ok()
        t.onabort = () => erro(t.error)
        t.objectStore('perfis').put(valor, chave)
      })
    },
    fechar() {
      void banco?.then(
        (b) => b.close(),
        () => {},
      )
      banco = undefined
    },
  }
}
