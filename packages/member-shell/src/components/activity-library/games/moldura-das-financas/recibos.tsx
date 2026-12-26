import { Desenho, Ladrilho } from '@sistemazero/ui/kids'
import { emTexto } from '@sistemazero/ui/kids/moldura'
import { Check, ReceiptText, Wallet } from 'lucide-react'

type Recibo = readonly [valor: number, nome: string, ...unknown[]]
const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 0,
})

/** A posição do recibo na lista é a mesma da jogada, inclusive quando os valores se repetem. */
export function caixaDosRecibos(
  recibos: readonly Recibo[],
  escolhas: readonly number[],
  nome: string,
) {
  let entrou = 0
  let saiu = 0
  const linhas = recibos.map(([valor, rotulo], i) => {
    const marcado = Boolean(escolhas[i])
    if (marcado) {
      if (valor < 0) saiu -= valor
      else entrou += valor
    }
    return (
      <button
        type="button"
        key={rotulo}
        data-do={`flip:${i}`}
        aria-pressed={marcado}
        className={marcado ? 'active' : undefined}
      >
        <Ladrilho icone={ReceiptText} cor={valor < 0 ? 'laranja' : 'verde'} />
        <span>{rotulo}</span>
        <strong>
          {valor < 0 ? '−' : '+'}
          {Math.abs(valor).toLocaleString('pt-BR')}
        </strong>
        <span className="marca" aria-hidden>
          {marcado && <Desenho icone={Check} />}
        </span>
      </button>
    )
  })
  return {
    mesa: emTexto(
      <div className="listaRecibos">
        <b>Recibos</b>
        {linhas}
      </div>,
    ),
    lado: emTexto(
      <div className="extrato" role="status">
        <h2>{nome}</h2>
        <div>
          Entrou <strong>{moeda.format(entrou)}</strong>
        </div>
        <div>
          Saiu <strong>{moeda.format(saiu)}</strong>
        </div>
        <div className="saldo">
          <Ladrilho icone={Wallet} cor="azul" />
          No caixa<strong>{moeda.format(entrou - saiu)}</strong>
        </div>
      </div>,
    ),
  }
}

const lancamentos = {
  arquiteto: ['Entrou', 'Saiu', 'Conta extra'],
  visionario: ['Ingressos', 'Projetor', 'Conta extra'],
  realizador: ['Salário', 'Aluguel', 'Luz'],
} as const

/** A escala em reais e o saldo são os mesmos de “Ver cálculo”. */
export function movimentoDoMes(
  faixa: keyof typeof lancamentos,
  parcelas: readonly number[],
  reais: (valor: number) => string,
) {
  return quadroDeValores(
    'Movimento do mês',
    ['Saldo no começo', ...lancamentos[faixa]],
    parcelas,
    'Saldo do mês',
    reais,
  )
}

export function quadroDeValores(
  titulo: string,
  nomes: readonly string[],
  parcelas: readonly number[],
  rotulo: string,
  reais: (valor: number) => string = moeda.format,
) {
  return emTexto(
    <div className="movimento">
      <h2>{titulo}</h2>
      {parcelas.map((valor, i) => (
        <div key={nomes[i]} className={valor < 0 ? 'despesa' : 'receita'}>
          <Ladrilho icone={ReceiptText} cor={valor < 0 ? 'laranja' : 'verde'} />
          <span>{nomes[i]}</span>
          <strong>
            {valor < 0 ? '−' : '+'}
            {reais(Math.abs(valor)).replace(/^R\$\s*/, '')}
          </strong>
        </div>
      ))}
      <div>
        {rotulo} <strong>{reais(parcelas.reduce((a, b) => a + b, 0))}</strong>
      </div>
    </div>,
  )
}
