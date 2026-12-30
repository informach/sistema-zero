import { describe, expect, test } from 'bun:test'
import { linhaDaPessoa, PARTES_DA_CONTA, partesDaConta, voceNoSistemaZero } from '../src/lib/conta'
import { FALHOU, lido } from '../src/lib/home-data'

/** A Conta da Mesa da família (lote 6, prancha `Conta`): as regras puras. */
describe('a Conta da Mesa da família', () => {
  test('o menu lateral na ordem da prancha, com as partes que dependem de algo', () => {
    expect(PARTES_DA_CONTA.map((parte) => parte.rotulo)).toEqual([
      'Meu Início',
      'Dados pessoais',
      'Na Comunidade',
      'Créditos e voz',
      'Senha',
      'Como prefiro usar',
      'Cor da plataforma',
      'Assistentes no Estúdio',
      'Indicações',
      'Compras e assinatura',
      'Código da escola',
      'Ajuda e chamados',
    ])
    const tudo = partesDaConta({
      creditos: true,
      indicacoes: true,
      contaPropria: true,
      assistentes: true,
    })
    expect(tudo).toHaveLength(12)
    const pouco = partesDaConta({ creditos: false, indicacoes: false, contaPropria: false })
    expect(pouco.map((parte) => parte.id)).toEqual([
      'dados',
      'identidade',
      'senha',
      'como-prefiro-usar',
      'cor',
      'compras',
      'ajuda',
    ])
    expect(tudo.find((parte) => parte.id === 'compras')?.href).toBe('/conta/compras')
    expect(tudo.find((parte) => parte.id === 'codigo')?.href).toBe('/bilhete')
    expect(tudo.find((parte) => parte.id === 'indicacoes')?.href).toBe('#indicacoes')
  })

  test('a linha embaixo do nome: apelido e e-mail, ou só o e-mail', () => {
    expect(linhaDaPessoa('Lua Criadora', 'pessoa@exemplo.invalid')).toBe(
      'Lua Criadora · pessoa@exemplo.invalid',
    )
    expect(linhaDaPessoa(null, 'pessoa@exemplo.invalid')).toBe('pessoa@exemplo.invalid')
  })

  test('"Você no Sistema Zero": a ordem marcada, as outras e o que não se sabe', () => {
    expect(voceNoSistemaZero(FALHOU)).toEqual({ kind: 'falhou' })
    expect(voceNoSistemaZero(lido({ welcomeAudience: null }))).toEqual({ kind: 'sem-resposta' })
    expect(voceNoSistemaZero(lido({ welcomeAudience: null, welcomePurposes: [] }))).toEqual({
      kind: 'sem-resposta',
    })
    const marcadas = voceNoSistemaZero(
      lido({ welcomeAudience: 'me_and_child_now', welcomePurposes: ['acompanhar', 'criar'] }),
    )
    expect(marcadas).toEqual({
      kind: 'respostas',
      emOrdem: true,
      escolhidas: [
        { purpose: 'acompanhar', rotulo: 'Acompanhar no Kids' },
        { purpose: 'criar', rotulo: 'Criar um projeto' },
      ],
      outras: [{ purpose: 'aprender', rotulo: 'Aprender para mim' }],
    })
    // Só a resposta antiga: as escolhas na ordem da pergunta, sem dizer que é a ordem dela.
    const antiga = voceNoSistemaZero(lido({ welcomeAudience: 'me_and_child_now' }))
    expect(antiga.kind === 'respostas' && antiga.emOrdem).toBe(false)
    expect(antiga.kind === 'respostas' && antiga.escolhidas.map((item) => item.purpose)).toEqual([
      'aprender',
      'acompanhar',
    ])
  })
})
