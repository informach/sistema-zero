import { z } from 'zod'

// Catálogo editorial. A síntese recebe somente a frase deste catálogo.
const nomes = [
  'Alice',
  'Ana',
  'Arthur',
  'Beatriz',
  'Bernardo',
  'Davi',
  'Gabriel',
  'Heitor',
  'Helena',
  'Isabela',
  'João',
  'Júlia',
  'Laura',
  'Lia',
  'Lucas',
  'Luísa',
  'Manuela',
  'Maria',
  'Miguel',
  'Pedro',
  'Rafael',
  'Samuel',
  'Sofia',
  'Valentina',
] as const

export const ZappyGreetingSchema = z.strictObject({
  saudacao: z.enum(['Oi', 'Olá', 'Bom dia', 'Boa tarde', 'Boa noite', 'Que bom te ver']),
  nome: z.enum(nomes),
})

export type ZappyGreeting = z.infer<typeof ZappyGreetingSchema>

export function primeiroNome(nome: string | null): string | null {
  return nome?.trim().split(/\s+/u)[0] || null
}

export function saudacaoDoCatalogo(
  saudacao: ZappyGreeting['saudacao'],
  nome: string | null,
): ZappyGreeting | undefined {
  const pessoa = primeiroNome(nome)?.normalize('NFC').toLocaleLowerCase('pt-BR')
  const original = nomes.find((item) => item.toLocaleLowerCase('pt-BR') === pessoa)
  return original ? { saudacao, nome: original } : undefined
}

export function textoDaSaudacao({ saudacao, nome }: ZappyGreeting): string {
  return `${saudacao}, ${nome}!`
}

export function saudacaoDoInicio(saudacao: ZappyGreeting['saudacao'], nome: string | null) {
  const primeiro = primeiroNome(nome)
  const catalogo = saudacaoDoCatalogo(saudacao, primeiro)
  return {
    titulo: nome ? `${saudacao}, ${nome}!` : `${saudacao}!`,
    texto: primeiro ? `${saudacao}, ${primeiro}!` : `${saudacao}!`,
    catalogo: primeiro ? (catalogo ?? null) : undefined,
  }
}
