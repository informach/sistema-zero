import { describe, expect, it } from 'bun:test'
import { displayDrawingName } from './displayName'

describe('displayDrawingName', () => {
  it('troca o hífen por espaço e devolve o acento das palavras da plataforma', () => {
    expect(displayDrawingName('meu-cenario-2')).toBe('meu cenário 2')
    expect(displayDrawingName('ceu-com-sol')).toBe('céu com sol')
    expect(displayDrawingName('meu-personagem')).toBe('meu personagem')
    expect(displayDrawingName('gato-2')).toBe('gato 2')
  })

  it('não mexe na palavra da criança', () => {
    expect(displayDrawingName('dragao-azul')).toBe('dragao azul')
    expect(displayDrawingName('nave')).toBe('nave')
  })
})
