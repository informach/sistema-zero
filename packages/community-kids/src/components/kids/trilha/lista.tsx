import type { LearnerTrackItemView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { Desenho, desde, Selo } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ChevronRight, Lock, Play, RotateCcw } from 'lucide-react'
import { itemHref, itemStatus, nextItem } from '@/lib/band-tracks'
import { fromTrack } from '@/lib/course-return'
import { contaDaEtapa } from '@/lib/etapa'
import { faltaNaUnidade } from '@/lib/track-chest'
import { useFaixa } from '../moldura/faixa'
import { PedagogicalDifficultyBadges } from '../pedagogical-difficulty-badges'
import { BauDaUnidade } from './bau'
import { EtapaQueAbre } from './etapa'
import { SeloDaEtapa } from './selo-da-etapa'
import { TituloDaUnidade } from './unidade'
import { UnitAnimationThumb } from './unit-animation'

/** A trilha em lista: cada unidade com as etapas, uma por linha, e o baú no fim. */
export function ListaDaTrilha({
  track,
  nivelPara,
  readOnly,
}: {
  track: LearnerTrackView
  nivelPara: LearnerTrackView['ageBand']
  readOnly: boolean
}) {
  const unidades = track.units ?? []
  const atual = nextItem(track)
  // Um botão amarelo por tela: com um baú esperando, é o de abrir.
  const comBau = !readOnly && unidades.some((unidade) => unidade.chest?.state === 'pronto')
  const linhas = (itens: readonly LearnerTrackItemView[]) =>
    itens.map((item) => (
      <EtapaNaLista
        key={`${item.kind}:${item.id}`}
        item={item}
        href={itemHref(item, fromTrack(track.id))}
        agora={item === atual}
        amarelo={item === atual && !comBau}
        nivelPara={nivelPara}
      />
    ))
  if (unidades.length === 0)
    return (
      <ol aria-label="Etapas da trilha" className="kz-etapas">
        {linhas(track.items)}
      </ol>
    )
  return unidades.map((unidade, ordem) => (
    <section
      key={unidade.id}
      aria-labelledby={`unidade-${unidade.id}`}
      className="flex flex-col gap-[calc(var(--fx-vao)*0.55)]"
    >
      <TituloDaUnidade
        unidade={unidade}
        ordem={ordem}
        total={unidades.length}
        figura={<UnitAnimationThumb animation={unidade.animation} className="size-20" />}
      />
      <ol aria-label={`Etapas de ${unidade.title}`} className="kz-etapas">
        {linhas(track.items.slice(unidade.start, unidade.start + unidade.count))}
        <li className="kz-carta kz-carta--cheia kz-etapa-linha">
          <BauDaUnidade
            alvo={{
              trackId: track.id,
              trackName: track.name,
              unitId: unidade.id,
              unitTitle: unidade.title,
              last: ordem === unidades.length - 1,
            }}
            chest={unidade.chest}
            readOnly={readOnly}
            falta={faltaNaUnidade(track, unidade)}
          />
        </li>
      </ol>
    </section>
  ))
}

/**
 * Uma etapa na lista. Até o Inventor, o nome e o botão; o Arquiteto lê a frase e o estado; o
 * Visionário e o Realizador, também o andamento e o nível por assunto.
 */
function EtapaNaLista({
  item,
  href,
  agora,
  amarelo,
  nivelPara,
}: {
  item: LearnerTrackItemView
  href: string | null
  agora: boolean
  amarelo: boolean
  nivelPara: LearnerTrackView['ageBand']
}) {
  const faixa = useFaixa() ?? 'construtor'
  const adulta = desde(faixa, 'visionario')
  const arquiteto = faixa === 'arquiteto'
  const { line, action } = itemStatus(item)
  const conta = contaDaEtapa(item)
  const estado = item.done
    ? 'Concluído'
    : item.kind === 'course'
      ? conta
      : item.kind === 'library'
        ? 'Atividades'
        : 'Atividade'
  const frases = arquiteto
    ? [item.subtitle ?? line]
    : adulta
      ? [item.subtitle, line]
      : item.kind === 'library'
        ? [line]
        : []
  const nome = (
    <h3 className="kz-nome">
      {agora || !arquiteto ? (
        item.title
      ) : (
        // No Arquiteto a linha inteira abre a etapa.
        <EtapaQueAbre
          item={item}
          href={href}
          nivelPara={nivelPara}
          className="kz-etapa-linha__toda"
        >
          {item.title}
        </EtapaQueAbre>
      )}
    </h3>
  )
  return (
    <li className="kz-carta kz-carta--cheia kz-etapa-linha">
      <SeloDaEtapa item={item} agora={agora} lugar="lista" />
      <div className="kz-etapa-linha__texto">
        {adulta && agora ? <b className="text-(--sz-action)">Próxima sugestão</b> : null}
        {nome}
        {frases.map((frase) =>
          frase ? (
            <p key={frase} className="kz-apoio kz-etapa-linha__frase">
              {frase}
            </p>
          ) : null,
        )}
        {adulta ? (
          <PedagogicalDifficultyBadges
            classifications={item.pedagogicalClassifications}
            ageBand={nivelPara}
          />
        ) : null}
      </div>
      {desde(faixa, 'construtor') ? null : <ZappyOuvirButton textos={[item.title]} compacto />}
      {!href ? (
        arquiteto && !agora ? (
          <Selo icone={Lock}>Ainda fechada</Selo>
        ) : (
          <EtapaQueAbre
            item={item}
            href={null}
            agora={agora}
            nivelPara={nivelPara}
            botao={{ papel: 'outro', icone: Lock }}
          >
            Ainda fechada
          </EtapaQueAbre>
        )
      ) : agora || !arquiteto ? (
        <EtapaQueAbre
          item={item}
          href={href}
          agora={agora}
          nivelPara={nivelPara}
          botao={{ papel: amarelo ? 'seguir' : 'outro', icone: item.done ? RotateCcw : Play }}
        >
          {action}
        </EtapaQueAbre>
      ) : (
        <>
          {estado ? <Selo tipo={item.done ? 'feito' : 'neutro'}>{estado}</Selo> : null}
          <Desenho icone={ChevronRight} traco={3} />
        </>
      )}
    </li>
  )
}
