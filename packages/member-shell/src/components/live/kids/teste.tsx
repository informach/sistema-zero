'use client'

import type { LucideIcon } from 'lucide-react'
import { Camera, Check, Headphones, Mic, Play, UserRound, Volume2 } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { recordHeadphones } from '../../../lib/live/device-check'
import {
  Botao,
  type CorDeFuncao,
  desde,
  IconeParar,
  Lembrete,
  Linha,
  Lista,
  Progresso,
} from '../../kids'
import { useDeviceCheck } from '../live-journey'
import type { useLivePreflight } from '../live-preflight'
import { useSalaDoKids } from '../live-room-options'

/** Uma musiquinha de quatro notas, feita no navegador: nenhum arquivo é pedido. */
const NOTAS = [523.25, 659.25, 783.99, 1046.5]

function useMusiquinha() {
  const [tocou, setTocou] = useState(false)
  const som = useRef<AudioContext | null>(null)
  useEffect(() => () => void som.current?.close().catch(() => undefined), [])
  function tocar() {
    try {
      void som.current?.close().catch(() => undefined)
      const contexto = new AudioContext()
      som.current = contexto
      NOTAS.forEach((frequencia, indice) => {
        const inicio = contexto.currentTime + indice * 0.22
        const nota = contexto.createOscillator()
        const volume = contexto.createGain()
        nota.type = 'triangle'
        nota.frequency.value = frequencia
        volume.gain.setValueAtTime(0.0001, inicio)
        volume.gain.exponentialRampToValueAtTime(0.25, inicio + 0.03)
        volume.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.3)
        nota.connect(volume).connect(contexto.destination)
        nota.start(inicio)
        nota.stop(inicio + 0.32)
      })
      setTocou(true)
    } catch {
      setTocou(false)
    }
  }
  return { tocou, tocar }
}

export type TesteDoComputador = ReturnType<typeof useLivePreflight>

function Aparelho({
  icone,
  cor,
  nome,
  frase,
  children,
}: {
  icone: LucideIcon
  cor: CorDeFuncao
  nome: string
  frase: ReactNode
  /** O botão. */
  children: ReactNode
}) {
  return (
    <Linha
      icone={icone}
      cor={cor}
      nome={nome}
      frase={frase}
      lado={children}
      className="p-[calc(var(--fx-vao)*.5)]"
    />
  )
}

/** O rosto de quem vai entrar, num quadro escuro; com a câmera em teste, a imagem dela. */
export function QuadroDaCamera({ teste }: { teste: TesteDoComputador }) {
  const { avatarPhotoUrl } = useSalaDoKids()
  return (
    <div className="relative grid min-h-64 place-content-center justify-items-center gap-3 overflow-hidden rounded-(--fx-raio-carta) bg-(--menu) p-(--fx-vao) text-center text-white md:min-h-88">
      <video
        ref={teste.video}
        autoPlay
        muted
        playsInline
        aria-label="A sua câmera, só para você"
        className={teste.preview ? 'absolute inset-0 size-full object-cover' : 'hidden'}
      />
      {teste.preview ? (
        <p className="absolute inset-x-4 bottom-4 m-0 font-extrabold">
          <span className="rounded-(--fx-raio) bg-(--menu)/85 px-3 py-1">
            Só você está vendo esta imagem.
          </span>
        </p>
      ) : (
        <>
          {avatarPhotoUrl ? (
            <img
              src={avatarPhotoUrl}
              alt="O seu personagem"
              className="size-32 rounded-full bg-white object-cover"
            />
          ) : (
            <span
              aria-hidden
              className="grid size-32 place-items-center rounded-full bg-white text-(--menu)"
            >
              <UserRound className="size-1/2" />
            </span>
          )}
          <h2 className="kz-secao m-0">A câmera está desligada</h2>
          <p className="m-0 font-extrabold">A turma vê o seu personagem.</p>
        </>
      )}
    </div>
  )
}

/**
 * O microfone, a câmera e o som testados aqui mesmo: nada vai para a turma. Até o Explorador o som é
 * uma musiquinha; do Construtor em diante, o lembrete do fone.
 */
export function TestarOComputador({
  teste,
  comFone = false,
}: {
  teste: TesteDoComputador
  /** Dias antes do encontro, o fone é lembrado também até o Explorador. */
  comFone?: boolean
}) {
  const { faixa } = useSalaDoKids()
  const { tocou, tocar } = useMusiquinha()
  const check = useDeviceCheck()
  const crianca = !desde(faixa, 'construtor')
  const ouvindo = teste.level !== null
  const volume = Math.round((teste.level ?? 0) * 100)
  return (
    <div className="flex flex-col gap-[calc(var(--fx-vao)*.5)]">
      <Lista>
        <Aparelho
          icone={Mic}
          cor="verde"
          nome="Microfone"
          frase={
            <>
              {ouvindo ? 'Fale “oi”. A barra mexeu?' : 'Toque em Testar e fale “oi”.'}
              {ouvindo ? (
                <Progresso feito={volume} total={100} rotulo="Volume do microfone" />
              ) : null}
            </>
          }
        >
          {ouvindo ? (
            <Botao
              papel="tirar"
              icone={IconeParar}
              aria-label="Parar o teste do microfone"
              onClick={teste.stop}
            >
              Parar
            </Botao>
          ) : (
            <Botao
              papel="outro"
              icone={Mic}
              disabled={teste.busy}
              aria-label="Testar o microfone"
              onClick={() => void teste.test('audio')}
            >
              Testar
            </Botao>
          )}
        </Aparelho>
        <Aparelho
          icone={Camera}
          cor="azul"
          nome="Câmera"
          frase={crianca ? 'Só com um adulto junto.' : 'Só você vê a imagem do teste.'}
        >
          <Botao
            papel="outro"
            icone={Camera}
            disabled={teste.busy}
            aria-label={teste.preview ? 'Desligar a câmera' : 'Ligar a câmera'}
            onClick={() => (teste.preview ? teste.stop() : void teste.test('video'))}
          >
            {teste.preview ? 'Desligar' : 'Ligar'}
          </Botao>
        </Aparelho>
        {crianca ? (
          <Aparelho
            icone={Volume2}
            cor="roxo"
            nome="Som"
            frase={tocou ? 'Ouviu a musiquinha?' : 'Toque para ouvir uma musiquinha.'}
          >
            <Botao papel="outro" icone={Play} aria-label="Tocar a musiquinha" onClick={tocar}>
              Tocar
            </Botao>
          </Aparelho>
        ) : null}
        {comFone || !crianca ? (
          <Aparelho
            icone={crianca ? Headphones : Volume2}
            cor="laranja"
            nome="Fone de ouvido"
            frase="Assim o som da turma não volta pelo microfone."
          >
            <Botao
              papel={check?.headphones ? 'denovo' : 'outro'}
              icone={Check}
              disabled={check === null}
              aria-pressed={check?.headphones === true}
              onClick={() => recordHeadphones(!check?.headphones)}
            >
              Já separei
            </Botao>
          </Aparelho>
        ) : null}
      </Lista>
      {teste.failed ? (
        <Lembrete icone={teste.failed === 'camera' ? Camera : Mic} urgente>
          {teste.status}
        </Lembrete>
      ) : null}
    </div>
  )
}
