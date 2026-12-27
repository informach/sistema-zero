import { Ladrilho } from '@sistemazero/ui/kids'
import { emTexto } from '@sistemazero/ui/kids/moldura'
import { ArrowRight, Coins, Wallet } from 'lucide-react'

/** O desenho de entrada e saída pertence ao saldo do dia, não aos outros verbetes. */
function SaldoDoDia() {
  return (
    <div className="fluxo-do-saldo" aria-hidden="true">
      <span>
        <Ladrilho icone={Coins} cor="verde" />
        Entrou
      </span>
      <ArrowRight />
      <span>
        <Ladrilho icone={Wallet} cor="azul" />
        Saldo
      </span>
      <ArrowRight />
      <span>
        <Ladrilho icone={Coins} cor="laranja" />
        Saiu
      </span>
    </div>
  )
}

export function verbeteDoCaderno([nome, definicao, exemplo]: readonly string[]) {
  return emTexto(
    <div className="verbete-do-caderno">
      {nome === 'Saldo do dia' ? <SaldoDoDia /> : null}
      <h3 className="kz-secao" id="word" tabIndex={-1}>
        {nome}
      </h3>
      <p>{definicao}</p>
      {exemplo ? (
        <div className="exemplo-do-caderno">
          <b>Exemplo</b>
          <p>{exemplo}</p>
        </div>
      ) : null}
    </div>,
  )
}
