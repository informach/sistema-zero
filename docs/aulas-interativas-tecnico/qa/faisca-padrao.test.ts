/**
 * O padrão do Faísca nos cursos já revisados (levantado em 23/11/2026 a partir do Cadê Todo Mundo?,
 * da Chave do Farol e da Ilha do Farol). Cada curso entra em `CURSOS` quando a revisão dele fica
 * pronta; a Ilha é a referência. Os Poderes do Construtor seguem o mesmo padrão e entram aqui
 * também (com `posto: 'construtor'`). O teste confere, aula por aula:
 * - a Debinha (Aula 1) ou o Dedé (Aula 2) nas frases marcadas, na tabela do roteiro e na voz;
 * - nenhuma fala nem recado espera o "Salvo";
 * - o envio fecha a última construção, sem parte só de envio, e depois dele só vêm fechamentos;
 * - o Na tela das construções abre o Estúdio e usa os gestos do envio em dois cliques;
 * - as frases fixas de verificar e de sair de cada construção, e o recado do material.
 *
 * O Jogo do Meu Jeito (29/11/2026) mistura as duas ferramentas: as Aulas 2 a 5 são só de Pinta
 * (`aulasDoPinta`), sem Estúdio. Nelas, as réguas do Estúdio (objetivos, marcas do robô, envio em
 * dois cliques) dão lugar às do Pinta: a entrega é a última parte de desenho, envia o desenho com o
 * envio em dia e é gravada à mão.
 */
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { armaAulas } from './arma-conteudo'
import { avatarDaAula } from './avatares-video'
import { cabanaAulas } from './cabana-conteudo'
import { chefaoAulas } from './chefao-conteudo'
import { escudoAulas } from './escudo-conteudo'
import { chaveDoVideo } from './gerar-meu-jeito'
import { ilhaAulas } from './ilha-do-farol-conteudo'
import { inimigoAulas } from './inimigo-conteudo'
import { meuDesenhoAula } from './meu-desenho-conteudo'
import { jeitoAulas1a4 } from './meu-jeito-conteudo-1-4'
import { jeitoAulas5a8 } from './meu-jeito-conteudo-5-8'
import { moedasAulas } from './moedas-conteudo'
import { ponteAulas } from './ponte-conteudo'
import { extrairPartesElevenLabs } from './roteiro-elevenlabs'
import { simbolosAulas } from './simbolos-conteudo'
import { triploAulas } from './triplo-conteudo'

type Trecho = {
  key: string
  kind: string
  text: string
  screen: string
  kids?: string[]
  recado?: string
  ponte?: string
}
type Curso = {
  nome: string
  /** A pasta do posto em docs/aulas-interativas (padrão: os arquivados do Faísca). */
  posto?: 'arquivados' | 'construtor'
  pasta: string
  /** O nome dos arquivos de uma aula, sem a extensão. */
  arquivo: (slug: string) => string
  aulas: { slug: string; trechos: Trecho[] }[]
  /** As aulas só de Pinta (sem Estúdio): a entrega é do desenho. */
  aulasDoPinta?: string[]
  /** A chave do vídeo de uma parte (padrão: `video-<parte>`). */
  clipe?: (parte: string) => string
}

const AULAS = resolve(import.meta.dirname, '../../aulas-interativas')
const CURSOS: Curso[] = [
  { nome: 'A Ilha do Farol', pasta: 'a-ilha-do-farol', arquivo: (s) => s, aulas: ilhaAulas },
  {
    nome: 'Moedas no caminho',
    pasta: 'poder-moedas-no-caminho',
    arquivo: (s) => `moedas-${s}`,
    aulas: moedasAulas,
  },
  {
    nome: 'O segredo da cabana',
    pasta: 'poder-o-segredo-da-cabana',
    arquivo: (s) => `cabana-${s}`,
    aulas: cabanaAulas,
  },
  {
    nome: 'A ponte apressada',
    pasta: 'poder-a-ponte-apressada',
    arquivo: (s) => `ponte-${s}`,
    aulas: ponteAulas,
  },
  {
    nome: 'O baú dos símbolos',
    pasta: 'poder-o-bau-dos-simbolos',
    arquivo: (s) => `simbolos-${s}`,
    aulas: simbolosAulas,
  },
  {
    nome: 'Meu primeiro desenho no Pinta',
    pasta: 'meu-primeiro-desenho-no-pinta',
    arquivo: (s) => `meu-desenho-${s}`,
    aulas: [meuDesenhoAula],
  },
  {
    nome: 'Escudo temporário',
    posto: 'construtor',
    pasta: 'poder-escudo-temporario',
    arquivo: (s) => `escudo-${s}`,
    aulas: escudoAulas(),
  },
  {
    nome: 'Tiro triplo',
    posto: 'construtor',
    pasta: 'poder-tiro-triplo',
    arquivo: (s) => `triplo-${s}`,
    aulas: triploAulas(),
  },
  {
    nome: 'Inimigo que atira',
    posto: 'construtor',
    pasta: 'poder-inimigo-que-atira',
    arquivo: (s) => `inimigo-${s}`,
    aulas: inimigoAulas(),
  },
  {
    nome: 'Chefão com resistência',
    posto: 'construtor',
    pasta: 'poder-chefao-com-resistencia',
    arquivo: (s) => `chefao-${s}`,
    aulas: chefaoAulas(),
  },
  {
    nome: 'Troca de arma',
    posto: 'construtor',
    pasta: 'poder-troca-de-arma',
    arquivo: (s) => `arma-${s}`,
    aulas: armaAulas(),
  },
  {
    nome: 'O Jogo do Meu Jeito',
    posto: 'construtor',
    pasta: 'o-jogo-do-meu-jeito',
    arquivo: (s) => `meu-jeito-${s}`,
    clipe: chaveDoVideo,
    aulas: [...jeitoAulas1a4(), ...jeitoAulas5a8()],
    aulasDoPinta: ['aula-02', 'aula-03', 'aula-04', 'aula-05'],
  },
]

const RECADO_DO_MATERIAL =
  'Este é o seu Passo a passo do projeto! Quando precisar de um passo, você pode ler aqui mesmo ou baixar para guardar. Para continuar, clique em Próxima parte.'
const recadoDe = (t: Trecho) => t.recado ?? t.ponte ?? ''
// As partes de montar no Estúdio (no Pinta, a troca da imagem: o desenho não é no Estúdio).
const ehMontagem = (t: Trecho) => ['build', 'delivery', 'swap'].includes(t.kind)

type Secao = {
  key: string
  intent: string
  completion: { projectChecks?: unknown[]; submissionUpToDate?: boolean }
}

for (const curso of CURSOS) {
  const dir = resolve(AULAS, curso.posto ?? 'arquivados', curso.pasta)
  describe(`${curso.nome}: padrão do Faísca`, () => {
    test.each(
      curso.aulas.map((aula, i) => [aula.slug, i] as const),
    )('%s: a Debinha ou o Dedé nas frases marcadas, na tabela e na voz', (slug, i) => {
      const aula = curso.aulas[i]!
      const personagem = avatarDaAula(i)
      const trocas = extrairPartesElevenLabs(
        readFileSync(resolve(dir, `${curso.arquivo(slug)}.roteiro.md`), 'utf8'),
      ).flatMap((p) => p.intervencoes)
      const marcadas = aula.trechos.flatMap((t) =>
        (t.kids ?? []).map((frase) => [curso.clipe?.(t.key) ?? `video-${t.key}`, frase]),
      )
      expect(marcadas.length).toBeGreaterThan(1)
      expect(trocas.map((t) => [t.clipe, t.falaPersonagem])).toEqual(marcadas)
      expect(new Set(trocas.map((t) => t.personagem))).toEqual(new Set([personagem]))
      const voz = readFileSync(
        resolve(
          dir,
          `${curso.arquivo(slug)}.${personagem === 'Dedé' ? 'dede' : 'debinha'}.elevenlabs.txt`,
        ),
        'utf8',
      )
      expect(voz.split('[long pause]').map((f) => f.trim())).toEqual(
        trocas.map((t) => `${t.tags.join(' ')} ${t.falaPersonagem}`),
      )
    })

    test.each(
      curso.aulas.map((aula) => [aula.slug, aula] as const),
    )('%s: nenhuma fala nem recado espera o "Salvo"', (_, aula) => {
      for (const t of aula.trechos) {
        expect(`${t.key}: ${t.text}`).not.toMatch(/\bSalvo\b/)
        expect(`${t.key}: ${recadoDe(t)}`).not.toMatch(/\bSalvo\b/)
      }
    })

    test.each(
      curso.aulas.map((aula) => [aula.slug, aula] as const),
    )('%s: o envio fecha a última construção, e depois dele só vêm fechamentos', (slug, aula) => {
      const manifesto = JSON.parse(
        readFileSync(resolve(dir, `${curso.arquivo(slug)}.manifesto.json`), 'utf8'),
      ) as { sections: Secao[] }
      const s = manifesto.sections
      const entrega = s.findIndex((x) => x.intent === 'delivery')
      expect(entrega).toBeGreaterThan(0)
      expect(s.filter((x) => x.intent === 'delivery')).toHaveLength(1)
      expect(s.slice(entrega + 1).every((x) => x.intent === 'closing')).toBe(true)
      if (curso.aulasDoPinta?.includes(slug)) {
        // A entrega do Pinta é a última parte de desenho: envia o desenho, com o envio em dia.
        expect(s[entrega]!.completion.submissionUpToDate).toBe(true)
        const trecho = aula.trechos.find((t) => t.key === s[entrega]!.key)
        expect(trecho?.kind).toBe('entrega-desenho')
        expect(trecho?.screen ?? '').toMatch(/^Gravação à mão/)
        expect(aula.trechos.some(ehMontagem)).toBe(false)
        return
      }
      // O envio do projeto é o último com envio em dia: a entrega, ou o fechamento do Pinta
      // (que entrega o desenho antes e o jogo por último).
      const envio = s.map((x) => x.completion.submissionUpToDate === true).lastIndexOf(true)
      expect(envio).toBeGreaterThanOrEqual(entrega)
      expect(s[envio]!.completion.projectChecks?.length).toBeGreaterThan(0)
      // Sem parte só de envio: no Na tela da parte do envio há montagem, não só os cliques do envio
      // (escrever num campo de bloco, o `trocar`, também é montagem: o título e a frase do Meu Jeito).
      const trecho = aula.trechos.find((t) => t.key === s[envio]!.key)
      expect(trecho?.screen ?? '').toMatch(/\[(encaixar|escolher|soltar|abrir campo|mover|trocar) /)
    })

    test.each(
      curso.aulas.map((aula) => [aula.slug, aula] as const),
    )('%s: o Na tela das construções abre o Estúdio e envia em dois cliques', (slug, aula) => {
      if (curso.aulasDoPinta?.includes(slug)) {
        // Sem Estúdio: o Na tela do Pinta é prosa, gravada à mão, sem as marcas do robô.
        for (const t of aula.trechos.filter((x) => x.kind.includes('desenho')))
          expect(t.screen).not.toMatch(/\[[^\]]+\]/)
        return
      }
      for (const t of aula.trechos.filter(ehMontagem)) {
        expect(`${t.key}: ${t.screen}`).toContain('[expandir estúdio]')
        expect(t.screen).not.toContain('[enviar projeto]')
        expect((t.screen.match(/\[[^\]]+\]/g) ?? []).length).toBeGreaterThan(8)
      }
      const envio = aula.trechos.filter(ehMontagem).at(-1)!
      expect(envio.screen).toContain('[clicar "Enviar meu projeto"]')
      expect(envio.screen).toContain('[clicar "Enviar"]')
    })

    test.each(
      curso.aulas.map((aula) => [aula.slug, aula] as const),
    )('%s: as frases fixas de verificar e de sair, e o recado do material', (_, aula) => {
      for (const t of aula.trechos.filter(ehMontagem)) {
        expect(`${t.key}: ${t.text}`).toMatch(
          /(Funcionou\?|Agora) clique em Verificar projeto\. Se faltar alguma coisa, corrija os blocos e clique novamente\./i,
        )
        expect(`${t.key}: ${t.text}`).toContain('Quando aparecer Objetivo cumprido!, clique em')
      }
      for (const t of aula.trechos.filter((x) => x.kind === 'material'))
        expect(recadoDe(t)).toBe(RECADO_DO_MATERIAL)
    })
  })
}
