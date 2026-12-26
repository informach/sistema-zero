import { emTexto } from '@sistemazero/ui/kids/moldura'

/** O eixo deixa os próximos meses em branco até que o criador avance a simulação. */
export function graficoDeJuros(
  saldos: readonly number[],
  mes: number,
  moeda: (n: number) => string,
  alvo?: number,
) {
  const exibidos = saldos.slice(0, mes + 1)
  const teto = Math.max(1, alvo ?? 0, ...exibidos) * 1.22
  const altura = (valor: number) => `${(100 * valor) / teto}%`
  const titulo = alvo === undefined ? 'O saldo cresce' : 'Saldo mês a mês'
  return emTexto(
    <div className="graficoJuros">
      <h2>{titulo}</h2>
      {alvo !== undefined && <div className="legendaJuros">Meta de {moeda(alvo)}</div>}
      <div className="plotJuros">
        {alvo !== undefined && (
          <div className="metaJuros" aria-hidden style={{ bottom: altura(alvo) }} />
        )}
        {saldos.map((saldo, i) => {
          const nome = i === 0 ? 'Início' : `Mês ${i}`
          return (
            <div
              className="mesJuros"
              key={nome}
              role="img"
              aria-label={i <= mes ? `${nome}, ${moeda(saldo)}` : nome}
            >
              {i <= mes && (
                <div className="colunaJuros" style={{ height: altura(saldo) }}>
                  <strong>
                    {moeda(saldo).replace(/^R\$\s*/, '')}
                    {alvo === undefined ? ' reais' : ''}
                  </strong>
                </div>
              )}
              <span>{nome}</span>
              <b className="mesCurto" aria-hidden>
                {i}
              </b>
            </div>
          )
        })}
      </div>
    </div>,
  )
}

/** Os valores vêm da leitura da mesma rodada que avalia o teste. */
export function leituraDeJuros(mes: number, base: string, juros: string, final: string) {
  return emTexto(
    <div className="leituraJuros">
      <div>
        {mes ? `Base do mês ${mes}` : 'Base inicial'} <strong>{base}</strong>
      </div>
      <div>
        {mes ? `Juro do mês ${mes}` : 'Juro inicial'} <strong>{juros}</strong>
      </div>
      <div>
        Saldo final <strong>{final}</strong>
      </div>
    </div>,
  )
}
