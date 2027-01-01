import { painelDoTipo, quantosSlides } from '@sistemazero/core/activity-games/simulador'
import { useRef, useState } from 'react'
import { abertoEm, semInternet } from '../comum'
import { avaliar } from '../pessoal/contas'
import { sheet, slide } from './data'
import Aplicativos from './main'
import { paragrafo, tipos } from './modelo'

const tipoArquivo = {
  texto: 0,
  tabela: 1,
  slides: 2,
  pasta: 3,
  projeto: 5,
  imagem: 5,
  som: 5,
  link: 5,
}
const conteudoSlides = (quadros) =>
  quadros.map((q) => [q.title, q.body].filter(Boolean).join(' ').replace(/[~\n]/g, ' ')).join('~')
const partes = (body) => body.split(', ').map((x) => x.split(/ (?=-?\d+(?:[.,]\d+)?$)/))
function arquivo(f) {
  const type = tipoArquivo[f.kind]
  return {
    id: f.id,
    name: f.name,
    plain: f.body,
    parent: f.folder === 'pc' || f.folder === 'lixo' ? '' : f.folder,
    trash: f.folder === 'lixo',
    type,
    time: 0,
    versions: [],
    data:
      type === 0
        ? paragrafo(f.body)
        : type === 1
          ? [sheet(partes(f.body))]
          : type === 2
            ? f.body.split('~').map((x) => slide(x))
            : null,
  }
}
function rascunho(tela, app, p) {
  const { c, s, programa } = tela
  const nome = programa.id
  const id = s.values[`aberto:${nome}`] ?? `rascunho-${nome}`
  const aberto = abertoEm(s, `aberto:${nome}`)
  const plain = s.values[`rascunho:${nome}`]
  if (app > 2) return null
  const pesquisa = tela.pesquisa
  const name =
    s.values[`nomeEditor:${nome}`] ??
    (app === 0 ? c.write?.name : app === 2 ? c.slides?.name : p?.titulo) ??
    (pesquisa ? 'Pesquisa da feira' : aberto?.name) ??
    nome
  const linhas = pesquisa
    ? pesquisa.celulas.map((v) => [v])
    : p
      ? [p.colunas].concat(
          p.linhas.map((l, i) => [
            l.nome,
            ...l.valores.map((x, j) =>
              p.preencher && j + 1 === p.coluna ? (s.values[`cel:${i}`] ?? '') : String(x),
            ),
          ]),
        )
      : aberto
        ? partes(aberto.body)
        : []
  const data =
    app === 0
      ? paragrafo(plain ?? c.write?.lines?.join('\n') ?? '')
      : app === 1
        ? [sheet(linhas)]
        : Array.from({ length: Math.max(1, quantosSlides(c)) }, (_, i) =>
            slide(plain?.split('~')[i] ?? c.slides?.ready?.[i] ?? ''),
          )
  return {
    type: app,
    id,
    name,
    data,
    plain: plain ?? (app === 0 ? (c.write?.lines?.join('\n') ?? '') : ''),
    versions: [],
    time: 0,
    parent: aberto?.folder ?? 'pc',
  }
}
function comPesquisa(anterior, celulas) {
  const { doc, pesquisa } = anterior
  if (pesquisa.every((v, i) => v === celulas[i])) return doc
  const copia = structuredClone(doc)
  celulas.forEach((v, i) => {
    if (v === pesquisa[i]) return
    copia.data[0].rows[i] ??= []
    copia.data[0].rows[i][0] = v
  })
  return copia
}
/** Só comandos aceitos pelo motor entram na tentativa. Formatação, imagens e
 * anotações ficam com a janela da atividade e nunca vão ao disco pessoal. */
export default function Atividade({ tela, guia, memoria }) {
  const { c, s, janela, act, dizer, programa } = tela
  const app = tipos.indexOf(programa.id)
  const p = app === 1 ? painelDoTipo(c, 'tabela') : null
  const nativo = rascunho(tela, app, p)
  const files = s.files.map((f) => ({
    ...arquivo(f),
    detalhe: s.values['acesso:' + f.id] ?? f.info?.status ?? f.info?.when,
  }))
  const [destino, escolher] = useState('')
  const [, refrescar] = useState(0)
  const posicoes = useRef(new Map())
  const chave = `${programa.id}:${nativo?.id}`
  const anterior = memoria.get(chave)
  const assinatura = JSON.stringify(nativo)
  const aberto = abertoEm(s, `aberto:${programa.id}`)
  const chaveDeArquivo = (pasta, nome) => JSON.stringify([programa.id, pasta, nome])
  const salvo = aberto && memoria.get(chaveDeArquivo(aberto.folder, aberto.name))
  // A pesquisa e o editor usam o mesmo intervalo A1:A12. A troca de
  // visualização preserva as demais colunas, abas e fórmulas do aluno.
  const pesquisa = tela.pesquisa
  const doc =
    pesquisa && anterior?.pesquisa
      ? comPesquisa(anterior, pesquisa.celulas)
      : anterior?.assinatura === assinatura
        ? anterior.doc
        : nativo &&
            salvo &&
            salvo.corpo === aberto.body &&
            (app === 1 || salvo.corpo === nativo.plain)
          ? { ...salvo.doc, id: nativo.id, parent: aberto.folder, name: nativo.name }
          : nativo
  const nuvem = !semInternet(s)
  if (nuvem) files.push({ id: 'nuvem', name: 'Nuvem', type: 3, parent: '', versions: [], time: 0 })
  const locais = [{ id: 'pc', name: 'Este PC' }, ...files.filter((f) => f.type === 3 && !f.trash)]
  const lugar = locais.find((x) => x.id === (destino || doc?.parent)) ?? locais[0]
  const nome = programa.id
  function sinal(k, v, ok) {
    if (String(v).length > 480) {
      dizer(
        'Esta parte da atividade aceita até 480 caracteres. Encurte o conteúdo antes de enviar.',
      )
      return false
    }
    return act(k, v, ok)
  }
  function registrar(f, attrs = {}) {
    if (app === 3) {
      const antigo = files.find((x) => x.id === f.id)
      if (!antigo) {
        return sinal(`nova:${f.parent || 'pc'}`, f.name)
      }
      if (f.id === 'nuvem') return
      if ('name' in attrs) return sinal(`renomear:${f.id}`, f.name)
      else if ('trash' in attrs) return sinal(f.trash ? 'excluir' : 'restaurar', f.id)
      else if ('parent' in attrs) return sinal(`mover:${f.parent || 'pc'}`, f.id)
      return
    }
    if (!doc) return
    let proxima = assinatura
    if (f.name !== doc.name) {
      if (!sinal('nome', `${nome}|${f.name}`)) return
      proxima = JSON.stringify({ ...nativo, name: f.name })
    } else if (f.data !== doc.data) {
      if (app === 0 && f.plain !== doc.plain) {
        if (!sinal('rascunho:Texto', f.plain)) return
        proxima = JSON.stringify({ ...nativo, data: paragrafo(f.plain), plain: f.plain })
      }
      if (app === 2) {
        const texto = conteudoSlides(f.data)
        if (texto !== conteudoSlides(doc.data)) {
          if (!sinal('rascunho:Slides', texto)) return
          proxima = JSON.stringify({
            ...nativo,
            data: Array.from({ length: Math.max(1, quantosSlides(c)) }, (_, i) =>
              slide(texto.split('~')[i] ?? c.slides?.ready?.[i] ?? ''),
            ),
            plain: texto,
          })
        }
      }
      if (p?.preencher) {
        const grade = f.data[0].rows
        const mudancas = p.linhas.flatMap((_, i) =>
          grade[i + 1]?.[p.coluna] !== doc.data[0].rows[i + 1]?.[p.coluna] ? [i] : [],
        )
        if (mudancas.length > 1) {
          dizer('Preencha uma linha da missão por vez.')
          return
        }
        if (mudancas.length) {
          const i = mudancas[0],
            valor = avaliar([[], ...grade])[i + 2]?.[p.coluna]?.texto ?? ''
          if (!sinal(`cel:${i}`, valor)) return
          const nova = structuredClone(nativo)
          nova.data[0].rows[i + 1][p.coluna] = valor.replace(',', '.')
          proxima = JSON.stringify(nova)
        }
      }
    }
    let dadosPesquisa
    if (pesquisa) {
      const linhas = f.data[0].rows
      dadosPesquisa = pesquisa.celulas.map((_, i) => linhas[i]?.[0] ?? '')
      if (dadosPesquisa.some((v) => !/^\d{0,3}$/.test(v))) {
        dizer(
          'Use minutos inteiros de 0 a 999 na coluna A da pesquisa. Faça cálculos nas outras colunas.',
        )
        return
      }
      if (dadosPesquisa.some((v, i) => v !== pesquisa.celulas[i])) pesquisa.preencher(dadosPesquisa)
    }
    memoria.set(chave, { assinatura: proxima, doc: f, pesquisa: dadosPesquisa })
    refrescar((n) => n + 1)
  }
  function salvar() {
    if (!doc) return
    const corpo =
      app === 0
        ? doc.plain
        : app === 2
          ? conteudoSlides(doc.data)
          : avaliar([[], ...doc.data[0].rows])
              .slice(p ? 2 : 1)
              .map((row) =>
                row
                  .map((x) => x.texto)
                  .join(' ')
                  .trim(),
              )
              .filter(Boolean)
              .join(', ')
    const tipo = ['texto', 'tabela', 'slides'][app]
    if (sinal(`salvar:${lugar.id}`, [tipo, doc.name, corpo].join('|'), `Salvo em ${lugar.name}.`)) {
      const atualizado = {
        ...doc,
        versions: [{ data: doc.data, time: Date.now() }, ...doc.versions].slice(0, 12),
      }
      memoria.set(chaveDeArquivo(lugar.id, doc.name), { corpo, doc: atualizado })
      registrar(atualizado)
    }
  }
  function launch(i, f) {
    if (app === 3 && f && files.some((x) => x.id === f.id)) {
      const origem = s.files.find((x) => x.id === f.id)
      if (origem && sinal('abrir', f.id, `${origem.name} aberto.`) && !tela.ler(origem)) {
        tela.verEmArquivos?.(origem)
        guia()
      }
      return
    }
    if (f && i === app && app === 3) {
      sinal(`nova:${f.parent || 'pc'}`, f.name)
      return
    }
    if (f && i === app) {
      registrar({ ...f, id: doc.id, name: doc.name, plain: f.plain ?? '' })
      return
    }
    if (!c.apps.includes(tipos[i])) {
      dizer('Esse programa não faz parte desta atividade.')
      return
    }
    tela.abrir(tipos[i])
  }
  const command = {
    save: salvar,
    executar: sinal,
    podeColar: !!s.clip.length,
    hasFiles: c.apps.includes('Arquivos'),
    present: () => sinal('apresentar', conteudoSlides(doc.data)),
    strong: s.values.formato === 'forte',
    bold: () => sinal('formato', s.values.formato === 'forte' ? 'normal' : 'forte'),
    chart: p?.comandos.includes('grafico')
      ? (ligado) => sinal('grafico', ligado ? '2' : '')
      : undefined,
    column: p?.coluna,
    guia,
  }
  const leitura = abertoEm(s, `lendo:${nome}`) ?? abertoEm(s, `aberto:${nome}`)
  const controls = doc && (
    <div className="kz-suite-destino">
      <label>
        Guardar em
        <select value={lugar.id} onChange={(e) => escolher(e.target.value)}>
          {locais.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      {leitura && (
        <button type="button" onClick={guia}>
          Ler {leitura.name}
        </button>
      )}
      {p?.comandos.map((k) =>
        k === 'grafico' ? null : (
          <button
            type="button"
            key={k}
            onClick={() => {
              if (!c.panel && (k === 'soma' || k === 'media'))
                sinal('grafico', k === 'soma' ? 1 : 3)
              else sinal(k, s.values[k] ? '' : 'sim')
              guia()
            }}
          >
            {
              {
                soma: 'Somar',
                media: 'Média',
                ordem: 'Maior primeiro',
                filtro: p.filtro?.nome ?? 'Filtrar',
              }[k]
            }
          </button>
        ),
      )}
    </div>
  )
  return (
    <Aplicativos
      app={app}
      doc={doc}
      files={files}
      write={registrar}
      launch={launch}
      active={janela.emUso && !tela.bloqueada}
      status="Arquivos desta atividade"
      mission
      command={command}
      positions={posicoes.current}
      controls={controls}
    />
  )
}
