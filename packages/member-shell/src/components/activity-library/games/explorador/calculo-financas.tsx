'use client'

import { Calculator, Check } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { CalculadoraDoRealizador } from '../../explorador-simulado/calculadora-realizador'

function lerValor(texto: string, inteiro: boolean) {
  const valor = texto.trim()
  if (!/^\d{1,6}([.,]\d{1,2})?$/.test(valor)) return null
  const partes = valor.split(/[.,]/)
  const fracao = Number((partes[1] ?? '').padEnd(2, '0'))
  if (inteiro && fracao !== 0) return null
  return Number(partes[0]) * 100 + fracao
}
export function CalculoFinancas({
  unidade,
  modelo,
  inicial,
  disabled,
  conferir,
}: Readonly<{
  unidade: string
  modelo: string
  inicial?: number | null
  disabled: boolean
  conferir: (valor: number) => void
}>) {
  const [texto, editar] = useState(inicial == null ? '' : String(inicial / 100).replace('.', ','))
  const [visor, mostrar] = useState('')
  const detalhes = useRef<HTMLDetailsElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  const id = useId()
  const inteiro = unidade === 'sessões'
  const valor = lerValor(texto, inteiro)
  const numero = Number(visor.replace(',', '.'))
  const copia =
    (!inteiro || Number.isInteger(numero)) && /^\d+([,.]\d+)?$/.test(visor)
      ? numero.toLocaleString('pt-BR', {
          useGrouping: false,
          maximumFractionDigits: 2,
        })
      : ''
  const incompleto = !inteiro && /^\d{1,6}[.,]$/.test(texto.trim())
  const erro = !!texto && valor === null && !incompleto
  const regra = inteiro
    ? 'Use um número inteiro.'
    : 'Até duas casas decimais, sem separar milhares.'
  return (
    <div className="ct-calculo">
      <p>{modelo}</p>
      <details ref={detalhes}>
        <summary>
          <Calculator aria-hidden size={20} />
          Calculadora
        </summary>
        <CalculadoraDoRealizador retrato visor={visor} onVisor={mostrar} />
        <button
          type="button"
          disabled={disabled || lerValor(copia, inteiro) === null}
          onClick={() => {
            editar(copia)
            if (detalhes.current) detalhes.current.open = false
            campo.current?.focus()
          }}
        >
          Usar {copia || 'resultado'}
        </button>
        {visor && !copia && Number.isFinite(numero) && inteiro && (
          <p role="status">O visor mostra uma fração. Escolha uma quantidade inteira de sessões.</p>
        )}
        {copia && numero !== Number(copia.replace(',', '.')) && (
          <p role="status">O valor será arredondado para duas casas decimais.</p>
        )}
      </details>
      <div className="ct-resultado">
        <label>
          {unidade === 'R$' && unidade}
          <input
            ref={campo}
            aria-label={`Resultado em ${unidade}`}
            aria-describedby={id}
            aria-invalid={erro}
            autoComplete="off"
            inputMode={inteiro ? 'numeric' : 'decimal'}
            value={texto}
            disabled={disabled}
            onChange={(e) => editar(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                if (valor !== null && !disabled && !e.repeat) conferir(valor)
              }
            }}
            placeholder={inteiro ? '0' : '0,00'}
          />
          {unidade !== 'R$' && (unidade === 'mil R$' ? 'mil reais' : unidade)}
        </label>
        <button
          className="ct-confirmar"
          type="button"
          disabled={disabled || valor === null}
          onClick={() => {
            if (valor !== null) conferir(valor)
          }}
        >
          Conferir valor <Check aria-hidden size={20} />
        </button>
      </div>
      <span id={id} role="status" data-erro={erro}>
        {incompleto ? 'Complete os decimais. ' : erro ? 'Revise o formato. ' : ''}
        {regra}
      </span>
    </div>
  )
}
