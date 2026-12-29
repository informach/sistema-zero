import type { HomeData, StudyCourseItem } from './home-data'
import { cursoEmAndamento } from './inicio'

export function soCompras(cursos: readonly StudyCourseItem[]) {
  return cursos.length > 0 && cursos.every((item) => item.accessReason === 'direct-purchase')
}

export function concluido(item: StudyCourseItem) {
  return (
    item.progress.totalLessons > 0 && item.progress.completedLessons >= item.progress.totalLessons
  )
}

/** A data é a da matrícula, inclusive para acessos antigos. Nunca contar seis meses a partir de hoje. */
export function prazoDoCurso(item: StudyCourseItem) {
  const iso = item.access?.expiresAt
  if (item.accessReason !== 'direct-purchase' || !iso || !Number.isFinite(Date.parse(iso)))
    return null
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso))
}

/** A escolha de acompanhar mais tarde não tira o primeiro interesse pessoal da frente. */
export function focoAdulto(home: HomeData) {
  const pessoal = home.propositos?.find((p) => p !== 'acompanhar')
  const criar = pessoal === 'criar'
  const jogo = home.criacao?.state === 'ok' ? home.criacao.value : null
  const avulso = soCompras(home.myCourses) && home.semPlanoConfirmado && !home.vagaParaCrianca
  const agora = home.boasVindas === 'me_and_child_now' && !home.diretorioFalhou
  const fim = home.myCourses.length > 0 && home.myCourses.every(concluido)
  const retomada = cursoEmAndamento(home)
  function mensagem() {
    if (agora && home.vagaParaCrianca)
      return 'Você escolheu começar pelo Kids. Vamos preparar o acesso?'
    if (criar && !avulso)
      return jogo
        ? 'Seu projeto está salvo. Que tal testar uma ideia nova?'
        : 'Um desenho pode virar uma atividade ou a primeira cena de um jogo.'
    if (retomada) return 'Volte à sua aula e escolha uma ideia para experimentar no dia a dia.'
    if (fim && !home.cursosParaPaisFalharam)
      return 'Você concluiu as aulas. Que ideia do curso já fez diferença no seu dia a dia?'
    if (home.myCourses.length > 1) return 'Escolha o assunto que mais combina com o seu momento.'
    return home.myCourses.length === 1
      ? 'Seu curso está aqui. Comece quando quiser e volte no seu ritmo.'
      : null
  }
  const resumo = mensagem()
  return { criar, jogo, avulso: Boolean(avulso), agora, fim, retomada, resumo }
}
