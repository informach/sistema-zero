'use client'

import {
  CENA_VIVA_PREVISAO_CENARIOS,
  CENA_VIVA_PREVISAO_COLUNAS,
  CENA_VIVA_PREVISAO_LINHAS,
  CENA_VIVA_PREVISAO_MAX_ELENCO,
  CENA_VIVA_PREVISAO_MAX_ESTRELAS,
  CENA_VIVA_PREVISAO_PERSONAGENS,
  type CenaVivaPredictionStage,
  type CenaVivaPrevisaoCenario,
  type CenaVivaPrevisaoPersonagem,
  isCenaVivaPredictionStage,
} from '@sistemazero/core/learning'
import {
  descricaoDoPalco,
  palcoDaPrevisaoDataUrl,
} from '@sistemazero/member-shell/components/quiz-cena-viva-scene'
import { Button } from '@sistemazero/ui/button'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Plus, Trash2 } from 'lucide-react'

const NOME_DO_CENARIO: Record<CenaVivaPrevisaoCenario, string> = {
  praia: 'Praia',
  floresta: 'Floresta',
  noite: 'Noite',
  lagoa: 'Lagoa',
}
const NOME_DO_PERSONAGEM: Record<CenaVivaPrevisaoPersonagem, string> = {
  gato: 'Gato',
  peixe: 'Peixe',
  estrela: 'Estrela',
  lampada: 'Lâmpada',
  sapo: 'Sapo',
  cachorro: 'Cachorro',
  passaro: 'Pássaro',
  robo: 'Robô',
  foguete: 'Foguete',
}
const numeros = (quantos: number) => Array.from({ length: quantos }, (_, i) => i)

/** A primeira casa livre, começando pela linha do chão (a linha 3, onde o gato começa). */
function casaLivre(stage: CenaVivaPredictionStage): { coluna: number; linha: number } {
  const ocupadas = new Set(stage.elenco.map((ator) => `${ator.coluna},${ator.linha}`))
  for (const linha of [2, 1, 3, 0])
    for (const coluna of numeros(CENA_VIVA_PREVISAO_COLUNAS))
      if (!ocupadas.has(`${coluna},${linha}`)) return { coluna, linha }
  return { coluna: 0, linha: 0 }
}

/**
 * ⭐ O palco parado da Cena Viva no bloco de previsão (Explorador, 11/12/2026): cenário, quem está em
 * cena e em que casa, e o placar de estrelas. A prévia é a mesma imagem que a criança vê
 * (`quiz-cena-viva-scene.tsx` do member-shell); a régua é a do core (`isCenaVivaPredictionStage`).
 */
export function CenaVivaPrevisaoEditor({
  id,
  value,
  onChange,
}: {
  id: string
  value: CenaVivaPredictionStage
  onChange: (stage: CenaVivaPredictionStage) => void
}) {
  const valido = isCenaVivaPredictionStage(value)
  const livres = CENA_VIVA_PREVISAO_PERSONAGENS.filter(
    (quem) => !value.elenco.some((ator) => ator.quem === quem),
  )
  const mudarAtor = (indice: number, patch: Partial<CenaVivaPredictionStage['elenco'][number]>) =>
    onChange({
      ...value,
      elenco: value.elenco.map((ator, i) => (i === indice ? { ...ator, ...patch } : ator)),
    })

  return (
    <div
      className="space-y-3 rounded-md border border-dashed border-border p-3"
      data-sz-cena-viva-editor
    >
      <p className="text-xs text-muted-foreground">
        O palco parado no momento antes da previsão. A criança vê este palco, escolhe e compara com
        a resposta; o programa roda no Estúdio.
      </p>
      <Field label="Cenário" htmlFor={`${id}-cenario`}>
        <Select
          id={`${id}-cenario`}
          value={value.cenario}
          onChange={(e) =>
            onChange({ ...value, cenario: e.target.value as CenaVivaPrevisaoCenario })
          }
        >
          {CENA_VIVA_PREVISAO_CENARIOS.map((cenario) => (
            <option key={cenario} value={cenario}>
              {NOME_DO_CENARIO[cenario]}
            </option>
          ))}
        </Select>
      </Field>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Quem está em cena</legend>
        {value.elenco.map((ator, indice) => (
          <div key={ator.quem} className="flex flex-wrap items-end gap-2">
            <Field label="Personagem" htmlFor={`${id}-quem-${indice}`}>
              <Select
                id={`${id}-quem-${indice}`}
                value={ator.quem}
                onChange={(e) =>
                  mudarAtor(indice, { quem: e.target.value as CenaVivaPrevisaoPersonagem })
                }
              >
                {[ator.quem, ...livres].map((quem) => (
                  <option key={quem} value={quem}>
                    {NOME_DO_PERSONAGEM[quem]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Coluna" htmlFor={`${id}-coluna-${indice}`}>
              <Select
                id={`${id}-coluna-${indice}`}
                value={String(ator.coluna)}
                onChange={(e) => mudarAtor(indice, { coluna: Number(e.target.value) })}
              >
                {numeros(CENA_VIVA_PREVISAO_COLUNAS).map((coluna) => (
                  <option key={coluna} value={coluna}>
                    {coluna + 1}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Linha" htmlFor={`${id}-linha-${indice}`}>
              <Select
                id={`${id}-linha-${indice}`}
                value={String(ator.linha)}
                onChange={(e) => mudarAtor(indice, { linha: Number(e.target.value) })}
              >
                {numeros(CENA_VIVA_PREVISAO_LINHAS).map((linha) => (
                  <option key={linha} value={linha}>
                    {linha + 1}
                  </option>
                ))}
              </Select>
            </Field>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Tirar ${NOME_DO_PERSONAGEM[ator.quem]} do palco`}
              disabled={value.elenco.length <= 1}
              onClick={() =>
                onChange({ ...value, elenco: value.elenco.filter((_, i) => i !== indice) })
              }
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          disabled={!livres[0] || value.elenco.length >= CENA_VIVA_PREVISAO_MAX_ELENCO}
          onClick={() => {
            const quem = livres[0]
            if (quem)
              onChange({ ...value, elenco: [...value.elenco, { quem, ...casaLivre(value) }] })
          }}
        >
          <Plus className="size-4" /> Pôr personagem
        </Button>
      </fieldset>
      <Field
        label="Luz"
        htmlFor={`${id}-luz`}
        hint="Apagada escurece a cena e apaga a lâmpada, para perguntas sobre a luz."
      >
        <Select
          id={`${id}-luz`}
          value={value.escuro ? 'apagada' : 'acesa'}
          onChange={(e) => {
            const { escuro: _antes, ...resto } = value
            onChange(e.target.value === 'apagada' ? { ...resto, escuro: true } : resto)
          }}
        >
          <option value="acesa">Acesa</option>
          <option value="apagada">Apagada</option>
        </Select>
      </Field>
      <Field
        label="Estrelas no placar"
        htmlFor={`${id}-estrelas`}
        hint="Só quando a pergunta fala das estrelas que o programa junta."
      >
        <Select
          id={`${id}-estrelas`}
          value={value.estrelas === undefined ? '' : String(value.estrelas)}
          onChange={(e) => {
            const { estrelas: _antes, ...resto } = value
            onChange(e.target.value === '' ? resto : { ...resto, estrelas: Number(e.target.value) })
          }}
        >
          <option value="">Sem placar</option>
          {numeros(CENA_VIVA_PREVISAO_MAX_ESTRELAS + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </Select>
      </Field>
      {valido ? (
        // biome-ignore lint/performance/noImgElement: o palco é um SVG em `data:` montado na hora, sem arquivo para o next/image otimizar.
        <img
          src={palcoDaPrevisaoDataUrl(value)}
          alt={descricaoDoPalco(value)}
          className="block h-auto w-full max-w-md rounded-lg"
        />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          Duas figuras na mesma casa: mude a coluna ou a linha de uma delas.
        </p>
      )}
    </div>
  )
}
