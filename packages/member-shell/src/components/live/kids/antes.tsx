'use client'

import { type LiveRoomView, liveRecordingPolicyOf } from '@sistemazero/core/live'
import { ArrowRight, CircleCheck, DoorOpen, Laptop, MapPin, Monitor, Video } from 'lucide-react'
import { devicesPassed } from '../../../lib/live/device-check'
import { liveRoomIsOnsite } from '../../../lib/live/onsite'
import { countdown, friendlyDay, friendlyWhen, liveHour } from '../../../lib/live/schedule'
import { Botao, Destaque, desde, Lembrete, Linha, Lista, Recado, TituloDaParte } from '../../kids'
import { useDeviceCheck } from '../live-journey'
import { useLivePreflight } from '../live-preflight'
import { useSalaDoKids } from '../live-room-options'
import { calledBy, doorCopy, presentLabel, teacherNameOf } from '../sala'
import type { PropsDaPorta } from '../telas-da-sala'
import { useDaParaMostrarATela } from './preparar'
import { QuadroDaCamera, TestarOComputador } from './teste'

/** Antes do dia: quanto falta, quem vai estar lá e o que preparar. Nada do conteúdo é antecipado. */
export function Marcado({ room, teacherName }: { room: LiveRoomView; teacherName: string | null }) {
  const { faixa, Rosto } = useSalaDoKids()
  const zone = room.cohort.timeZone
  const start = room.occurrence?.startsAt ?? room.session.startsAt
  const gravacao = liveRecordingPolicyOf(room.cohort)
  const dias = gravacao?.retentionDays ?? 0
  return (
    <>
      <Destaque
        id="encontro-marcado"
        cor="teal"
        pose="happy"
        ouvir={
          desde(faixa, 'construtor')
            ? null
            : ['Este é o seu próximo encontro. A sala abre 15 minutos antes.']
        }
        sobre={countdown(start, zone) ?? 'Falta pouco'}
        titulo={friendlyWhen(start, zone)}
      >
        <p className="m-0">
          {teacherName
            ? `Você cria junto com ${teacherName} e a turma.`
            : 'Você cria junto com a turma.'}{' '}
          A sala abre 15 minutos antes.
        </p>
      </Destaque>
      <Lista>
        <Linha
          figura={<Rosto nome={teacherName} />}
          nome="Quem vai estar lá"
          frase={
            teacherName
              ? `${teacherName} conduz o encontro com uma turma de até ${room.cohort.capacity} crianças. Cada um cria no próprio projeto, e ${teacherName} acompanha o de cada um.`
              : `A turma tem até ${room.cohort.capacity} crianças. Cada um cria no próprio projeto, com alguém da equipe acompanhando.`
          }
        />
        {gravacao ? (
          <Linha
            icone={Video}
            cor="roxo"
            nome="Este encontro pode ser gravado"
            frase={`Se todas as famílias da turma autorizarem, o encontro fica gravado para a turma rever por ${dias} ${dias === 1 ? 'dia' : 'dias'}. A gravação é só da turma e não aparece em nenhum outro lugar.`}
          />
        ) : null}
        {liveRoomIsOnsite(room) ? (
          <Linha
            icone={MapPin}
            cor="laranja"
            nome="Encontro presencial"
            frase="Este encontro acontece no mesmo lugar, com a turma junta. Não tem transmissão, câmera nem microfone, e não fica gravado. O projeto de cada um é guardado aqui, como sempre."
          />
        ) : null}
      </Lista>
      {liveRoomIsOnsite(room) ? null : <ParaODia />}
    </>
  )
}

/** O teste do computador, dias antes: o que já passou neste aparelho fica lembrado. */
function ParaODia() {
  const { faixa } = useSalaDoKids()
  const teste = useLivePreflight()
  const check = useDeviceCheck()
  const mostraATela = useDaParaMostrarATela()
  const falta = check
    ? [
        devicesPassed(check) ? null : 'testar a câmera e o microfone',
        check.headphones ? null : 'separar o fone',
      ].filter(Boolean)
    : null
  return (
    <section aria-labelledby="para-o-dia" className="flex flex-col gap-[calc(var(--fx-vao)*.6)]">
      <TituloDaParte
        id="para-o-dia"
        ouvir={
          desde(faixa, 'construtor')
            ? null
            : ['Dá para deixar tudo pronto hoje. Nada do teste vai para a turma.']
        }
      >
        Para o dia chegar tranquilo
      </TituloDaParte>
      <p className="kz-apoio m-0">
        Dá para deixar tudo pronto hoje. Nada do teste vai para a turma.
      </p>
      <div className="grid items-start gap-(--fx-vao) lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <QuadroDaCamera teste={teste} />
        <TestarOComputador teste={teste} comFone />
      </div>
      {mostraATela === false ? (
        <Lembrete icone={Laptop}>
          Para criar junto com a turma, entre por um computador com o Chrome ou o Edge.
        </Lembrete>
      ) : null}
      {falta ? (
        <Lembrete icone={CircleCheck} tom={falta.length ? 'mudou' : 'feito'}>
          {falta.length
            ? `Quase tudo pronto. Só falta ${falta.join(' e ')}.`
            : 'Tudo pronto. No dia, é só entrar.'}
        </Lembrete>
      ) : null}
    </section>
  )
}

/** A recepção do encontro presencial. O outro encontro tem a tela de preparar o computador. */
export function Porta({ room, teacherName, takeover, busy, onJoin }: PropsDaPorta) {
  const { title, text, canJoin } = doorCopy(room, teacherName, takeover, true)
  const colegas = presentLabel(room.presentCount, false)
  return (
    <Recado
      pose="happy"
      titulo={title}
      ouvir={null}
      acoes={
        canJoin ? (
          <Botao
            papel="seguir"
            icone={takeover ? Monitor : DoorOpen}
            disabled={busy}
            data-live-target="room-join"
            onClick={onJoin}
          >
            {takeover ? 'Continuar aqui' : 'Entrar na sala'}
          </Botao>
        ) : null
      }
    >
      {text}
      {colegas ? ` ${colegas}.` : ''}
    </Recado>
  )
}

/** Já na recepção, antes do horário: o que acontece agora, em uma frase. */
export function Recepcao({ room, admitted }: { room: LiveRoomView; admitted: boolean }) {
  const self = room.occurrence?.participants.find((item) => item.learnerId === room.actorId)
  const start = room.occurrence?.startsAt ?? room.session.startsAt
  const hour = liveHour(new Date(start), room.cohort.timeZone)
  const colegas = presentLabel(room.presentCount, false)
  const saiu = self?.admission === 'removed'
  return (
    <div role="status">
      <Recado
        daPagina
        pose={saiu ? 'thinking' : 'happy'}
        ouvir={null}
        titulo={
          saiu
            ? 'Sua participação foi encerrada'
            : admitted
              ? 'Você já está na sala!'
              : 'Você está na recepção'
        }
      >
        {saiu
          ? 'Para voltar, quem conduz a turma precisa liberar sua entrada.'
          : admitted
            ? `O encontro começa às ${hour}. A turma aparece aqui.`
            : `${calledBy(teacherNameOf(room))} O encontro começa às ${hour}.`}
        {colegas && !saiu ? ` ${colegas}.` : ''}
      </Recado>
    </div>
  )
}

export function Encerrado({ room }: { room: LiveRoomView }) {
  return (
    <Recado
      daPagina
      titulo="O prazo deste encontro terminou"
      ouvir={['O prazo deste encontro terminou.', 'Suas criações continuam guardadas em Criar.']}
      acoes={
        <Botao como="a" href="/criar" papel="seguir" icone={ArrowRight}>
          Ir para Criar
        </Botao>
      }
    >
      Dava para rever e continuar até {friendlyDay(room.access.endsAt, room.cohort.timeZone)}. Suas
      criações continuam guardadas em Criar.
    </Recado>
  )
}
