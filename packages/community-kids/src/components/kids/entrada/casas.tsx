'use client'

import { Botao, Desenho } from '@sistemazero/member-shell/components/kids'
import { Undo2, Users } from 'lucide-react'
import type { ReactNode, Ref } from 'react'
import { ChamarAdulto } from '../moldura/chamar-adulto'

/** As letras do código, sem o hífen e os espaços. */
export const letrasDoCodigo = (codigo: string) => codigo.replace(/[ -]/g, '')
export const TAMANHO_DO_CODIGO = 10

const grupos = [
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8, 9],
] as const

/**
 * O código em casas, uma por letra (5 e 5, como a família recebe). O campo é um só, de verdade, por
 * cima das casas: colar, apagar, o teclado do aparelho e o leitor de tela funcionam como sempre.
 */
export function CasasDoCodigo({
  valor,
  onChange,
  erro = false,
  desligado = false,
  descritoPor,
  campoRef,
}: {
  valor: string
  onChange: (valor: string) => void
  erro?: boolean
  desligado?: boolean
  descritoPor: string
  campoRef?: Ref<HTMLInputElement>
}) {
  const letras = letrasDoCodigo(valor)
  return (
    <div className="kz-entrada__campo">
      <input
        ref={campoRef}
        id="study-code"
        aria-label="Código de acesso"
        aria-invalid={erro || undefined}
        aria-describedby={descritoPor}
        value={valor}
        onChange={(event) => onChange(event.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, ''))}
        // O cursor fica no fim: a casa acesa é sempre a próxima.
        onSelect={(event) => {
          const campo = event.currentTarget
          const fim = campo.value.length
          if (campo.selectionStart === campo.selectionEnd && campo.selectionEnd !== fim)
            campo.setSelectionRange(fim, fim)
        }}
        disabled={desligado}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={21}
      />
      <div
        aria-hidden
        className="kz-entrada__casas kz-entrada__casas--codigo"
        data-erro={erro || undefined}
      >
        {grupos.map((grupo) => (
          <span key={grupo[0]}>
            {grupo.map((casa) => (
              <span
                key={casa}
                className="kz-titulo kz-entrada__casa"
                data-cheia={Boolean(letras[casa]) || undefined}
                data-agora={casa === letras.length || undefined}
              >
                {letras[casa] ?? ''}
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * As casas do número secreto: quatro, ou seis quando a criança passa do quarto. Com `children`, o
 * campo de verdade fica por cima.
 */
export function CasasDoNumero({
  quantos,
  erro = false,
  children,
}: {
  quantos: number
  erro?: boolean
  children?: ReactNode
}) {
  return (
    <div className="kz-entrada__campo">
      {children}
      <div
        aria-hidden
        className="kz-entrada__casas kz-entrada__casas--numero"
        data-erro={erro || undefined}
      >
        {Array.from({ length: quantos > 4 ? 6 : 4 }, (_, casa) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição É a casa
            key={casa}
            className="kz-entrada__casa"
            data-cheia={casa < quantos || undefined}
          />
        ))}
      </div>
    </div>
  )
}

/** O teclado grande do número secreto: os números, chamar um adulto e apagar. */
export function TecladoDoNumero({
  onNumero,
  onApagar,
  desligado = false,
}: {
  onNumero: (numero: string) => void
  onApagar: () => void
  desligado?: boolean
}) {
  // Apertar uma tecla da tela não tira o foco do campo: o teclado do computador segue valendo.
  const segurarFoco = (event: { preventDefault: () => void }) => event.preventDefault()
  const numero = (valor: string) => (
    <Botao
      key={valor}
      papel="outro"
      className="kz-botao--numero"
      disabled={desligado}
      onMouseDown={segurarFoco}
      onClick={() => onNumero(valor)}
    >
      {valor}
    </Botao>
  )
  return (
    <div role="group" aria-label="Números" className="kz-entrada__teclas">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(numero)}
      <ChamarAdulto
        gatilho={(abrir) => (
          <Botao papel="outro" aria-label="Chamar um adulto" onClick={abrir}>
            <Desenho icone={Users} />
          </Botao>
        )}
      />
      {numero('0')}
      <Botao
        papel="outro"
        aria-label="Apagar"
        disabled={desligado}
        onMouseDown={segurarFoco}
        onClick={onApagar}
      >
        <Desenho icone={Undo2} />
      </Botao>
    </div>
  )
}
