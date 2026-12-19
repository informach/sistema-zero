'use client'

import { FONTE_BALOO } from '../games/explorador/m1-pecas'
import { TECLAS_DA_CALCULADORA, teclarNaCalculadora } from './modelo-realizador'
import { C } from './pecas-construtor'

/**
 * A calculadora do Realizador (canvas do simulado do Realizador, `gen-real/sim.py`): o visor
 * (`aria-live`) e o teclado de 4 colunas (7 8 9 ÷ / 4 5 6 × / 1 2 3 − / 0 , % + / C ⌫ ( ) e o "="
 * na linha inteira), com vírgula, parênteses e %. O visor mora em quem usa (fica ao fechar e abrir
 * a folha); `onCalculou` avisa o "=" que deu conta (a prova anota a calculadora na questão).
 */
export function CalculadoraDoRealizador({
  visor,
  onVisor,
  onCalculou,
  retrato,
  grande = false,
}: Readonly<{
  visor: string
  onVisor: (visor: string) => void
  onCalculou?: () => void
  retrato: boolean
  /** A da sondagem: teclas e visor maiores. */
  grande?: boolean
}>) {
  return (
    <div
      role="group"
      aria-label="Calculadora"
      data-calculadora=""
      className="flex flex-col"
      style={{
        gap: 5,
        borderRadius: 14,
        padding: 8,
        background: '#f4f7fb',
        boxShadow: `inset 0 0 0 2px ${C.linha}`,
      }}
    >
      <output
        aria-live="polite"
        data-visor-da-calculadora=""
        style={{
          display: 'block',
          minHeight: grande ? 44 : 36,
          borderRadius: 10,
          background: '#fff',
          boxShadow: `inset 0 0 0 2px ${C.linha}`,
          padding: '4px 10px',
          textAlign: 'right',
          fontFamily: FONTE_BALOO,
          fontWeight: 800,
          fontSize: grande ? 24 : 22,
          lineHeight: '28px',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        }}
      >
        {visor || '0'}
      </output>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 5 }}>
        {TECLAS_DA_CALCULADORA.map(({ tecla, aria }) => {
          const igual = tecla === '='
          return (
            <button
              key={tecla}
              type="button"
              aria-label={aria}
              onClick={() => {
                const { visor: novo, calculou } = teclarNaCalculadora(visor, tecla)
                onVisor(novo)
                if (calculou) onCalculou?.()
              }}
              className="cursor-pointer active:translate-y-[3px]"
              style={{
                minHeight: grande ? 44 : retrato ? 44 : 38,
                border: 0,
                borderRadius: 9,
                padding: 0,
                fontWeight: 900,
                fontSize: grande ? 17 : 16,
                background: igual ? C.acao : '#fff',
                color: igual ? '#fff' : C.tinta,
                boxShadow: `0 0 0 2px ${C.linha}, 0 3px 0 2px ${C.degrau}`,
                gridColumn: igual ? '1 / -1' : 'auto',
              }}
            >
              {tecla}
            </button>
          )
        })}
      </div>
    </div>
  )
}
