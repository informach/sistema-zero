import { Comando } from '@sistemazero/ui/kids/computador'
import { Calculator, Copy, History, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Campo, CampoDeLista } from '../../kids'
import { calcular, exibir } from './contas'

export function Calculadora({ n, ativo }: { n: number; ativo: boolean }) {
  const [entrada, editar] = useState(''),
    [resultado, mostrar] = useState(''),
    [memoria, guardar] = useState('')
  const [historico, adicionar] = useState<string[]>([])
  const [valor, atribuir] = useState('100'),
    [taxa, definir] = useState('10'),
    [periodos, prazo] = useState('2'),
    [parcela, pagar] = useState('60')
  const [modo, escolher] = useState('Porcentagem')
  const [copiado, copiar] = useState(false)
  function mudar(v: string) {
    editar(v.slice(0, 100))
    mostrar('')
    copiar(false)
  }
  function tecla(t: string) {
    if (t === '=') {
      try {
        const r = exibir(calcular(entrada))
        adicionar([entrada + ' = ' + r, ...historico].slice(0, 20))
        mostrar(r)
        copiar(false)
      } catch (e) {
        mostrar((e as Error).message)
      }
    } else if (t === 'C') mudar('')
    else if (t === '⌫') mudar(entrada.slice(0, -1))
    else
      mudar(
        (resultado && /^-?\d/.test(resultado) ? (/[+÷×^%/-]/.test(t) ? resultado : '') : entrada) +
          t,
      )
  }
  const v = Number(valor.replace(',', '.')),
    r = Number(taxa.replace(',', '.')) / 100,
    t = Number(periodos),
    p = Number(parcela.replace(',', '.'))
  const calculo =
    modo === 'Porcentagem'
      ? v * r
      : modo === 'Metros para cm'
        ? v * 100
        : modo === 'm² para cm²'
          ? v * 10000
          : modo === 'Descontos sucessivos'
            ? v * (1 - r) ** t
            : modo === 'Juros simples'
              ? v * (1 + t * r)
              : modo === 'Juros compostos'
                ? v * (1 + r) ** t
                : t * p
  const opcoes = [
    'Porcentagem',
    ...(n >= 4 ? ['Metros para cm', 'm² para cm²'] : []),
    ...(n >= 5 ? ['Descontos sucessivos', 'Juros simples', 'Juros compostos'] : []),
    ...(n >= 6 ? ['Parcelamento'] : []),
  ]
  const unidade = modo.includes(' para ')
  const valido =
    valor.trim() !== '' &&
    Number.isFinite(v) &&
    Number.isFinite(calculo) &&
    (modo === 'Parcelamento'
      ? parcela.trim() !== '' && p >= 0 && v >= 0
      : unidade || taxa.trim() !== '') &&
    (modo !== 'Descontos sucessivos' || (r >= 0 && r <= 1)) &&
    (unidade || modo === 'Porcentagem' || (Number.isInteger(t) && t > 0 && t <= 1000))
  const resumo =
    modo === 'Parcelamento'
      ? `${t} × ${parcela} = ${exibir(calculo)}. A diferença em relação a ${valor} à vista é ${exibir(calculo - v)}.`
      : unidade
        ? `${valor} ${modo.split(' ')[0]} = ${exibir(calculo)} ${modo.split(' ')[2]}`
        : `${modo} · ${taxa}% de ${valor}${modo === 'Porcentagem' ? '' : ' em ' + t + ' períodos'} = ${exibir(calculo)}`
  return (
    <div className="kz-pc-grade">
      <div className="kz-pc-painel">
        <Campo
          rotulo="Conta"
          value={entrada}
          onChange={(e) => mudar(e.target.value)}
          onKeyDown={(e) => {
            if (ativo && e.key === 'Enter') tecla('=')
          }}
        />
        <output className="kz-pc-total" aria-live="polite">
          {resultado || entrada || '0'}
        </output>
        <div className="kz-pc-teclas">
          {[
            '7',
            '8',
            '9',
            '÷',
            '4',
            '5',
            '6',
            '×',
            '1',
            '2',
            '3',
            '-',
            '0',
            ',',
            '=',
            '+',
            'C',
            '⌫',
            ...(n >= 3 ? ['%'] : []),
            ...(n >= 4 ? ['(', ')', '^'] : []),
          ].map((t) => (
            <Comando key={t} icone={Calculator} destaque={t === '='} onClick={() => tecla(t)}>
              {t}
            </Comando>
          ))}
        </div>
        <div className="kz-pc-linha">
          {n >= 3 && (
            <>
              <Comando
                icone={History}
                disabled={!/^-?\d/.test(resultado)}
                onClick={() => guardar(resultado)}
              >
                M+
              </Comando>
              <Comando icone={History} disabled={!memoria} onClick={() => mudar(entrada + memoria)}>
                MR
              </Comando>
            </>
          )}
          {n >= 6 && (
            <Comando
              icone={Copy}
              disabled={!resultado}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(entrada + ' = ' + resultado)
                  copiar(true)
                } catch {
                  copiar(false)
                }
              }}
            >
              {copiado ? 'Copiado' : 'Copiar conta'}
            </Comando>
          )}
        </div>
      </div>
      <div className="kz-pc-painel">
        {n >= 3 && (
          <>
            <CampoDeLista rotulo="Comparar" value={modo} onChange={(e) => escolher(e.target.value)}>
              {opcoes.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </CampoDeLista>
            <Campo
              rotulo={modo === 'Parcelamento' ? 'Preço à vista' : 'Valor de base'}
              value={valor}
              inputMode="decimal"
              onChange={(e) => atribuir(e.target.value)}
            />
            {!unidade && (
              <>
                {modo === 'Parcelamento' ? (
                  <Campo
                    rotulo="Valor da parcela"
                    value={parcela}
                    onChange={(e) => pagar(e.target.value)}
                  />
                ) : (
                  <Campo rotulo="Taxa (%)" value={taxa} onChange={(e) => definir(e.target.value)} />
                )}
                {modo !== 'Porcentagem' && (
                  <Campo
                    rotulo={modo === 'Parcelamento' ? 'Parcelas' : 'Períodos'}
                    type="number"
                    min={1}
                    max={1000}
                    value={periodos}
                    onChange={(e) => prazo(e.target.value)}
                  />
                )}
              </>
            )}
            <output>{valido ? resumo : 'Confira os valores informados.'}</output>
            {n === 6 && <small>Exibição arredondada para até seis casas decimais.</small>}
            <Comando
              icone={History}
              disabled={!valido}
              onClick={() => adicionar([resumo, ...historico].slice(0, 20))}
            >
              Registrar no histórico
            </Comando>
          </>
        )}
        <b>Histórico</b>
        {!historico.length ? (
          'Ao calcular, toque na conta para usar o resultado de novo.'
        ) : (
          <>
            <Comando icone={Trash2} onClick={() => adicionar([])}>
              Limpar histórico
            </Comando>
            {historico.map((h, i) => (
              <Comando
                key={h + String(i)}
                icone={History}
                onClick={() => mudar(h.split(' = ')[1]?.match(/^-?[\d,]+/)?.[0] ?? '')}
              >
                {h}
              </Comando>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
