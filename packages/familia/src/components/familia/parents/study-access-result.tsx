'use client'

import { CheckCircle2, Copy } from 'lucide-react'
import { useState } from 'react'
import { useKidsOrigin } from './kids-origin'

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
 * O código para o aparelho da criança (prancha CriancaAparelhos), com o endereço do Sistema Zero
 * Kids deste ambiente (a `KIDS_COMMUNITY_URL` do layout de "Minha família"): a criança digita o
 * código no Kids, nunca no Família, e staging e produção têm endereços diferentes. Sem a origem
 * configurada, o endereço sai da tela e o texto fala só do Kids. Uma caixa por letra, no tom da
 * criança (`--parte`); o campo escondido serve para copiar e para o leitor de tela.
 */
export function AccessCodeResult({
  name,
  code,
  expired,
  onCopyFailed,
}: {
  name: string
  code: string
  expired: boolean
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
  if (expired)
    return (
      <div role="status" className="flex flex-col items-center gap-2 py-2 text-center">
        <span className="sz-tag sz-tag-erro">Esse código venceu</span>
        <p>O código vencido não libera aparelhos. Gere outro código para {name}.</p>
      </div>
    )
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-2 text-center">
      <p>
        No aparelho de {name}, abra o Sistema Zero Kids{address ? ' neste endereço' : ''}. Se
        aparecerem perfis, toque em <strong>Tenho um código</strong>. Digite o código abaixo e toque
        em <strong>Entrar</strong>.
      </p>
      <div
        aria-hidden="true"
        className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5"
      >
        {[...code].map((char, index) =>
          char === '-' ? (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da letra.
              key={`hifen-${index}`}
              className="mx-0.5 font-black text-2xl"
            >
              –
            </span>
          ) : (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da letra.
              key={`letra-${index}`}
              className="grid h-14 w-10 place-items-center rounded-[12px] border-2 border-(--parte) bg-(--parte-suave) font-black text-[1.6rem] text-foreground sm:h-[4.4rem] sm:w-14 sm:text-[2.1rem]"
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
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="sz-tag sz-tag-atencao">Vale por 10 minutos e só uma vez</span>
        <button
          type="button"
          className="sz-btn-quiet sz-btn-sm min-h-11 text-[0.85rem] gap-2"
          onClick={() => void copy('code')}
        >
          <Copy aria-hidden="true" />
          {copied === 'code' ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      {origin ? (
        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          <input
            aria-label="Endereço da plataforma"
            readOnly
            value={address}
            className="min-h-11 w-full min-w-0 max-w-xs flex-1 rounded-[12px] border-[1.5px] border-(--linha-forte) bg-card px-3 text-center text-[0.9rem]"
            onFocus={(event) => event.target.select()}
          />
          <button
            type="button"
            className="sz-btn-quiet sz-btn-sm min-h-11 text-[0.85rem] gap-2"
            onClick={() => void copy('address')}
          >
            <Copy aria-hidden="true" />
            {copied === 'address' ? 'Endereço copiado' : 'Copiar endereço'}
          </button>
        </div>
      ) : null}
    </div>
  )
}

/** O painel percebeu a entrada da criança: o código sai da tela, porque já foi usado. */
export function ChildJoinedNotice({ name, label }: { name: string; label: string }) {
  return (
    <p role="status" className="sz-linha-ok flex items-start gap-2 px-4 py-3 font-bold">
      <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      Pronto! {name} já entrou em {label}. O código foi usado e não vale mais.
    </p>
  )
}
