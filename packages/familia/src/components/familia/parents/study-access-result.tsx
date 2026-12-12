'use client'

import { CheckCircle2, Copy } from 'lucide-react'
import { useState } from 'react'
import { useKidsOrigin } from './kids-origin'

/** Os botões dentro do cartão azul do código: o branco cheio e o de vidro, em pílula de 44px. */
const INVERSE =
  'bg-white text-(--acao-texto) inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 font-bold text-sm'
const GLASS =
  'bg-white/15 text-primary-foreground inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full px-5 font-bold text-sm disabled:opacity-60'

/** Só uma origem http(s) de verdade vira endereço para mostrar e copiar. */
function kidsAddress(origin: string | null): string {
  if (!origin) return ''
  try {
    const url = new URL(origin)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.origin : ''
  } catch {
    return ''
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/**
 * O código para o aparelho da criança, com o endereço do Sistema Zero Kids deste ambiente (a
 * `KIDS_COMMUNITY_URL` do layout de "Minha família"): a criança digita o código no Kids, nunca no
 * Família, e staging e produção têm endereços diferentes. Sem a origem configurada, o endereço sai
 * da tela e o texto fala só do Kids.
 */
export function AccessCodeResult({
  name,
  code,
  expired,
  busy,
  checkedWithoutEntry,
  onCheck,
  onCopyFailed,
}: {
  name: string
  code: string
  expired: boolean
  busy: boolean
  checkedWithoutEntry: boolean
  onCheck: () => void
  onCopyFailed: () => void
}) {
  const origin = kidsAddress(useKidsOrigin())
  const [copied, setCopied] = useState<'code' | 'address' | null>(null)
  // O que aparece na caixa: sem o "https://", que a criança não precisa digitar.
  const address = origin.replace(/^https?:\/\//, '')
  async function copy(kind: 'code' | 'address') {
    if (await copyText(kind === 'code' ? code : origin)) setCopied(kind)
    else onCopyFailed()
  }
  return (
    <div
      role="status"
      className="bg-primary text-primary-foreground flex flex-col gap-4 rounded-2xl p-6"
    >
      <h3 className="text-primary-foreground/85 font-extrabold text-xs uppercase tracking-[0.12em]">
        {expired ? 'Esse código venceu' : `Código para ${name}`}
      </h3>
      {!expired ? (
        <>
          {/* Realizador (12/12/2026): uma caixa por letra, fácil de ditar. O campo de texto fica
              para copiar e para o leitor de tela (os testes e o e2e do Kids leem por ele). */}
          <div aria-hidden="true" className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {[...code].map((char, index) =>
              char === '-' ? (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da letra.
                  key={`hifen-${index}`}
                  className="mx-0.5 font-extrabold text-2xl"
                >
                  –
                </span>
              ) : (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da letra.
                  key={`letra-${index}`}
                  className="grid h-14 w-10 place-items-center rounded-[0.6rem] bg-white font-extrabold font-mono text-(--sz-community-ink) text-[1.75rem] sm:h-16 sm:w-12"
                >
                  {char}
                </span>
              ),
            )}
          </div>
          <input
            aria-label="Código para copiar"
            readOnly
            value={code}
            className="sr-only"
            onFocus={(event) => event.target.select()}
          />
          <button type="button" className={INVERSE} onClick={() => void copy('code')}>
            <Copy className="size-4" aria-hidden="true" />
            {copied === 'code' ? 'Copiado' : 'Copiar'}
          </button>
          <p className="text-primary-foreground/85 text-sm">
            No aparelho da criança, abra o Sistema Zero Kids{address ? ' neste endereço' : ''},
            clique em <strong>Eu sou criador(a)</strong> e digite este código.
          </p>
          {origin ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                aria-label="Endereço da plataforma"
                readOnly
                value={address}
                className="bg-white/15 text-primary-foreground min-h-11 w-full min-w-0 max-w-xs flex-1 rounded-full px-4 text-sm outline-none focus-visible:outline-2"
                onFocus={(event) => event.target.select()}
              />
              <button type="button" className={GLASS} onClick={() => void copy('address')}>
                <Copy className="size-4" aria-hidden="true" />
                {copied === 'address' ? 'Endereço copiado' : 'Copiar endereço'}
              </button>
            </div>
          ) : null}
          <p className="text-primary-foreground/85 text-sm">
            O código vale por 10 minutos e libera um único navegador. Depois de usar o código, o
            acesso dura pelo prazo que você escolheu.
          </p>
          <button type="button" className={GLASS} disabled={busy} onClick={onCheck}>
            Conferir se a criança já entrou
          </button>
          {checkedWithoutEntry ? (
            <p className="text-primary-foreground/85 text-sm">
              Ainda não. Quando a criança digitar o código, o aparelho aparece na lista acima.
            </p>
          ) : null}
        </>
      ) : (
        <p className="text-primary-foreground/85 text-sm">
          Gere outro código no formulário acima. O código vencido não libera novos aparelhos.
        </p>
      )}
    </div>
  )
}

/** O painel percebeu a entrada da criança: o código sai da tela, porque já foi usado. */
export function ChildJoinedNotice({ name, label }: { name: string; label: string }) {
  return (
    <p
      role="status"
      className="flex items-start gap-2 rounded-2xl bg-(--sucesso-tint) p-4 text-sm font-bold"
    >
      <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      Pronto! {name} já entrou em {label}. O código foi usado e não vale mais.
    </p>
  )
}
