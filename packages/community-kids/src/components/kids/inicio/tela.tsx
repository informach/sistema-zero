import type { AgeBand } from '@sistemazero/core/age-bands'
import { desde } from '@sistemazero/member-shell/components/kids'
import { saudacaoDoInicio } from '@sistemazero/member-shell/lib/zappy-greeting'
import { Check, Play, Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { type DadosDoInicio, missaoFeita, primeiraVez } from '@/lib/inicio'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { NaoAbriu } from '../moldura/nao-abriu'
import { ToolArt } from '../tool-art'
import { AvisoDaFamilia, EncontroDeHoje } from './avisos'
import { MinhasCriacoes } from './criacoes'
import { CursosNovos } from './cursos-novos'
import { PortaQueFala } from './porta-que-fala'
import { Combinados, PrimeiraVez } from './primeira-vez'
import { Retomada, TudoFeito } from './retomada'
import { SeuDia } from './seu-dia'
import {
  OutrosPercursos,
  OutrosTrabalhos,
  ParaRetomar,
  QuerIrAlem,
  TrilhaAgora,
} from './trilha-agora'

/** Embaixo da saudação, do Construtor em diante: para quem volta e para quem acabou de chegar. */
const FRASE: Partial<Record<AgeBand, readonly [voltando: string, chegando: string]>> = {
  construtor: ['Continue seu projeto.', 'Comece um projeto do seu jeito.'],
  inventor: ['Qual parte você vai testar agora?', 'Construa sua primeira versão.'],
  arquiteto: [
    'Retome suas decisões e seus testes.',
    'Veja o que pode construir e comece por uma primeira versão possível.',
  ],
  visionario: ['Seu próximo passo.', 'O que você quer criar ou aprender?'],
  realizador: ['Continue de onde faz sentido para você.', 'O que você quer desenvolver agora?'],
}

/** Os três lugares da Faísca, com a figura de cada um. */
function Portas({ avatar }: { avatar: ReactNode }) {
  return (
    <nav aria-label="Aonde ir" className="kz-portas-inicio grid gap-(--fx-vao) sm:grid-cols-3">
      <PortaQueFala
        lugar="aprender"
        arte={
          <span className="flex items-center gap-2">
            <span className="grid size-11 min-[86rem]:size-13 place-items-center rounded-xl bg-(--kz-amarelo) text-(--sz-ink) max-xl:hidden">
              <Check className="size-6" strokeWidth={3} />
            </span>
            <i className="h-1.5 w-5 rounded-full bg-white/40 max-xl:hidden" />
            <span className="grid size-18 min-[86rem]:size-22 place-items-center rounded-2xl bg-(--sz-action) text-white max-sm:size-16">
              <Play className="size-1/2" fill="currentColor" />
            </span>
            <i className="h-1.5 w-5 rounded-full bg-white/40 max-xl:hidden" />
            <span className="grid size-11 min-[86rem]:size-13 place-items-center rounded-xl bg-white/25 text-white max-xl:hidden">
              <Star className="size-6" fill="currentColor" />
            </span>
          </span>
        }
      />
      <PortaQueFala
        lugar="criar"
        arte={
          <span className="grid grid-cols-2 gap-2.5">
            {(['pinta', 'molda', 'estudio-completo', 'pensa'] as const).map((tool, i) => (
              <span
                key={tool}
                className={cn(
                  'grid size-15 xl:size-18 place-items-center rounded-2xl bg-white max-sm:size-16',
                  i > 1 && 'max-lg:hidden',
                )}
              >
                <ToolArt tool={tool} className="size-3/5" />
              </span>
            ))}
          </span>
        }
      />
      <PortaQueFala
        lugar="espaco"
        arte={
          <span className="block size-32 xl:size-42 overflow-hidden rounded-full border-[6px] border-white bg-white max-lg:size-20 max-lg:border-4 max-sm:size-16">
            {avatar}
          </span>
        }
      />
    </nav>
  )
}

/** O destaque do dia: de onde continuar, por onde começar, o que comemorar ou o que não veio. */
function DestaqueDoDia(props: DadosDoInicio & { tudoFeito: boolean }) {
  const { model, faixa, dia, tudoFeito } = props
  if (primeiraVez(props)) return <PrimeiraVez {...props} />
  if (tudoFeito) return <TudoFeito faixa={faixa} quantas={dia.missoes.length} />
  if (model.cursosFalharam || !model.primary)
    return <NaoAbriu titulo="O seu curso não veio agora" saida="aprender" nivel="h2" />
  return (
    <>
      <Retomada {...props} acao={model.primary} />
      {model.hasReadFailure && !props.criacoesFalharam ? (
        <NaoAbriu titulo="Uma parte não veio agora" nivel="h2" />
      ) : null}
    </>
  )
}

/** O que fica entre o destaque e o fim, na ordem de cada faixa. */
function Miolo(props: DadosDoInicio & { quadroDoDia?: ReactNode }) {
  const { faixa, model, dia, paraRetomar, trilhas } = props
  const criacoes = <MinhasCriacoes {...props} />
  const quadro = props.quadroDoDia ?? <SeuDia faixa={faixa} dia={dia} />
  if (desde(faixa, 'visionario')) {
    // Sem os cursos, o destaque dá lugar ao aviso: o que ele mostraria entra na lista.
    const outros =
      model.cursosFalharam && model.primary
        ? [model.primary, ...model.alternatives]
        : model.alternatives
    return (
      <>
        <ParaRetomar itens={paraRetomar} />
        <OutrosTrabalhos trabalhos={outros} />
        {criacoes}
        <TrilhaAgora faixa={faixa} trilhas={trilhas} />
        <QuerIrAlem faixa={faixa} trilhas={trilhas} />
        <OutrosPercursos trilhas={trilhas} />
      </>
    )
  }
  if (desde(faixa, 'arquiteto'))
    return (
      <>
        <ParaRetomar itens={paraRetomar} />
        {quadro}
        <TrilhaAgora faixa={faixa} trilhas={trilhas} />
        {criacoes}
        <QuerIrAlem faixa={faixa} trilhas={trilhas} />
      </>
    )
  return (
    <>
      {faixa === 'faisca' ? null : quadro}
      {criacoes}
    </>
  )
}

/**
 * O Início das sete faixas: a saudação, a oficina do dia, o destaque com o único botão amarelo, o
 * que está em andamento, as novidades e o aviso da família. O que muda de uma faixa para outra é a
 * ordem do miolo, o tamanho (que vem da régua) e o que o Guia dá a cada idade.
 */
export function Inicio({
  numeros,
  avatar,
  temaDoMes,
  quadroDoDia,
  ...dados
}: DadosDoInicio & {
  numeros?: ReactNode
  avatar?: ReactNode
  temaDoMes?: ReactNode
  quadroDoDia?: ReactNode
}) {
  const { faixa, nome, dia, encontro, cursosNovos, avisoDaFamilia } = dados
  const crianca = !desde(faixa, 'construtor')
  const faisca = faixa === 'faisca'
  const chegando = primeiraVez(dados)
  const saudacao = saudacaoDoInicio(crianca ? 'Oi' : 'Olá', nome)
  // As missões acabaram: o Explorador comemora, e a página não empurra mais tarefa.
  const tudoFeito =
    faixa === 'explorador' && !chegando && dia.missoes.length > 0 && dia.missoes.every(missaoFeita)
  const convite = chegando
    ? 'Escolha por onde começar.'
    : tudoFeito
      ? 'Você fez tudo de hoje!'
      : 'Vamos continuar de onde você parou?'
  return (
    <>
      <AltoDaPagina
        titulo={saudacao.titulo}
        frase={FRASE[faixa]?.[chegando ? 1 : 0]}
        fala={crianca ? [saudacao.texto, convite] : [saudacao.texto]}
        saudacao={saudacao.catalogo}
        numeros={crianca && chegando ? null : numeros}
      />
      {encontro ? <EncontroDeHoje faixa={faixa} encontro={encontro} /> : null}
      <DestaqueDoDia {...dados} tudoFeito={tudoFeito} />
      {faisca ? <Portas avatar={avatar} /> : null}
      {faisca && chegando ? <Combinados /> : null}
      {faisca && !chegando ? <CursosNovos faixa={faixa} courses={cursosNovos} /> : null}
      {chegando ? null : <Miolo {...dados} quadroDoDia={quadroDoDia} />}
      {faixa === 'arquiteto' ? (
        <p className="kz-apoio lg:hidden">
          Para criar no Estúdio, no Molda e no Pinta, o computador dá mais espaço. No tablet dá para
          continuar aulas, revisar e testar.
        </p>
      ) : null}
      {faisca || (crianca && (chegando || tudoFeito)) ? null : (
        <CursosNovos faixa={faixa} courses={cursosNovos} />
      )}
      {temaDoMes}
      {avisoDaFamilia ? <AvisoDaFamilia faixa={faixa} /> : null}
    </>
  )
}
