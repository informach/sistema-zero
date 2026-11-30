/**
 * As peças comuns da fonte editorial de "O Jogo do Meu Jeito" (reescrito em 29/11/2026): os tipos
 * das aulas e das partes, a abertura com o jogo pronto, o material das oito aulas, a parte de
 * experiência com o pedido de previsão novo e a montagem guiada do Pinta, em prosa.
 *
 * O curso mistura as duas ferramentas da plataforma dentro da aula:
 * - as partes de Estúdio (Aulas 1, 6, 7 e 8) usam o `montagemPoder` dos Poderes do Construtor, com
 *   as marcas do robô de gravação (`construtor-poderes-conteudo.ts`, que este arquivo só lê: os
 *   Poderes ficam idênticos);
 * - as partes de Pinta (Aulas 2 a 5) usam `montagemPinta`, daqui: o palco não desenha no Pinta, então
 *   a gravação é à mão e o Na tela é prosa, com as deixas da fala e sem gestos entre colchetes (o
 *   molde de `meu-desenho-conteudo.ts`).
 *
 * O pedido de previsão segue a revisão de 27/11/2026 (`construtor/revisao-2026-11-27.md`, seção 3):
 * "pense na sua resposta e diga em voz alta" no lugar do antigo "O que você acha? Isso você vai
 * testar na experiência", e o vídeo da experiência fecha no convite do molde do Cadê
 * (`video-experiencia.test.ts`): "Agora você vai investigar …" + o fecho comum.
 */
import { RECADO_DO_QUIZ } from './construtor-poderes-conteudo'
import { MOLDE_DA_EXPERIENCIA } from './faisca-comum'
import type { JeitoEtapa } from './meu-jeito-projeto'
import { type FalaPatrulha, montarFalaPatrulha } from './patrulha-espacial-editorial'

export { RECADO_DO_QUIZ }

/** O número de cada aula (os arquivos são `meu-jeito-aula-0N`). */
export type JeitoNumero = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

/**
 * O tipo de cada parte. `build`/`delivery` são as montagens do Estúdio (com objetivos); `desenho` e
 * `entrega-desenho` são as do Pinta (o desenho é conferido pela criança e enviado na entrega).
 */
export type JeitoKind =
  | 'intro'
  | 'material'
  | 'experience'
  | 'build'
  | 'delivery'
  | 'desenho'
  | 'entrega-desenho'
  | 'quiz'
  | 'fecho'

export interface JeitoTrecho {
  key: string
  title: string
  kind: JeitoKind
  /** O recado do Zappy na página, logo depois do vídeo (ou antes do quiz). Não é gravado. */
  ponte: string
  /** A fala gravada, com as marcas de interpretação. Vazia no quiz, que não tem vídeo. */
  text: string
  screen: string
  /** As frases da Debinha (aulas ímpares) ou do Dedé (pares): parágrafos inteiros do `text`. */
  kids?: string[]
  /** O objetivo da parte no manifesto, quando não é só o título (o compartilhar diz "escolha"). */
  objetivo?: string
  /** A etapa do gabarito das montagens do Estúdio (`JEITO_SECOES`). */
  etapa?: JeitoEtapa
  /** O que a montagem faz, os passos, os testes e os blocos (o caderno e o Passo a passo). */
  objective?: string
  steps?: string[]
  tests?: string[]
  blockLabels?: string[]
  blockTypes?: string[]
  /** As ferramentas do Pinta que a parte usa, com os nomes da tela (o caderno). */
  ferramentas?: string[]
}

export interface JeitoAula {
  numero: JeitoNumero
  slug: `aula-0${JeitoNumero}`
  title: string
  /** A ferramenta da aula: o bloco de Estúdio (`projeto`) ou o de Pinta (`desenho`). */
  ferramenta: 'estudio' | 'pinta'
  trechos: JeitoTrecho[]
}

/** O fecho comum do vídeo da experiência (`video-experiencia.test.ts`). */
export const FECHO_DA_EXPERIENCIA =
  'O Zappy vai te mostrando o que testar, e você pode repetir quando quiser. Quando terminar, clique em Próxima parte.'
/** O fecho comum da instrução e do recado da experiência. */
export const FECHO_DA_INSTRUCAO =
  'O Zappy te mostra o que testar, e você pode repetir quando quiser.'
/** O pedido de previsão novo (revisão de 27/11/2026). */
export const PEDIDO_DE_PREVISAO =
  'Antes de testar, pense na sua resposta e diga em voz alta. Depois, a experiência mostra se você acertou.'

/**
 * O Na tela de uma experiência do curso (ESPEC 9.8): a cena parada no pedido de previsão e no
 * convite, só ampliar e mostrar o Zappy, sem apontar controles nem testar.
 */
export const telaDaExperienciaDoJeito = (cena: string) =>
  `No "pense na sua resposta e diga em voz alta", manter a cena parada, sem apontar controles. No "Agora você vai investigar", ampliar a experiência [ampliar experiência] e deixar a cena parada, ${cena}. No "O Zappy vai te mostrando", apontar o Zappy ao lado da fala dele [apontar zappy]. No "Quando terminar", voltar ao tamanho da aula [voltar à aula]. No "clique em Próxima parte", clicar em **Próxima parte** [próxima parte]. ${MOLDE_DA_EXPERIENCIA}`

/** A abertura de cada aula: o jogo pronto, uma pergunta da personagem e a vez da criança. */
export function aberturaDoJeito(a: {
  title: string
  /** O título que a edição mostra sobre o jogo pronto. */
  nome: string
  boasVindas: string
  contexto: string
  olha: { texto: string; x: number; y: number }
  pergunta: string
  resposta: string
  convite: string
  ponte: string
  /** O que o Na tela pede para NÃO fazer (a descoberta é da criança). */
  naoFazer: string
}): JeitoTrecho {
  return {
    key: 'abertura',
    title: a.title,
    kind: 'intro',
    kids: [a.pergunta],
    ponte: `Sua vez! ${a.ponte} Quando terminar, clique em Próxima parte.`,
    text: `[upbeat, welcoming voice] Oi! ${a.boasVindas} [engaging, energetic, conversational voice] ${a.contexto} [engaging, energetic, conversational voice] Clique no jogo e aperte Enter para começar a partida. [interested, animated voice] ${a.olha.texto} [curious] ${a.pergunta} [engaging, energetic, conversational voice] ${a.resposta} [upbeat, encouraging voice] Agora é a sua vez: ${a.convite} Quando terminar, clique em Próxima parte.`,
    screen: `No "Oi", a tela mostra o título ${a.nome} sobre a cena inicial do jogo pronto [na edição: título ${a.nome}]. No "Clique no jogo e aperte Enter", ampliar o jogo pronto [ampliar jogo], clicar no meio do jogo [tocar jogo] e apertar Enter [tecla Enter]. No "${a.olha.texto}", apontar [apontar jogo ${a.olha.x} ${a.olha.y}]. No "${a.pergunta}", manter a cena parada. No "Agora é a sua vez", voltar ao tamanho da aula [voltar à aula]. No "Quando terminar, clique em Próxima parte", clicar em **Próxima parte** [próxima parte]. ${a.naoFazer}`,
  }
}

/** O material da Aula 1: o Passo a passo do projeto das oito aulas. */
export function trechoDoMaterialDoJeito(): JeitoTrecho {
  return {
    key: 'material',
    title: 'O seu Passo a passo do projeto',
    kind: 'material',
    screen:
      'O material é o Passo a passo do projeto, o caderno do bloco de materiais. No "Olha, aqui está o Passo a passo do projeto", apontar o material [apontar livro]. No "Nele estão os passos", colocar o livro em tela cheia [livro tela cheia]. Enquanto a fala segue, as páginas passam uma por trecho, para mostrar mais do caderno. No "para deixar o seu jogo do seu jeito", passar da capa para a página seguinte [livro próxima]. No "nas oito aulas", passar mais uma página [livro próxima]. No "com as ferramentas do Pinta", passar mais uma página [livro próxima]. No "e os blocos do Estúdio", passar mais uma página [livro próxima]. No "Por isso, se você esquecer algum passo", passar mais uma página [livro próxima]. No "é só voltar aqui", passar mais uma página [livro próxima]. No "Se quiser", sair da tela cheia [livro sair da tela cheia]. No "você pode ler aqui mesmo", mostrar o livro no tamanho da aula [apontar livro]. No "também pode clicar em Baixar", clicar no botão **Baixar**, ao lado do nome do arquivo [baixar]. No "Agora clique em Próxima parte", clicar em **Próxima parte** [próxima parte]. Não demonstrar a impressão nem os controles do leitor, nem simular arquivo disponível se o PDF ainda não estiver anexado.',
    ponte:
      'Este é o seu Passo a passo do projeto! Quando precisar de um passo, você pode ler aqui mesmo ou baixar para guardar. Para continuar, clique em Próxima parte.',
    text: '[engaging, energetic, conversational voice] Olha, aqui está o Passo a passo do projeto. Nele estão os passos para deixar o seu jogo do seu jeito nas oito aulas, com as ferramentas do Pinta e os blocos do Estúdio que você vai usar. Por isso, se você esquecer algum passo, é só voltar aqui e abrir o material. [upbeat, encouraging voice] Se quiser, você pode ler aqui mesmo. E, se preferir, também pode clicar em Baixar para guardar o material e consultar onde quiser. [confident, clear, unhurried voice] Agora clique em Próxima parte.',
  }
}

/** A parte de experiência: a ideia, uma analogia, a ideia no jogo, a pergunta, a previsão e o convite. */
export function experienciaDoJeito(e: {
  title: string
  /** Os parágrafos da ideia, antes da analogia. */
  ideia: string[]
  analogia: { texto: string; de: string; ate: string; desenho: string; edicao: string }
  /** A ideia no jogo da criança; começa com "No seu jogo". */
  noJogo: string
  pergunta: string
  /** O que investigar: "Agora você vai investigar <isto>." (sem ponto final). */
  investigar: string
  /** O recado da página: "Sua vez! Investigue <isto>." (sem ponto final). */
  recado: string
  /** A cena parada que o Na tela descreve. */
  cena: string
}): JeitoTrecho {
  if (!e.noJogo.startsWith('No seu jogo'))
    throw new Error(`${e.title}: a ideia no jogo começa com "No seu jogo"`)
  return {
    key: 'experiencia',
    title: e.title,
    kind: 'experience',
    kids: [e.pergunta],
    ponte: `Sua vez! Investigue ${e.recado}. ${FECHO_DA_INSTRUCAO} Quando terminar, clique em Próxima parte.`,
    text: [
      ...e.ideia.map((p) => `[engaging, energetic, conversational voice] ${p}`),
      `[engaging, energetic, conversational voice] ${e.analogia.texto}`,
      `[engaging, energetic, conversational voice] ${e.noJogo}`,
      `[curious] ${e.pergunta}`,
      `[engaging, energetic, conversational voice] ${PEDIDO_DE_PREVISAO}`,
      `[upbeat, encouraging voice] Agora você vai investigar ${e.investigar}. ${FECHO_DA_EXPERIENCIA}`,
    ].join(' '),
    screen: `A experiência aparece no tamanho da aula, com a cena parada. Do "${e.analogia.de}" até o "${e.analogia.ate}", a tela fica parada, e a edição troca esse trecho por um desenho nosso com ${e.analogia.desenho} [na edição: ${e.analogia.edicao}]. No "No seu jogo", a tela volta para a experiência. ${telaDaExperienciaDoJeito(e.cena)}`,
  }
}

/** Uma fala do Pinta: a voz, o texto e, quando há gesto, o que a gravação mostra (em prosa). */
export type FalaPinta = [voz: FalaPatrulha[0], texto: string, naTela?: string]

/**
 * Uma montagem guiada no Pinta. O vídeo é gravado à mão (o palco não desenha no Pinta): o Na tela
 * cita cada fala com gesto e diz em prosa o que a mão faz. A parte termina no Desfazer (para quem
 * errou), no Reduzir e na Próxima parte; a entrega acrescenta o envio do desenho.
 */
export function montagemPinta(m: {
  key: string
  title: string
  objective: string
  /** Como a parte começa na tela (o bloco do Pinta, o desenho que já está nele). */
  inicio: string
  falas: FalaPinta[]
  /** O pedido da página, entre "Sua vez!" (ou "Hora de enviar!") e a saída. */
  ponte: string
  steps: string[]
  tests: string[]
  ferramentas: string[]
  entrega?: { reconhecimento: string; depois: string }
}): JeitoTrecho {
  const desfazer =
    '[reassuring, encouraging voice] Se alguma coisa saiu diferente do que você queria, clique em Desfazer, no alto do Pinta, e tente de novo.'
  const final = m.entrega
    ? `${desfazer} [confident, clear, unhurried voice] Quando gostar, clique em Reduzir. Depois clique em Enviar meu desenho, aqui em cima do Pinta, e confirme em Enviar. [pleased, lively voice] ${m.entrega.reconhecimento} [engaging, energetic, conversational voice] ${m.entrega.depois}`
    : `${desfazer} [engaging, energetic, conversational voice] O Pinta guarda o seu desenho sozinho. Quando gostar, clique em Reduzir e depois em Próxima parte.`
  const gestos = m.falas
    .filter((f) => f[2])
    .map(([, texto, naTela]) => `No "${texto}", ${naTela}.`)
    .join(' ')
  const saida = m.entrega
    ? `No "clique em Reduzir", clicar em **Reduzir**. No "clique em Enviar meu desenho", clicar em **Enviar meu desenho** e, no "confirme em Enviar", em **Enviar**. No "${m.entrega.reconhecimento}", mostrar a mensagem **Desenho enviado!**. No "Quando aparecer Desenho enviado!, clique em Próxima parte", clicar em **Próxima parte**. Não preencher o recado.`
    : 'No "clique em Reduzir", clicar em **Reduzir**. No "depois em Próxima parte", clicar em **Próxima parte**.'
  return {
    key: m.key,
    title: m.title,
    kind: m.entrega ? 'entrega-desenho' : 'desenho',
    kids: m.falas.filter(([voz]) => voz === 'pergunta').map(([, texto]) => texto),
    ponte: m.entrega
      ? `Hora de enviar! ${m.ponte} Clique em Reduzir, em Enviar meu desenho e confirme em Enviar. Quando aparecer Desenho enviado!, clique em Próxima parte.`
      : `Sua vez! ${m.ponte} Quando gostar, clique em Reduzir e em Próxima parte.`,
    text: `${montarFalaPatrulha(m.falas.map(([voz, texto]): FalaPatrulha => [voz, texto]))} ${final}`,
    screen: `Gravação à mão: o palco não desenha no Pinta. ${m.inicio} ${gestos} No "clique em Desfazer", mostrar onde fica o **Desfazer**, sem usar. ${saida}`,
    objective: m.objective,
    steps: m.steps,
    tests: m.tests,
    ferramentas: m.ferramentas,
  }
}

/**
 * O quiz de fechamento de cada aula (sem vídeo). Na Aula 8 o compartilhar vem depois do quiz, então
 * o recado manda para a Próxima parte, e o Concluir aula fica no compartilhar.
 */
export function trechoDoQuiz(
  title: string,
  saida: 'Concluir aula' | 'Próxima parte' = 'Concluir aula',
): JeitoTrecho {
  const fim = 'Quando terminar, clique em Concluir aula.'
  if (!RECADO_DO_QUIZ.endsWith(fim)) throw new Error('O recado do quiz mudou o fim')
  return {
    key: 'revisao',
    title,
    kind: 'quiz',
    screen: 'Quiz com quatro perguntas: três previsões com cena e uma escolha de teste.',
    ponte: `${RECADO_DO_QUIZ.slice(0, -fim.length)}Quando terminar, clique em ${saida}.`,
    text: '',
  }
}
