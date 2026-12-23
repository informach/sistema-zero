import { readdirSync } from 'node:fs'
import { basename, resolve } from 'node:path'

export const PASTA_CURSOS = resolve(import.meta.dirname, '../../aulas-interativas')
export const CURSOS_POR_PREFIXO = {
  aula: 'arquivados/o-jardim-secreto',
  'cade-todo-mundo': 'arquivados/cade-todo-mundo',
  desafio: 'arquivados/desafio-primeiro-jogo',
  ilha: 'arquivados/a-ilha-do-farol',
  moedas: 'arquivados/poder-moedas-no-caminho',
  cabana: 'arquivados/poder-o-segredo-da-cabana',
  ponte: 'arquivados/poder-a-ponte-apressada',
  simbolos: 'arquivados/poder-o-bau-dos-simbolos',
  'meu-desenho': 'arquivados/meu-primeiro-desenho-no-pinta',
  'nave-contra-asteroides': 'construtor/nave-contra-asteroides',
  'patrulha-espacial': 'construtor/patrulha-espacial',
  escudo: 'construtor/poder-escudo-temporario',
  triplo: 'construtor/poder-tiro-triplo',
  inimigo: 'construtor/poder-inimigo-que-atira',
  chefao: 'construtor/poder-chefao-com-resistencia',
  arma: 'construtor/poder-troca-de-arma',
  tartaruga: 'construtor/a-tartaruga',
  'minha-peca': 'construtor/minha-primeira-peca',
  'corre-dino': 'inventor/corre-dino',
  'meu-jeito': 'construtor/o-jogo-do-meu-jeito',
} as const

/** Resolve os nomes editoriais preservados para a pasta do respectivo curso. */
export function caminhoAula(nome: string, pasta: string = PASTA_CURSOS): string {
  if (basename(nome) !== nome) throw new Error(`Nome de aula inválido: ${nome}`)
  const curso = Object.entries(CURSOS_POR_PREFIXO).find(([prefixo]) =>
    nome.startsWith(`${prefixo}-`),
  )?.[1]
  if (!curso) throw new Error(`Curso desconhecido para a aula: ${nome}`)
  return resolve(pasta, curso, nome)
}

/** Só os trios de autoria; índices, projetos e mapas não são aulas. */
export function listarArquivosAulas(pasta: string = PASTA_CURSOS): string[] {
  return Object.entries(CURSOS_POR_PREFIXO)
    .flatMap(([prefixo, curso]) =>
      readdirSync(resolve(pasta, curso)).filter(
        (nome) => nome.startsWith(`${prefixo}-`) && /\.(?:md|manifesto\.json)$/.test(nome),
      ),
    )
    .sort()
}
