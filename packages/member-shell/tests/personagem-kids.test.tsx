import { describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { AVATAR_CATALOG as C } from '@sistemazero/core/avatar'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { renderToStaticMarkup } from 'react-dom/server'
import { TelaDoPersonagem } from '../src/components/cosmetics/avatar3d/configurator'
import type { AvatarEditor } from '../src/components/cosmetics/avatar3d/use-avatar-editor'
import { avatarTab } from '../src/lib/avatar-pack'
import { BASE, CHAPEU_PAGO, editorDeMentira } from './fixtures/avatar-editor'

/** "Meu personagem" no Kids: uma tela só, com o que muda de uma faixa para a outra. */
const tela = (faixa: AgeBand, por: Partial<AvatarEditor> = {}) =>
  renderToStaticMarkup(
    <PecasDoKids>
      <TelaDoPersonagem
        faixa={faixa}
        returnTo="/perfil"
        editor={editorDeMentira(por)}
        rostos={{ menina: '/menina.webp', menino: '/menino.webp' }}
      />
    </PecasDoKids>,
  )
const parado: Partial<AvatarEditor> = {
  slots: BASE,
  status: 'saved',
  pending: null,
  notice: null,
  tab: avatarTab('roupa_cima'),
}
const nas = (faixas: readonly AgeBand[], conferir: (faixa: AgeBand) => boolean) =>
  expect(AGE_BANDS.filter(conferir)).toEqual([...faixas])
const DO_CONSTRUTOR = AGE_BANDS.slice(2)

describe('Meu personagem no Kids', () => {
  test('nas sete faixas: o nome, o Voltar, as moedas, o Desfazer e os dois botões do pé', () => {
    for (const faixa of AGE_BANDS) {
      const html = tela(faixa, parado)
      for (const texto of [
        'Meu personagem',
        'Voltar para Meu espaço',
        '120 moedas',
        'Desfazer',
        'Pronto!',
        'Me surpreenda',
        'Tirar foto',
        'Escolha uma blusa',
      ])
        expect([faixa, texto, html.includes(texto)]).toEqual([faixa, texto, true])
      // Sem peça paga à prova, nada na tela é amarelo.
      expect([faixa, html.includes('kz-botao--seguir')]).toEqual([faixa, false])
    }
  })

  test('o que aparece cresce com a faixa', () => {
    nas(['faisca'], (f) => tela(f, parado).includes('Mais partes'))
    nas(['explorador'], (f) => tela(f, parado).includes('Quais roupas'))
    nas(DO_CONSTRUTOR, (f) => tela(f, parado).includes('Peças de'))
    nas(DO_CONSTRUTOR, (f) => tela(f, parado).includes('kz-peca__nome'))
    nas(AGE_BANDS.slice(1), (f) => tela(f, parado).includes('Qual parte'))
  })

  test('experimentando: o preço no único botão amarelo, e o aviso do que saiu', () => {
    const preco = C.parts[CHAPEU_PAGO]?.price
    for (const faixa of AGE_BANDS) {
      const html = tela(faixa)
      expect(html).toContain('Só experimentando')
      expect(html).toContain(`Quero por ${preco}`)
      expect(html.split('kz-botao--seguir')).toHaveLength(2)
      expect(html).toContain('Para usar ')
      expect(html).not.toContain('Me surpreenda')
    }
  })

  test('a primeira visita pergunta quais peças ver, com os rostos até o Inventor', () => {
    const primeira = { ...parado, filter: null }
    nas(AGE_BANDS.slice(0, 2), (f) => tela(f, primeira).includes('Quais roupas você quer ver?'))
    nas(DO_CONSTRUTOR, (f) => tela(f, primeira).includes('Quais peças você quer ver?'))
    nas(AGE_BANDS.slice(0, 4), (f) => tela(f, primeira).includes('/menina.webp'))
  })

  test('a foto: as poses do pack; o fundo, só no Explorador', () => {
    const foto = { ...parado, mode: 'photo' as const }
    for (const faixa of AGE_BANDS) {
      const html = tela(faixa, foto)
      for (const texto of ['Faça uma pose!', 'Olhando', 'Defesa', 'O corpo todo', 'Tirar a foto'])
        expect([faixa, texto, html.includes(texto)]).toEqual([faixa, texto, true])
      expect(html).not.toContain('Pulando')
    }
    nas(['explorador'], (f) => tela(f, foto).includes('O fundo'))
  })

  test('antes de abrir e quando não abre, o Voltar continua ali', () => {
    for (const loadState of ['loading', 'error'] as const) {
      const html = tela('construtor', { loadState })
      expect(html).toContain('Voltar para Meu espaço')
      expect(html).not.toContain('Pronto!')
    }
    expect(tela('construtor', { loadState: 'error' })).toContain('Tentar de novo')
  })
})
