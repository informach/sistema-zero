'use client'

import { CONHECA_ROTEIROS, CONHECA_TEMAS, type ConhecaTema } from '@sistemazero/core/learning'
import { useId } from 'react'

/**
 * A escolha do tema do Conheça a aula (11/12/2026), em cartões como a escolha da cena. Não há
 * escolha de faixa: a mesma experiência serve a todas, e o jeito vem da faixa de quem joga
 * (o Zappy mostra na Faísca, a criança tenta no Explorador, dicas curtas para os demais).
 */
export function ConhecaTemaPicker({
  value,
  onChange,
}: {
  value: ConhecaTema
  onChange: (tema: ConhecaTema) => void
}) {
  const name = useId()
  return (
    <fieldset className="space-y-3">
      <legend className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
        O que a criança vai conhecer
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {CONHECA_TEMAS.map((tema) => {
          const roteiro = CONHECA_ROTEIROS[tema]
          const escolhido = tema === value
          return (
            <label
              key={tema}
              className={`flex cursor-pointer flex-col gap-2 rounded-xl border-2 p-4 ${
                escolhido ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'
              }`}
            >
              <span className="flex items-start gap-3">
                <input
                  type="radio"
                  name={name}
                  value={tema}
                  checked={escolhido}
                  onChange={() => onChange(tema)}
                  className="mt-1 accent-primary"
                />
                <span className="font-semibold">{roteiro.titulo}</span>
              </span>
              <span className="text-sm text-muted-foreground">{roteiro.descricao}</span>
              <span className="text-sm text-muted-foreground">
                <strong className="font-medium text-foreground">Passos:</strong>{' '}
                {roteiro.resumo.join(' → ')}
              </span>
            </label>
          )
        })}
      </div>
      <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
        Coloque o bloco na parte que tem o que ele ensina: a experiência aponta para os botões de
        verdade daquela parte. Ela <strong>nunca trava a aula</strong>, e quem já fez o mesmo tema
        em outra aula vê o cartão como feito. O jeito muda sozinho pela faixa da criança.
      </p>
    </fieldset>
  )
}
