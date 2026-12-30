import { Comando } from '@sistemazero/ui/kids/computador'
import { ChartColumn, Copy, Download, Plus, Sigma, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Campo, CampoDeLista } from '../../kids'
import { avaliar, csv, endereco, exibir, importarCSV, letra } from './contas'
import { criar, type Ferramenta } from './modelo'
import { baixar } from './saida'

const inicial = () => Array.from({ length: 5 }, () => ['', '', ''])
export function Grafico({
  grade,
  coluna = 1,
  filtro = '',
}: {
  grade: string[][]
  coluna?: number
  filtro?: string
}) {
  const itens = avaliar(grade)
    .slice(1)
    .map((l, i) => ({ nome: l[0]?.texto || String(i + 1), valor: l[coluna]?.valor }))
    .filter(
      (x, i) =>
        x.valor !== undefined &&
        grade[i + 1]!.join(' ').toLowerCase().includes(filtro.toLowerCase()),
    )
  const maior = Math.max(...itens.map((x) => Math.abs(x.valor!)), 0.001)
  return (
    <figure className="kz-pc-grafico">
      <figcaption>{grade[0]?.[coluna] || letra(coluna)}</figcaption>
      {itens.length
        ? itens.map((x, i) => (
            <div key={x.nome + String(i)}>
              <b>{x.nome}</b>
              <span
                style={{ width: (Math.abs(x.valor!) * 100) / maior + '%' }}
                data-negativo={x.valor! < 0}
              />
              <output>{exibir(x.valor!)}</output>
            </div>
          ))
        : 'Digite números nessa coluna para desenhar as barras.'}
    </figure>
  )
}
export function Planilha({ arquivo: f, arquivos, abrir, n, mudar, avisar }: Ferramenta) {
  const d = f.dados
  const [b, trocar] = useState(false),
    [filtro, filtrar] = useState(''),
    [grafico, ver] = useState(false),
    [erro, informar] = useState('')
  const grade = (b ? d.cenario : d.grade) ?? inicial()
  const cab = grade[0]!,
    col = Math.min(d.coluna ?? 1, cab.length - 1)
  const resultados = useMemo(() => avaliar(grade), [grade])
  const inclui = (l: string[]) => l.join(' ').toLowerCase().includes(filtro.toLowerCase())
  const valores = resultados.flatMap((l, i) =>
    i && inclui(grade[i]!) && l[col]?.valor !== undefined ? [l[col].valor!] : [],
  )
  const soma = valores.reduce((a, v) => a + v, 0)
  function atualizar(g: string[][]) {
    mudar(b ? { cenario: g } : { grade: g })
  }
  function alterar(i: number, j: number, v: string) {
    atualizar(grade.map((l, k) => (k === i ? l.map((x, q) => (j === q ? v : x)) : l)))
  }
  function importar(s: string, nome: string) {
    const g = importarCSV(s)
    const novo = criar('Planilha', arquivos, { grade: g }, nome)
    abrir({ ...novo, pasta: f.pasta })
    avisar('Nova planilha criada. A original continua em Arquivos.')
  }
  return (
    <>
      <div className="kz-pc-linha">
        <Comando
          icone={Plus}
          disabled={grade.length > 200}
          onClick={() => atualizar([...grade, cab.map(() => '')])}
        >
          Linha
        </Comando>
        <Comando
          icone={Plus}
          disabled={cab.length >= 26}
          onClick={() => atualizar(grade.map((l) => [...l, '']))}
        >
          Coluna
        </Comando>
        <Comando
          icone={Trash2}
          disabled={grade.length < 3}
          onClick={() => atualizar(grade.slice(0, -1))}
        >
          Última linha
        </Comando>
        {n >= 5 && (
          <Comando
            icone={Copy}
            ligado={b}
            onClick={() => {
              if (!d.cenario) mudar({ cenario: grade, grade })
              trocar(!b)
            }}
          >
            {b ? 'Voltar ao cenário A' : d.cenario ? 'Ver cenário B' : 'Criar cenário B'}
          </Comando>
        )}
      </div>
      <p className="kz-apoio">
        Nomeie as colunas e digite os dados. Para somar, use =SOMA(B1:B3).{' '}
        {n >= 4 ? 'Para multiplicar, use =B1*C1. Para calcular a média, use =MÉDIA(B1:B3). ' : ''}
        {n >= 5
          ? 'Para testar uma condição, use =SE(B1>10;1;0). Cada cenário tem seus próprios valores.'
          : ''}
      </p>
      <div className="kz-pc-linha">
        <CampoDeLista
          rotulo="Coluna para análise"
          value={col}
          onChange={(e) => mudar({ coluna: +e.target.value })}
        >
          {cab.map((v, j) => (
            <option key={letra(j)} value={j}>
              {letra(j)} · {v}
            </option>
          ))}
        </CampoDeLista>
        {n >= 4 && (
          <Campo
            rotulo="Filtrar linhas"
            type="search"
            value={filtro}
            onChange={(e) => filtrar(e.target.value)}
          />
        )}
        <Comando icone={ChartColumn} ligado={grafico} onClick={() => ver(!grafico)}>
          Gráfico de barras
        </Comando>
      </div>
      <div className="kz-pc-tabela" role="region" aria-label="Células da planilha">
        <table>
          <tbody>
            {grade.map((l, i) =>
              i && !inclui(l) ? null : (
                <tr key={'linha' + String(i)}>
                  <th>{i || 'Nome'}</th>
                  {l.map((v, j) => {
                    const r = resultados[i]![j]!
                    return (
                      <td key={letra(j)}>
                        <Campo
                          className="kz-pc-celula"
                          rotulo={i ? endereco(i, j) : 'Coluna ' + letra(j)}
                          placeholder={i ? '' : letra(j)}
                          value={v}
                          maxLength={500}
                          onChange={(e) => alterar(i, j, e.target.value)}
                          erro={r.erro}
                        />
                        {v.startsWith('=') && !r.erro && <output>{r.texto}</output>}
                      </td>
                    )
                  })}
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
      <div className="kz-pc-linha">
        <Sigma aria-hidden />
        <output>
          Soma da coluna {letra(col)} = {exibir(soma)}
          {n >= 4 && valores.length > 0 ? ' · Média ' + exibir(soma / valores.length) : ''}
        </output>
        {d.cenario && (
          <output>
            Soma no outro cenário ={' '}
            {exibir(
              avaliar((b ? d.grade : d.cenario) ?? []).reduce(
                (s, l, i) =>
                  s + (i && inclui((b ? d.grade : d.cenario)![i]!) ? (l[col]?.valor ?? 0) : 0),
                0,
              ),
            )}
          </output>
        )}
      </div>
      {grafico && <Grafico grade={grade} filtro={filtro} coluna={col} />}
      {n === 6 && (
        <details>
          <summary>Fluxo de caixa e arquivos CSV</summary>
          <p>O modelo e a importação criam uma nova planilha na mesma pasta.</p>
          <div className="kz-pc-linha">
            <Comando
              icone={Sigma}
              onClick={() =>
                importar(
                  'Período;Entradas;Saídas;Resultado;Margem (%)\nMês 1;1000;800;=B1-C1;=D1/B1*100\nMês 2;1200;840;=B2-C2;=D2/B2*100',
                  'Fluxo de caixa',
                )
              }
            >
              Modelo de fluxo de caixa
            </Comando>
            <Campo
              rotulo="Importar CSV"
              type="file"
              accept=".csv,text/csv"
              onChange={async (e) => {
                const arq = e.currentTarget.files?.[0]
                e.currentTarget.value = ''
                if (!arq) return
                try {
                  if (arq.size > 500000) throw Error('O arquivo excede 500 KB.')
                  importar(
                    await arq.text(),
                    arq.name.replace(/\.csv$/i, '').slice(0, 70) || 'Tabela importada',
                  )
                } catch (e) {
                  informar((e as Error).message)
                }
              }}
            />
            <Comando
              icone={Download}
              onClick={() => baixar(f.nome + '.csv', csv(grade), 'text/csv;charset=utf-8')}
            >
              Exportar CSV
            </Comando>
          </div>
          <p role="status">{erro}</p>
        </details>
      )}
    </>
  )
}
