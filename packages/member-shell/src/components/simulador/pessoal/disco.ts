import { acoesLivres, reproduzir, type SimConfig } from '@sistemazero/core/activity-games/simulador'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { chaveLivre } from '../livre'
import { catalogo, type Editor } from './catalogo'
import { disponivel, preservarOcultos, reunir, vazio } from './conciliar'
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

export type Registro = Disco & { conta?: Disco }
type Origem = { perfil: string; faixa: AgeBand; legado: (faixa: AgeBand) => Disco }

export function discoLocal(chave: string, origem?: Origem) {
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
    /** A transação serializa inclusive abas e janelas distintas no mesmo aparelho. */
    async atualizar(aplicar: (anterior: Registro | undefined) => Registro): Promise<Registro> {
      const db = await conectar()
      return new Promise((ok, erro) => {
        const t = db.transaction('perfis', 'readwrite')
        const perfis = t.objectStore('perfis')
        const leitura = perfis.get(chave)
        let valor: Registro
        t.oncomplete = () => ok(valor)
        t.onabort = () => erro(t.error)
        function gravar(antes: Registro | undefined, migrando = false) {
          try {
            if (!origem || !antes) {
              valor = aplicar(antes)
              if (antes && !antes.conta) perfis.put(antes, chave + ':antes-da-nuvem')
              if (valor !== antes) perfis.put(valor, chave)
              return
            }
            const faixa = origem.faixa
            const vista = {
              ...disponivel(antes, faixa),
              conta: disponivel(antes.conta ?? vazio, faixa),
            }
            valor = aplicar(vista)
            if (migrando || valor !== vista)
              perfis.put(
                {
                  ...preservarOcultos(antes, valor, faixa),
                  conta: preservarOcultos(antes.conta ?? vazio, valor.conta ?? vazio, faixa),
                },
                chave,
              )
          } catch (e) {
            t.abort()
            erro(e)
          }
        }
        leitura.onsuccess = () => {
          if (leitura.result || !origem) return gravar(leitura.result)
          // Ler as origens e criar o disco compartilhado na mesma transação. As
          // cópias antigas permanecem intactas, mesmo que falte espaço na gravação.
          const pedidos = AGE_BANDS.map((f) => perfis.get(chaveLivre(origem.perfil, f)))
          pedidos[pedidos.length - 1]!.onsuccess = () => {
            try {
              const registros: Registro[] = pedidos.map(
                (r, i) => r.result ?? origem.legado(AGE_BANDS[i]!),
              )
              gravar(
                {
                  ...reunir(registros),
                  conta: reunir(registros.map((d) => d.conta ?? vazio)),
                },
                true,
              )
            } catch (e) {
              t.abort()
              erro(e)
            }
          }
        }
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
