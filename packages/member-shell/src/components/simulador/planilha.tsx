import {
  estatistico,
  type MachineFile,
  type PainelDe,
  painelDoTipo,
} from '@sistemazero/core/activity-games/simulador'
import {
  BarrasDoPc,
  Comando,
  type ComandoDaLinha,
  Comandos,
  LugarVazio,
  SaidaDoPc,
} from '@sistemazero/ui/kids/computador'
import {
  ArrowDownWideNarrow,
  ChartColumn,
  Divide,
  Funnel,
  Minus,
  Plus,
  Save,
  Sigma,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { BotaoDeDesenho, desde } from '../kids'
import { abertoEm, escrito, Janela, type Tela, useAtalhos } from './comum'
import { Figura, Figuras } from './figura'
import { Pesquisa } from './pesquisa'

const NUMERO = /^-?\d{0,6}([.,]\d{0,2})?$/
const valorDe = (t: string | undefined) => Number((t ?? '').replace(',', '.')) || 0

/** As pistas apontam os dados da pergunta, sem distinguir a resposta correta. */
function comparar({ faixa, c, s }: Tela) {
  if (faixa !== 'explorador') return
  const primeira = c.fields[0]
  const segunda = primeira && s.values[`campo:${primeira.id}`]
  switch (c.id) {
    case 'lab-1-0-2-2':
      return {
        linhas: ['Suco', 'Leite'],
        pista: 'Compare as barras de suco e leite. Quanto falta para ficarem iguais?',
      }
    case 'lab-1-1-2-1':
      return segunda
        ? { linhas: ['Pipoca'], pista: 'Leia a linha da pipoca nas duas turmas.' }
        : { coluna: 'Turma B', pista: 'Compare os três lanches da turma B.' }
    case 'lab-1-2-1-2':
      return segunda
        ? { linhas: ['Sol'], pista: 'Veja os dias de sol nas duas semanas.' }
        : { coluna: 'Semana 2', pista: 'Compare os números da segunda semana.' }
    case 'lab-1-2-2-1':
      return segunda
        ? { coluna: 'ambas', pista: 'Compare o total da manhã com o da tarde.' }
        : { coluna: 'Tarde', pista: 'Junte os lanches da tarde.' }
  }
}

export function Planilha(tela: Tela) {
  if (tela.c.lab && estatistico(tela.c.lab)) return <Pesquisa {...tela} />
  const p = painelDoTipo(tela.c, 'tabela')
  const aberta = abertoEm(tela.s, 'aberto:Planilha')
  if (!p) return aberta ? <Aberta tela={tela} f={aberta} /> : <Rascunho {...tela} />
  return p.preencher === 'contar' ? <Contar tela={tela} p={p} /> : <Dados tela={tela} p={p} />
}

/* ══ contar e pôr na tabela ══ */
function Contar({ tela, p }: { tela: Tela; p: PainelDe<'tabela'> }) {
  const { s, act } = tela
  const foco =
    tela.faixa === 'explorador' &&
    (tela.c.id === 'lab-1-1-2-2' ? 'Suco' : tela.c.id === 'lab-1-2-2-2' ? 'Pão' : null)
  const [contados, marcar] = useState<number[]>([])
  // Misturados sempre do mesmo jeito: a criança conta, volta e encontra tudo no lugar.
  const bandeja = useMemo(() => {
    const todos = p.linhas.flatMap((l, i) =>
      Array.from({ length: l.valores[p.coluna - 1] ?? 0 }, (_, n) => ({ ...l, i, n })),
    )
    return todos
      .map((x, k) => ({ ...x, ordem: (k * 7 + x.i * 3) % (todos.length + 2) }))
      .sort((a, b) => a.ordem - b.ordem)
  }, [p])
  return (
    <Janela tela={tela}>
      <div className="kz-bancada-do-pc">
        <div
          className="kz-bandeja-do-pc"
          role="group"
          aria-label="O que contar. Toque para marcar."
        >
          {bandeja.map((x, k) => (
            <button
              key={`${x.nome}-${x.n}`}
              type="button"
              aria-pressed={contados.includes(k)}
              aria-label={x.nome}
              onClick={() =>
                marcar(contados.includes(k) ? contados.filter((y) => y !== k) : [...contados, k])
              }
            >
              <Figura nome={x.art ?? 'maca'} />
            </button>
          ))}
        </div>
        <ul className="kz-contagem-do-pc" aria-label={p.titulo}>
          {p.linhas.map((l, i) => {
            const n = valorDe(s.values[`cel:${i}`])
            return (
              <li
                key={l.nome}
                data-comparar={
                  (foco === l.nome &&
                    p.linhas.every((_, k) => valorDe(s.values[`cel:${k}`]) > 0)) ||
                  undefined
                }
              >
                <Figura nome={l.art ?? 'maca'} />
                <b className="kz-nome">{l.nome}</b>
                <span>
                  <BotaoDeDesenho
                    icone={Minus}
                    rotulo={`Tirar um de ${l.nome}`}
                    menor
                    disabled={!n}
                    onClick={() => act(`cel:${i}`, n - 1)}
                  />
                  <output aria-live="polite">{n}</output>
                  <BotaoDeDesenho
                    icone={Plus}
                    rotulo={`Pôr mais um em ${l.nome}`}
                    menor
                    disabled={n >= 12}
                    onClick={() => act(`cel:${i}`, n + 1)}
                  />
                </span>
                <Figuras nome={l.art ?? 'maca'} quantas={n} />
              </li>
            )
          })}
        </ul>
      </div>
    </Janela>
  )
}

/* ══ a tabela com letras e números ══ */
function Dados({ tela, p }: { tela: Tela; p: PainelDe<'tabela'> }) {
  const { c, s, faixa, act } = tela
  const v = s.values
  const [escolhida, escolher] = useState(-1)
  const coluna = p.coluna - 1
  const foco = comparar(tela)
  // As missões de antes guardam o resultado pedido em `grafico`: 1 soma, 2 barras, 3 média.
  const antiga = !c.panel
  const ligado = {
    grafico: antiga ? v.grafico === '2' : !!v.grafico,
    soma: antiga ? v.grafico === '1' : !!v.soma,
    media: antiga ? v.grafico === '3' : !!v.media,
    ordem: !!v.ordem,
    filtro: !!v.filtro,
  }
  const valores = p.linhas.map((l, i) =>
    p.preencher ? valorDe(v[`cel:${i}`]) : (l.valores[coluna] ?? 0),
  )
  const linhas = p.linhas
    .map((l, i) => ({ ...l, i, valor: valores[i] ?? 0 }))
    .filter((l) => !ligado.filtro || !p.filtro || p.filtro.linhas.includes(l.i))
  if (ligado.ordem) linhas.sort((a, b) => b.valor - a.valor)
  const soma = linhas.reduce((t, l) => t + l.valor, 0)
  const compararBarras = linhas.flatMap((l, i) => (foco?.linhas?.includes(l.nome) ? [i] : []))
  const mudar = (qual: keyof typeof ligado) => {
    if (qual === 'grafico' || (antiga && (qual === 'soma' || qual === 'media')))
      act('grafico', ligado[qual] ? '' : { soma: 1, grafico: 2, media: 3 }[qual as 'soma'])
    else act(qual, ligado[qual] ? '' : 'sim')
  }
  const NOMES: Record<keyof typeof ligado, [string, ComandoDaLinha['icone']]> = {
    grafico: ['Gráfico de barras', ChartColumn],
    ordem: ['Maior primeiro', ArrowDownWideNarrow],
    filtro: [p.filtro ? `Só ${p.filtro.nome}` : 'Filtrar', Funnel],
    soma: ['Somar', Sigma],
    media: ['Média', Divide],
  }
  const comandos = p.comandos.filter((k) => !(k === 'filtro' && !p.filtro))
  const guardar = () => {
    if (p.preencher && !linhas.some((l) => v[`cel:${l.i}`]?.trim())) {
      tela.dizer('Preencha a tabela antes de salvar.')
      return
    }
    act(
      'salvar:pc',
      `tabela|${p.titulo}|${linhas.map((l) => `${l.nome} ${escrito(l.valor)}`).join(', ')}`.slice(
        0,
        400,
      ),
      'Tabela salva em Este PC.',
    )
  }
  const comArquivos = c.apps.includes('Arquivos')
  useAtalhos(!!tela.janela.emUso && comArquivos, (tecla) => {
    if (tecla !== 'Ctrl S') return false
    guardar()
    return true
  })
  const nomeDaColuna = p.colunas[p.coluna] ?? 'Valores'
  return (
    <Janela
      tela={tela}
      titulo={`Planilha, ${p.titulo}`}
      comandos={
        <>
          <Comandos
            rotulo="O que fazer com a tabela"
            comandos={comandos.map((k) => ({
              nome: NOMES[k][0],
              icone: NOMES[k][1],
              ligado: ligado[k],
              onClick: () => mudar(k),
            }))}
          />
          {comArquivos ? (
            <Comando
              icone={Save}
              tecla={desde(faixa, 'arquiteto') ? 'Ctrl S' : undefined}
              onClick={guardar}
            >
              Salvar tabela
            </Comando>
          ) : null}
        </>
      }
    >
      <div className="kz-bancada-do-pc">
        <div>
          {p.preencher ? (
            <ul className="kz-fichas-do-pc" aria-label="Fichas">
              {p.linhas.map((l) => (
                <li key={l.nome}>
                  {l.nome} <b>{escrito(l.valores[coluna] ?? 0)}</b>
                </li>
              ))}
            </ul>
          ) : null}
          {foco && (
            <p className="kz-pista-do-pc" role="status">
              {foco.pista}
            </p>
          )}
          <div className="kz-planilha-do-pc">
            <table>
              <thead>
                <tr>
                  <th aria-hidden />
                  {p.colunas.map((nome, i) => (
                    <th key={nome} scope="col">
                      {'ABCD'[i]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr data-nomes>
                  <th scope="row">1</th>
                  {p.colunas.map((nome) => (
                    <td key={nome}>{nome}</td>
                  ))}
                </tr>
                {linhas.map((l, r) => (
                  <tr
                    key={l.nome}
                    data-escolhida={l.i === escolhida || undefined}
                    onPointerDown={() => escolher(l.i)}
                    onFocus={() => escolher(l.i)}
                  >
                    <th scope="row">{r + 2}</th>
                    <td>{l.nome}</td>
                    {l.valores.map((n, i) => (
                      <td
                        key={p.colunas[i + 1]}
                        data-coluna={i === coluna || undefined}
                        data-comparar={
                          (foco &&
                            (foco.linhas?.includes(l.nome) ||
                              foco.coluna === 'ambas' ||
                              foco.coluna === p.colunas[i + 1])) ||
                          undefined
                        }
                      >
                        {p.preencher && i === coluna ? (
                          <input
                            inputMode="decimal"
                            aria-label={`${nomeDaColuna}, ${l.nome}`}
                            value={(v[`cel:${l.i}`] ?? '').replace('.', ',')}
                            onChange={(e) => {
                              if (NUMERO.test(e.target.value)) act(`cel:${l.i}`, e.target.value)
                            }}
                          />
                        ) : (
                          escrito(n)
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {ligado.soma || ligado.media ? (
            <div className="kz-saidas-do-pc" aria-live="polite">
              {ligado.soma ? (
                <SaidaDoPc nome={`Soma de ${nomeDaColuna}`} valor={escrito(soma)} cor="verde" />
              ) : null}
              {ligado.media ? (
                <SaidaDoPc
                  nome={`Média de ${nomeDaColuna}`}
                  valor={escrito(soma / Math.max(1, linhas.length))}
                  cor="roxo"
                />
              ) : null}
            </div>
          ) : null}
        </div>
        {ligado.grafico ? (
          <BarrasDoPc
            titulo={`${nomeDaColuna} por ${(p.colunas[0] ?? '').toLowerCase()}`}
            barras={linhas.map((l) => ({ nome: l.nome, valor: l.valor }))}
            destaque={
              compararBarras.length ? compararBarras : linhas.findIndex((l) => l.i === escolhida)
            }
          />
        ) : p.comandos.includes('grafico') ? (
          <LugarVazio cheio>O gráfico aparece aqui.</LugarVazio>
        ) : null}
      </div>
    </Janela>
  )
}

/** A tabela que a criança abriu em Arquivos, só para ler: cada frase dela numa linha. */
function Aberta({ tela, f }: { tela: Tela; f: MachineFile }) {
  return (
    <Janela tela={tela} titulo={`Planilha, ${f.name}`}>
      <div className="kz-planilha-do-pc" data-lendo>
        <table>
          <thead>
            <tr>
              <th aria-hidden />
              <th scope="col">A</th>
            </tr>
          </thead>
          <tbody>
            {f.body.split(/(?<=[.!?])\s+|[~\n]/).map((t, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a célula.
              <tr key={i}>
                <th scope="row">{i + 1}</th>
                <td>{t}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Janela>
  )
}

/** Uma folha para somar, quando a missão não traz uma tabela. */
function Rascunho(tela: Tela) {
  const [celulas, mudar] = useState(['', '', '', ''])
  const [pesquisa, abrir] = useState(false)
  if (pesquisa) return <Pesquisa {...tela} voltar={() => abrir(false)} rascunho={celulas} />
  return (
    <Janela tela={tela} titulo="Planilha, rascunho">
      <div className="kz-bancada-do-pc">
        <div>
          <button
            type="button"
            className="kz-resposta-do-pc"
            disabled={tela.bloqueada}
            onClick={() => abrir(true)}
          >
            Pesquisa e estatística
          </button>
          <div className="kz-planilha-do-pc">
            <table>
              <thead>
                <tr>
                  <th aria-hidden />
                  <th scope="col">A</th>
                </tr>
              </thead>
              <tbody>
                {celulas.map((t, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a célula.
                  <tr key={i}>
                    <th scope="row">{i + 1}</th>
                    <td>
                      <input
                        inputMode="decimal"
                        aria-label={`Célula A${i + 1}`}
                        value={t}
                        onChange={(e) => {
                          if (NUMERO.test(e.target.value))
                            mudar(celulas.map((x, n) => (n === i ? e.target.value : x)))
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <SaidaDoPc
          nome="Soma"
          valor={escrito(celulas.reduce((t, x) => t + valorDe(x), 0))}
          cor="verde"
        />
      </div>
    </Janela>
  )
}
