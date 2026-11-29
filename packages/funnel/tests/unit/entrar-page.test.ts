import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ENTRAR_TEXTOS, entrarLinks } from '../../src/content/entrar'
import { isRateLimitedGetPath } from '../../src/lib/rate-limit-paths'

// Lote 19 (Famílias e Escolas): a D6 no site, `/entrar` (contrato
// `docs/familias-e-escolas/contratos/lote-19-area.md`, seções 2.1, 12.1 e 15.8).

const SRC = join(import.meta.dir, '..', '..', 'src')
const ler = (caminho: string) => readFileSync(join(SRC, caminho), 'utf8')

/** Todas as frases da página, para as guardas de cópia. */
function frases(valor: unknown): string[] {
  if (typeof valor === 'string') return [valor]
  if (valor && typeof valor === 'object') return Object.values(valor).flatMap(frases)
  return []
}

describe('lote 19: os textos da D6 (12.1)', () => {
  test('o alto, o título e o texto', () => {
    expect(ENTRAR_TEXTOS.ajudaLink).toBe('Preciso de ajuda para entrar')
    expect(ENTRAR_TEXTOS.titulo).toBe('Onde você quer entrar?')
    expect(ENTRAR_TEXTOS.texto).toBe(
      'Quem trabalha numa instituição parceira e também tem filhos no Sistema Zero usa a mesma conta nas duas áreas. Uma não mostra o que é da outra.',
    )
    expect(ENTRAR_TEXTOS.tituloDaPagina).toBe('Entrar | Sistema Zero')
  })

  test('os dois cartões', () => {
    expect(ENTRAR_TEXTOS.familia).toEqual({
      selo: 'Sua família',
      titulo: 'Área dos pais',
      texto: 'O que os seus filhos praticam, o tempo de uso, os cursos para pais e a sua conta.',
      botao: 'Entrar na área dos pais',
    })
    expect(ENTRAR_TEXTOS.trabalho).toEqual({
      selo: 'Seu trabalho',
      titulo: 'Área da instituição',
      texto:
        'Para a coordenação e os profissionais das instituições parceiras: as crianças acompanhadas, os planos combinados e a equipe.',
      botao: 'Entrar na área da instituição',
    })
  })

  test('o rodapé da página, a ajuda e o link do rodapé do site', () => {
    expect(ENTRAR_TEXTOS.rodape).toBe(
      'É a mesma conta, com o mesmo e-mail e a mesma senha. Cada área pede a senha quando você entra nela. Quem trabalha em duas instituições escolhe a instituição depois de entrar.',
    )
    expect(ENTRAR_TEXTOS.ajuda).toEqual({
      titulo: 'Ajuda para entrar',
      texto: 'Esqueceu a senha ou o código não chegou? Cada área tem a sua ajuda.',
      familia: 'Ajuda da área dos pais',
      trabalho: 'Ajuda da área da instituição',
    })
    expect(ENTRAR_TEXTOS.rodapeDoSite).toBe('Entrar')
  })

  test('regra 110: o cartão do trabalho fala só das instituições parceiras', () => {
    const texto = frases(ENTRAR_TEXTOS).join(' ').toLowerCase()
    for (const palavra of ['escola', 'professor', 'turma', 'tarefa', 'recado', 'formação'])
      expect(texto.includes(palavra)).toBe(false)
  })

  test('as guardas de cópia: sem travessão, sem "IA", sem "em breve" e sem preço', () => {
    for (const frase of frases(ENTRAR_TEXTOS)) {
      expect(frase.includes('—')).toBe(false)
      expect(/\bIA\b/.test(frase)).toBe(false)
      expect(/em breve|em preparação/i.test(frase)).toBe(false)
      expect(/R\$|oferta|pagamento/i.test(frase)).toBe(false)
    }
  })
})

describe('lote 19: os links da D6', () => {
  test('pelas URLs do ambiente, sem barra dupla', () => {
    const links = entrarLinks({
      kidsUrl: 'https://kids.example/',
      communityUrl: 'https://comunidade.example//',
    })
    expect(links).toEqual({
      familia: 'https://kids.example/login/responsavel',
      trabalho: 'https://comunidade.example/login?voltar=%2Finstituicao',
      ajudaFamilia: 'https://kids.example/ajuda/entrar',
      ajudaTrabalho: 'https://comunidade.example/ajuda/entrar',
    })
    for (const link of Object.values(links))
      expect(link.replace('https://', '')).not.toContain('//')
  })

  test('sem a barra final, o mesmo resultado', () => {
    expect(
      entrarLinks({ kidsUrl: 'http://localhost:3008', communityUrl: 'http://localhost:3007' }),
    ).toEqual({
      familia: 'http://localhost:3008/login/responsavel',
      trabalho: 'http://localhost:3007/login?voltar=%2Finstituicao',
      ajudaFamilia: 'http://localhost:3008/ajuda/entrar',
      ajudaTrabalho: 'http://localhost:3007/ajuda/entrar',
    })
  })
})

describe('lote 19: a página e o rodapé', () => {
  const pagina = ler('pages/entrar.astro')

  test('fora do cache e dos buscadores, no tema Kids, com o rodapé de sempre', () => {
    expect(pagina).toContain('export const prerender = false')
    expect(pagina).toContain("Astro.response.headers.set('cache-control', 'no-store')")
    expect(pagina).toContain("Astro.response.headers.set('x-robots-tag', 'noindex')")
    expect(pagina).toContain('htmlClass="theme-kids"')
    expect(pagina).toContain('noindex')
    expect(pagina).toContain('<Footer audience="kids" />')
    expect(pagina).toContain('/img/logo-sistema-zero.svg')
  })

  test('os links saem de entrarLinks com as URLs que o funil já tem', () => {
    expect(pagina).toContain(
      'entrarLinks({ kidsUrl: env.KIDS_COMMUNITY_URL, communityUrl: env.COMMUNITY_URL })',
    )
  })

  test('"Preciso de ajuda para entrar" leva à seção #ajuda, com as duas ajudas', () => {
    expect(pagina).toContain('href="#ajuda"')
    expect(pagina).toContain('id="ajuda"')
    expect(pagina).toContain('href={links.ajudaFamilia}')
    expect(pagina).toContain('href={links.ajudaTrabalho}')
  })

  test('a página não chama a borda: fora do teto de GET por IP', () => {
    expect(isRateLimitedGetPath('/entrar')).toBe(false)
    expect(pagina.includes('gateway')).toBe(false)
  })

  test('o rodapé do site ganhou "Entrar" (/entrar), antes da Política de Privacidade', () => {
    const rodape = ler('components/Footer.astro')
    const entrar = rodape.indexOf('href="/entrar"')
    const privacidade = rodape.indexOf('href="/privacidade"')
    expect(entrar > 0).toBe(true)
    expect(entrar < privacidade).toBe(true)
    expect(rodape).toContain('{ENTRAR_TEXTOS.rodapeDoSite}')
  })
})
