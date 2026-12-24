/**
 * Os vídeos em flat 2D dos oito cursos da trilha "Criação de Jogos · Explorador". As falas e a tela, frase
 * por frase, moram em `falas-explorador/`, um arquivo por curso, e são a fonte única: o gerador tira daqui
 * os roteiros, os textos para voz, o `cenas.json`, os storyboards e a fala que o manifesto leva.
 *
 * Contrato das cenas: `docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md`. O Estúdio dos vídeos
 * é o do Explorador: as gavetas ficam à vista na coluna da esquerda, com a figura e o nome; a criança escolhe
 * o personagem embaixo do palco e aperta Rodar.
 *
 * Cada clipe é uma lista: um texto entre colchetes abre um parágrafo com o tom da voz; um texto solto é fala
 * sem plano próprio; uma `Batida` é a fala com o que aparece nela. A frase da batida é a âncora, então não se
 * repete no clipe.
 *
 * ⚠️ A criança tem 7 anos e nunca programou. Nenhum bloco entra na mesa sem a receita de `gestos.ts`: onde
 * mora (a cor e a figura da gaveta), como é (o desenho e o nome), o que faz e o que mudou. Frase que só dá
 * nome ao bloco ("ponho o Ao tocar") reprova em `falas-explorador/receita-dos-blocos.test.ts`.
 */
import type { ClipeDaAula, LinhaDaCena } from './faixa-faisca-cena-viva-videos'
import { FALAS } from './falas-explorador'
import {
  DEBINHA,
  DEDE,
  DEDE_12,
  ESTUDIO,
  HELENA,
  type Parte,
  PINTA,
  type Rascunho,
  ZAPPY,
} from './falas-explorador/gestos'

export const CURSO_DOS_VIDEOS = 'criacao-de-jogos-explorador'

const dois = (n: number) => String(n).padStart(2, '0')
const tom = (parte: Parte): parte is string => typeof parte === 'string' && parte.startsWith('[')

/** O ritmo da aula: a fala segue normal e, entre um passo e outro, para, com a mão e o resultado na tela. */
function comTempoDeVer(partes: readonly Parte[]): Parte[] {
  let ultima = partes.length - 1
  while (ultima >= 0 && typeof partes[ultima] === 'string') ultima--
  return partes.map((p, i) => {
    if (typeof p === 'string' || !p.ver || i === ultima || p.poses.some(([, , s]) => s)) return p
    return {
      ...p,
      imagem: `${p.imagem} **Tempo de ver: ${String(p.ver).replace('.', ',')} s sem fala.**`,
      poses: [...p.poses, [HELENA, 'escuta', p.ver, true]],
    }
  })
}

function montar(rascunho: Rascunho): Omit<ClipeDaAula, 'id' | 'aula' | 'parte' | 'slug'> {
  const paragrafos: string[] = []
  const linhas: LinhaDaCena[] = []
  for (const parte of comTempoDeVer(rascunho.partes)) {
    if (tom(parte)) {
      paragrafos.push(parte)
      continue
    }
    const texto = typeof parte === 'string' ? parte : parte.diz
    paragrafos[paragrafos.length - 1] += ` ${texto}`
    if (typeof parte !== 'string') {
      const { diz, ver: _, ancora = diz, ...linha } = parte
      linhas.push({ ancora, ...linha })
    }
  }
  const elenco = [HELENA, ZAPPY, DEDE, DEDE_12, DEBINHA].filter(
    (id) => id === HELENA || linhas.some((l) => l.poses.some(([quem]) => quem === id)),
  )
  const objetos = [
    ...new Set([
      ...linhas.flatMap((l) => [l.alvo, l.muda?.[0]]).filter((o): o is string => !!o),
      ...(rascunho.cenario === ESTUDIO || rascunho.cenario === PINTA ? ['mao-crianca'] : []),
    ]),
  ].filter((o) => !elenco.includes(o))
  return {
    titulo: rascunho.titulo,
    elenco,
    cenario: rascunho.cenario,
    objetos,
    fala: paragrafos.join('\n\n'),
    linhas,
    terminaEm: rascunho.terminaEm,
  }
}

export const CLIPES: readonly ClipeDaAula[] = FALAS.flatMap(({ slug, clipes }, i) =>
  clipes.map((rascunho, j) => ({
    id: `${CURSO_DOS_VIDEOS}-a${dois(i + 1)}-p${dois(j + 1)}`,
    aula: i + 1,
    parte: j + 1,
    slug,
    ...montar(rascunho),
  })),
)

export function clipesDoCurso(slug: string): ClipeDaAula[] {
  const clipes = CLIPES.filter((clipe) => clipe.slug === slug)
  if (!clipes.length) throw new Error(slug)
  return clipes
}
