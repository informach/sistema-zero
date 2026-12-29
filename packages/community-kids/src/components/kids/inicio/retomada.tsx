import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import {
  Botao,
  Destaque,
  desde,
  Estrelas,
  Nota,
  Partes,
  Progresso,
  Recolhivel,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import { Sparkles, Target } from 'lucide-react'
import Link from '@/components/kids/learning-link'
import { estrelasDoCurso } from '@/lib/faisca-stars'
import type { HomeAction } from '@/lib/home-model'
import { aulaDoCurso, type DadosDoInicio } from '@/lib/inicio'
import { brilho, casas, cenaComposta } from '../faisca/cena-art'
import { arteDaFamilia } from '../moldura/familia'
import { HipoteseEmAberto } from './hipotese-em-aberto'

type DaRetomada = Pick<DadosDoInicio, 'faixa' | 'model' | 'aula' | 'viewerId'>

/** O que continuar ainda não tem capa: a cena da praia, até o Inventor. */
const praia = () =>
  cenaComposta({
    fundo: 'praia',
    extras: casas(820, 1060, 470) + brilho(1000, 410),
    pecas: [
      { id: 'estrela', x: 1000, y: 410, escala: 1.3 },
      { id: 'gato', x: 600, y: 440, escala: 1.9 },
    ],
  })

/** O que as estrelas do curso querem dizer, em palavras (as apagadas são para ganhar). */
export function textoDasEstrelas(acesas: number, total = 3): string {
  if (acesas <= 0) return `${total} estrelas para ganhar`
  if (acesas >= total) return 'Todas as estrelas!'
  const falta = total - acesas
  return falta === 1 ? 'Falta 1 estrela' : `Faltam ${falta} estrelas`
}

/** A linha de cima do destaque: o que é e em que ponto está. */
function sobreO(acao: HomeAction, faixa: DadosDoInicio['faixa']): string {
  const posicao = aulaDoCurso(acao)
  if (acao.kind === 'course') return posicao ? `Curso · aula ${posicao}` : 'Curso'
  if (acao.kind === 'creation') return 'Sua criação'
  if (acao.kind === 'activity') return 'Atividade'
  return desde(faixa, 'construtor') ? 'Proposta' : 'Para você'
}

/** Sem nada começado, do Visionário em diante a linha de cima convida em vez de dizer onde parou. */
const CONVITE = {
  return: 'Escolha seu próximo passo',
  review: 'O que você quer experimentar agora?',
  unavailable: 'Escolha por onde seguir',
} as const

function acaoDo({ model, faixa }: DaRetomada, acao: HomeAction, estrelas: number | null): string {
  if (acao.href === '/criar#acervo') return 'Ver acervo'
  if (estrelas === 3) return 'Rever'
  if (model.state === 'resume') return faixa === 'inventor' ? 'Continuar o teste' : 'Continuar'
  if (acao.kind === 'tool') return 'Começar a criar'
  if (model.state === 'review' && acao.kind === 'track') return 'Rever a trilha'
  return desde(faixa, 'visionario') ? 'Conhecer a proposta' : 'Começar'
}

/** De onde a pessoa parou, com o único botão amarelo da página. */
export function Retomada(props: DaRetomada & { acao: HomeAction }) {
  const { faixa, model, aula, viewerId, acao } = props
  const crianca = !desde(faixa, 'explorador')
  const jovem = desde(faixa, 'arquiteto')
  const adulto = desde(faixa, 'visionario')
  const retomando = model.state === 'resume'
  const estrelas =
    crianca && acao.progress
      ? estrelasDoCurso(acao.progress.completedLessons, acao.progress.totalLessons)
      : null
  // Só o Arquiteto abre pelo nome da aula; nas outras faixas o nome grande é o do curso.
  const daAula = faixa === 'arquiteto' && aula.aula ? aula.aula : null
  const sobre = crianca
    ? retomando
      ? 'Vamos continuar?'
      : 'O que vamos fazer agora?'
    : faixa === 'explorador'
      ? retomando
        ? 'Você parou bem aqui!'
        : 'Vamos começar?'
      : faixa === 'arquiteto'
        ? null
        : adulto && model.state in CONVITE
          ? CONVITE[model.state as keyof typeof CONVITE]
          : sobreO(acao, faixa)
  const posicao = aulaDoCurso(acao)
  const agora = aula.partes.find((parte) => parte.estado === 'agora')
  // O nome de uma criação é da criança, e não vai ao serviço de voz.
  const nome = acao.kind === 'creation' ? 'Sua criação está esperando você.' : `${acao.title}.`
  const feitas = aula.partes.filter((parte) => parte.estado === 'feito').length
  return (
    <Destaque
      lugar="inicio"
      id="inicio-retomar"
      className={crianca && retomando ? 'kz-retomar-faisca' : undefined}
      pose="speaking"
      sobre={sobre}
      ouvir={
        desde(faixa, 'construtor')
          ? null
          : [
              sobre ?? '',
              nome,
              agora ? agora.titulo : '',
              estrelas === null ? '' : textoDasEstrelas(estrelas),
            ]
      }
      placas={
        faixa === 'explorador' ? (
          <Selo>{sobreO(acao, faixa)}</Selo>
        ) : faixa === 'arquiteto' ? (
          <>
            <Selo tipo="lembrete">
              {daAula ? acao.title : acao.kind === 'course' ? 'Curso' : sobreO(acao, faixa)}
            </Selo>
            {posicao ? <Selo>Aula {posicao}</Selo> : null}
          </>
        ) : null
      }
      titulo={daAula ?? acao.title}
      arte={acao.coverImageUrl ?? (jovem ? null : praia())}
      acoes={
        <>
          <Botao papel="seguir" grande como={Link} href={acao.href} prefetch={false}>
            {acaoDo(props, acao, estrelas)}
          </Botao>
          {faixa === 'arquiteto' && acao.kind === 'course' ? (
            <Botao
              papel="outro"
              icone={null}
              como={Link}
              href={acao.href.replace(/\/aulas\/.*$/, '')}
              prefetch={false}
            >
              Ver o curso
            </Botao>
          ) : null}
          {adulto && retomando ? (
            <Recolhivel titulo="Relembrar por onde continuar">
              <p>
                Reabra {acao.title}. Consulte o exemplo ou o registro da etapa e escolha uma próxima
                ação. Você pode pedir ajuda.
              </p>
            </Recolhivel>
          ) : null}
          {estrelas !== null ? (
            <span className="kz-linha">
              <Estrelas acesas={estrelas} />
              <b>{textoDasEstrelas(estrelas)}</b>
            </span>
          ) : null}
        </>
      }
    >
      {adulto && model.completedTrack ? (
        <p>
          Você concluiu a trilha {model.completedTrack.name}. Pode rever suas escolhas ou
          experimentar outra proposta.
        </p>
      ) : null}
      {faixa === 'inventor' ? <HipoteseEmAberto viewerId={viewerId} /> : null}
      {crianca ? null : jovem ? (
        <>
          {aula.partes.length ? (
            <Progresso
              feito={feitas}
              total={aula.partes.length}
              rotulo="Partes da aula"
              conta={`${feitas} de ${aula.partes.length} partes`}
            />
          ) : null}
          {aula.proxima ? (
            <Nota icone={Target} cor="azul">
              <b>Próxima parte: {aula.proxima.titulo}.</b> {aula.proxima.objetivo}
            </Nota>
          ) : null}
        </>
      ) : (
        <Partes partes={aula.partes} />
      )}
      {crianca || aula.partes.length ? null : (
        <p>
          {acao.description ?? (adulto ? kidsPlatformPresentation(faixa).startDescription : null)}
        </p>
      )}
    </Destaque>
  )
}

/** As missões de hoje acabaram: criar do jeito dela ou parar. Parar também é uma boa escolha. */
export function TudoFeito({ faixa, quantas }: Pick<DadosDoInicio, 'faixa'> & { quantas: number }) {
  const frase = 'Agora você escolhe: criar do seu jeito ou parar por aqui.'
  return (
    <Destaque
      lugar="inicio"
      id="inicio-tudo-feito"
      cor="verde"
      pose="celebrating"
      sobre="O fogo está aceso!"
      ouvir={['O fogo está aceso!', 'Você fez tudo de hoje!', frase]}
      placas={
        <Selo>
          Missões de hoje: {quantas} de {quantas}
        </Selo>
      }
      titulo="Você fez tudo de hoje!"
      arte={arteDaFamilia('brincar', faixa)}
      acoes={
        <Botao papel="seguir" grande icone={Sparkles} como={Link} href="/criar" prefetch={false}>
          Criar do meu jeito
        </Botao>
      }
    >
      <p>{frase}</p>
    </Destaque>
  )
}
