import { describe, expect, it } from 'bun:test'
import { displayModelName } from './displayName'

describe('displayModelName', () => {
  it('troca o hífen por espaço e devolve o acento das palavras da plataforma', () => {
    expect(displayModelName('minha-criacao-2')).toBe('minha criação 2')
    expect(displayModelName('meu-modelo-3')).toBe('meu modelo 3')
    expect(displayModelName('arvore')).toBe('árvore')
    expect(displayModelName('carro-2')).toBe('carro 2')
  })

  it('não mexe na palavra da criança', () => {
    expect(displayModelName('dragao-azul')).toBe('dragao azul')
    expect(displayModelName('nave')).toBe('nave')
  })
})
