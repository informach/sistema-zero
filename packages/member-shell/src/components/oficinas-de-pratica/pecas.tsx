import { Botao } from '@sistemazero/ui/kids'
import { CircleCheck, Lightbulb } from 'lucide-react'
import { type ReactNode, useState } from 'react'

export function Retorno({ certo, children }: { certo: boolean; children: ReactNode }) {
  const Icon = certo ? CircleCheck : Lightbulb
  return (
    <p role="status" className="oc-feedback" data-ok={certo}>
      <Icon aria-hidden />
      {children}
    </p>
  )
}

export function Opcoes({
  rotulo,
  itens,
  valor,
  mudar,
}: {
  rotulo: string
  itens: readonly string[]
  valor: number
  mudar: (n: number) => void
}) {
  return (
    <fieldset>
      <legend>{rotulo}</legend>
      <div className="oc-opcoes">
        {itens.map((s, i) => (
          <Botao
            papel={valor === i ? 'projeto' : 'outro'}
            key={s}
            aria-pressed={valor === i}
            onClick={() => mudar(i)}
          >
            {s}
          </Botao>
        ))}
      </div>
    </fieldset>
  )
}

// O responsável por um novo caso usa uma chave com os dados dele para limpar a tentativa anterior.
export function Desafio({
  pergunta,
  opcoes,
  correta,
  pista,
  explicacao,
}: {
  pergunta: string
  opcoes: string[]
  correta: number
  pista: string
  explicacao: string
}) {
  const [tentou, tentar] = useState(-1)
  return (
    <>
      <Opcoes rotulo={pergunta} itens={opcoes} valor={tentou} mudar={tentar} />
      {tentou >= 0 && (
        <Retorno certo={tentou === correta}>{tentou === correta ? explicacao : pista}</Retorno>
      )}
    </>
  )
}
export function Passo({
  nome,
  n,
  min = 1,
  max,
  salto = 1,
  mudar,
  mostrar = String,
}: {
  nome: string
  n: number
  min?: number
  max: number
  salto?: number
  mudar: (n: number) => void
  mostrar?: (n: number) => string
}) {
  return (
    <div className="oc-passo">
      <strong>{nome}</strong>
      <button
        type="button"
        aria-label={`Diminuir ${nome}`}
        disabled={n <= min}
        onClick={() => mudar(n - salto)}
      >
        −
      </button>
      <output aria-label={nome}>{mostrar(n)}</output>
      <button
        type="button"
        aria-label={`Aumentar ${nome}`}
        disabled={n >= max}
        onClick={() => mudar(n + salto)}
      >
        +
      </button>
    </div>
  )
}

// A identidade é a posição fixa na grade, mesmo quando o valor muda.
export function posicao(tipo: string, i: number) {
  return `${tipo}-${i + 1}`
}
