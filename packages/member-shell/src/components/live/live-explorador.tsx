'use client'

import {
  ArrowLeft,
  Blocks,
  Camera,
  HandHeart,
  Mic,
  Play,
  Square,
  UserRound,
  Video,
  Volume2,
} from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  BotaoDoExplorador,
  type CorDoExplorador,
  LadrilhoDaCor,
} from '../cosmetics/explorador/pecas'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { useLivePreflight } from './live-preflight'

const TITULO = 'Tudo pronto para entrar?'
const ADULTO = 'Chame um adulto para ficar por perto no começo.'
const BARRAS = [0.15, 0.35, 0.55, 0.35, 0.15]
/** Uma musiquinha de quatro notas, feita no navegador: nenhum arquivo é pedido. */
const NOTAS = [523.25, 659.25, 783.99, 1046.5]

/**
 * Antes de entrar na oficina, no Explorador (prancha OficinaPreparar): o microfone, a câmera e o som
 * testados aqui mesmo, sem nada ir para a turma. A câmera começa desligada e a criança entra com os
 * dois desligados, como sempre. Entrar não depende do teste.
 */
export function PrepararOficina({
  avatarPhotoUrl,
  encontro,
  aviso,
  erro,
  ocupado,
  rotulo,
  onEntrar,
}: {
  avatarPhotoUrl: string | null
  encontro: string
  /** A oficina aberta em outro computador. */
  aviso: string | null
  erro: string | null
  ocupado: boolean
  rotulo: string
  onEntrar: () => void
}) {
  const teste = useLivePreflight()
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
  const ouvindo = teste.level !== null
  return (
    <div
      data-live-preparar
      className="flex flex-col gap-7 rounded-[2.25rem] bg-[#121a30] p-5 text-white md:p-9"
    >
      <header className="flex flex-wrap items-center gap-4">
        {/* Navegação completa: a câmera só é liberada pelos cabeçalhos desta rota. */}
        <a
          href="/oficinas"
          aria-label="Voltar para as oficinas"
          className="grid size-13 shrink-0 place-items-center rounded-[1.0625rem] bg-white text-[#0f1a33]"
        >
          <ArrowLeft className="size-7" strokeWidth={3} aria-hidden />
        </a>
        <h1 className="sz-display m-0 min-w-0 flex-1 text-3xl md:text-[2.625rem]">{TITULO}</h1>
        <ZappyOuvirButton
          textos={[TITULO, 'Teste o microfone e o som. A câmera começa desligada.', ADULTO]}
          compacto
          className="fx-ouvir shrink-0"
        />
      </header>
      <p className="-mt-4 m-0 font-extrabold text-lg text-white/85">{encontro}</p>
      {aviso ? (
        <p role="status" className="m-0 rounded-2xl bg-white/12 p-4 font-extrabold text-lg">
          {aviso}
        </p>
      ) : null}
      {erro ? (
        <p role="alert" className="m-0 rounded-2xl bg-[#ffe1ea] p-4 font-extrabold text-[#6b0f36]">
          {erro}
        </p>
      ) : null}
      <div className="grid flex-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,32.5rem)] lg:gap-9">
        <div className="relative grid min-h-64 place-items-center overflow-hidden rounded-[2rem] bg-[#1b2540] p-6 pb-20 md:min-h-96 lg:min-h-[37.5rem]">
          <video
            ref={teste.video}
            autoPlay
            muted
            playsInline
            aria-label="A sua câmera, só para você"
            className={teste.preview ? 'absolute inset-0 size-full object-cover' : 'hidden'}
          />
          {teste.preview ? null : avatarPhotoUrl ? (
            <img
              src={avatarPhotoUrl}
              alt="O seu personagem"
              className="size-36 rounded-full bg-white object-cover shadow-[0_0_0_10px_#ffc02e] md:size-70"
            />
          ) : (
            <span
              aria-hidden
              className="grid size-36 place-items-center rounded-full bg-white text-[#0f1a33] shadow-[0_0_0_10px_#ffc02e] md:size-70"
            >
              <UserRound className="size-1/2" />
            </span>
          )}
          <p className="absolute inset-x-4 bottom-5 m-0 text-center font-black text-lg">
            <span className="rounded-xl bg-[#1b2540]/85 px-3 py-1">
              {teste.preview
                ? 'Só você está vendo esta imagem.'
                : 'A câmera está desligada. Aparece o seu personagem.'}
            </span>
          </p>
        </div>
        <section
          aria-label="Testar o computador"
          className="flex flex-col gap-4 rounded-[2rem] bg-white p-5 text-[#0f1a33] md:p-7"
        >
          <Linha
            icone={Mic}
            cor="verde"
            titulo="Microfone"
            frase={ouvindo ? 'Fale “oi”. A barra mexeu?' : 'Toque em Testar e fale “oi”.'}
          >
            {ouvindo ? (
              <span className="flex items-center gap-3">
                <span
                  role="meter"
                  aria-label="Volume do microfone"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round((teste.level ?? 0) * 100)}
                  className="flex h-10 items-end gap-1.5"
                >
                  {BARRAS.map((base, indice) => (
                    <span
                      // Cinco barras fixas.
                      // biome-ignore lint/suspicious/noArrayIndexKey: ver acima
                      key={indice}
                      aria-hidden
                      className="w-2 rounded-full bg-[#2fbf71]"
                      style={{ height: `${Math.min(100, 15 + (teste.level ?? 0) * 170 * base)}%` }}
                    />
                  ))}
                </span>
                <Parar onClick={teste.stop} rotulo="Parar o teste do microfone" />
              </span>
            ) : (
              <BotaoDoExplorador
                icone={Mic}
                disabled={teste.busy}
                aria-label="Testar o microfone"
                onClick={() => void teste.test('audio')}
              >
                Testar
              </BotaoDoExplorador>
            )}
          </Linha>
          <Linha icone={Camera} cor="cinza" titulo="Câmera" frase="Só com um adulto junto">
            <BotaoDoExplorador
              icone={Camera}
              disabled={teste.busy}
              aria-label={teste.preview ? 'Desligar a câmera' : 'Ligar a câmera'}
              onClick={() => (teste.preview ? teste.stop() : void teste.test('video'))}
            >
              {teste.preview ? 'Desligar' : 'Ligar'}
            </BotaoDoExplorador>
          </Linha>
          <Linha
            icone={Volume2}
            cor="azul"
            titulo="Som"
            frase={tocou ? 'Ouviu a musiquinha?' : 'Toque para ouvir uma musiquinha.'}
          >
            <BotaoDoExplorador icone={Play} aria-label="Tocar a musiquinha" onClick={tocar}>
              Tocar
            </BotaoDoExplorador>
          </Linha>
          {teste.failed ? (
            <p role="alert" className="m-0 rounded-2xl bg-[#fff3c4] p-4 font-extrabold">
              {teste.status}
            </p>
          ) : null}
          <p className="m-0 flex items-center gap-3 rounded-[1.125rem] bg-[#fbe6ef] px-4 py-3.5 font-black text-lg leading-snug">
            <HandHeart className="size-7 shrink-0" strokeWidth={2.6} aria-hidden />
            {ADULTO}
          </p>
          <BotaoDoExplorador
            cor="amarelo"
            icone={Video}
            disabled={ocupado}
            data-live-target="room-join"
            className="fx-botao--g w-full"
            onClick={() => {
              teste.stop()
              onEntrar()
            }}
          >
            {rotulo}
          </BotaoDoExplorador>
        </section>
      </div>
    </div>
  )
}

function Linha({
  icone,
  cor,
  titulo,
  frase,
  children,
}: {
  icone: typeof Mic
  cor: CorDoExplorador
  titulo: string
  frase: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl p-3 shadow-[0_0_0_2px_#d6deea] md:p-4">
      <LadrilhoDaCor icone={icone} cor={cor} className="size-13" />
      <div className="min-w-0 flex-1 basis-32">
        <h2 className="sz-display m-0 text-[1.375rem] leading-tight">{titulo}</h2>
        <p className="m-0 font-extrabold text-[#46536e]">{frase}</p>
      </div>
      {children}
    </div>
  )
}

function Parar({ onClick, rotulo }: { onClick: () => void; rotulo: string }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      onClick={onClick}
      className="grid size-12 place-items-center rounded-2xl bg-[#eff3f9]"
    >
      <Square className="size-5" strokeWidth={3} aria-hidden />
    </button>
  )
}

const irPara = (seletor: string) =>
  document.querySelector(seletor)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

const GRAVACAO = {
  pronta: 'Dá para ver o encontro de novo.',
  chegando: 'A gravação ainda está ficando pronta.',
  sem: 'Este encontro ficou sem gravação. A aula continua aqui.',
  presencial: 'A turma estava junta, sem gravação. A aula continua aqui.',
} as const

/** O encontro que já aconteceu (prancha OficinaGravacao): ver de novo e abrir o jogo do dia. */
export function FimDaOficina({
  teacherName,
  quando,
  ate,
  gravacao,
}: {
  teacherName: string | null
  quando: string
  ate: string
  gravacao: keyof typeof GRAVACAO
}) {
  const frase = GRAVACAO[gravacao]
  return (
    <section
      aria-labelledby="fim-da-oficina"
      className="fx-carta flex flex-wrap items-center gap-x-5 gap-y-4 px-5 py-5 md:px-6"
    >
      <LadrilhoDaCor icone={Video} cor="rosa" className="size-16 md:size-19" />
      <div className="min-w-0 flex-1 basis-60">
        <h2
          id="fim-da-oficina"
          className="sz-display m-0 text-2xl leading-tight md:text-[1.625rem]"
        >
          {teacherName ? `Com ${teacherName}` : 'O encontro terminou'}
        </h2>
        <p className="m-0 font-extrabold text-lg">
          {quando}. {frase}
        </p>
        <p className="m-0 font-bold text-(--sz-ink-muted)">Fica aberto até {ate}.</p>
      </div>
      <ZappyOuvirButton textos={[frase]} compacto className="fx-ouvir shrink-0" />
      <div className="flex flex-wrap gap-3">
        {gravacao === 'pronta' ? (
          <BotaoDoExplorador cor="amarelo" icone={Play} onClick={() => irPara('.sz-lesson-stage')}>
            Ver de novo
          </BotaoDoExplorador>
        ) : null}
        <BotaoDoExplorador
          cor="azul"
          icone={Blocks}
          onClick={() => irPara('.sz-lesson-section-head')}
        >
          Abrir o jogo do encontro
        </BotaoDoExplorador>
      </div>
    </section>
  )
}
