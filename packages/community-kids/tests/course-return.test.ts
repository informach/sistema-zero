import { describe, expect, it } from 'bun:test'
import { FROM_CHALLENGES, fromTrack, resolveCourseBack } from '../src/lib/course-return'

/** A setinha da página do curso (trilhas por faixa, U1): a home, a trilha de onde veio ou Trilhas. */
describe('volta da página do curso', () => {
  it('da home volta para a home', () => {
    expect(resolveCourseBack('inicio')).toEqual({ href: '/', label: 'Voltar para o Início' })
  })

  it('de uma trilha volta para a mesma trilha', () => {
    const id = '2f0edb77-053e-4ec2-9f9e-eb9d74a286a3'
    expect(resolveCourseBack(fromTrack(id))).toEqual({
      href: `/trilhas/${id}`,
      label: 'Voltar para a trilha',
    })
  })

  it('da trilha desafio volta para os desafios (o item mora na trilha da faixa seguinte)', () => {
    expect(resolveCourseBack(FROM_CHALLENGES)).toEqual({
      href: '/trilhas/desafio',
      label: 'Voltar para os desafios',
    })
  })

  it('origem desconhecida, torta ou ausente volta para Aprender', () => {
    for (const from of [undefined, '', 'trilha-', 'trilha-../../admin', 'https://x.com', 'mapa'])
      expect(resolveCourseBack(from)).toEqual({ href: '/trilhas', label: 'Voltar para Aprender' })
  })
})
