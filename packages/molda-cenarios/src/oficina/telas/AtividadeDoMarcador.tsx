import {
  type Atividade,
  AtividadeSchema,
  atividadeDe,
  FUNCOES,
  type MarcadorDeCenario,
  padraoAtividade,
} from '@sistemazero/molda-cenarios-core/v2'
import { useState } from 'react'

const ajuda = {
  area: 'Dê o nome da área ao marcador. Na interseção, aparece a área menor.',
  portal: 'Crie duas passagens com o mesmo vínculo. Reserve chão livre nas duas pontas.',
  sequencia: 'Ligue dois ou mais marcadores pelo mesmo vínculo. Numere a partir de 1.',
  usar: 'Aproxime-se e use F ou toque no botão. Uma parede impede o uso.',
  chegar: 'O personagem ativa o objetivo ao entrar no alcance, com caminho visual livre.',
  bloco: 'Empurre em passos de 1 m pelos eixos X e Z em piso plano. Deixe espaço atrás.',
  placa: 'Alinhe ao bloco em metros inteiros. Só o bloco do mesmo vínculo ativa a placa.',
  portao: 'Barreira de 3 m ao longo de X. Abre quando o bloco do vínculo chega à placa.',
}
export function AtividadeDoMarcador({
  marcador,
  bloqueado,
  salvar,
}: {
  marcador: MarcadorDeCenario
  bloqueado: boolean
  salvar: (a: Atividade | null) => void
}) {
  const atual = atividadeDe(marcador)
  const [tipo, trocar] = useState<Atividade['tipo'] | ''>(atual?.tipo ?? '')
  const [a, editar] = useState(atual ?? padraoAtividade)
  const alvo = tipo === 'usar' || tipo === 'chegar' || tipo === 'sequencia'
  const resultado = AtividadeSchema.safeParse({ ...a, tipo })
  const numero = (campo: 'ordem' | 'alcance' | 'raio', texto: string, min: number, max: number) => (
    <label className="mcn-grupo mcn-campo">
      {texto}
      <input
        className="sz-tool-input"
        type="number"
        min={min}
        max={max}
        step={campo === 'ordem' ? 1 : 'any'}
        value={Number.isFinite(a[campo]) ? a[campo] : ''}
        onChange={(e) => editar({ ...a, [campo]: e.currentTarget.valueAsNumber })}
      />
    </label>
  )
  return (
    <fieldset className="mcn-grupo" disabled={bloqueado}>
      <label className="mcn-grupo mcn-campo">
        Objetivo do jogo
        <select
          className="sz-tool-select"
          value={tipo}
          onChange={(e) => {
            const t = e.currentTarget.value as typeof tipo
            trocar(t)
            editar(
              t === atual?.tipo ? atual : { ...padraoAtividade, alcance: t === 'area' ? 6 : 1.75 },
            )
          }}
        >
          <option value="">Sem objetivo</option>
          {Object.entries(FUNCOES).map(([k, v]) => (
            <option value={k} key={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {tipo && (
        <>
          <p className="text-sm text-mld-muted">
            {tipo === 'area' && marcador.configuracao?.tipo === 'zona'
              ? 'O mapa segue o contorno da zona. Edite a forma nos parâmetros.'
              : ajuda[tipo]}
          </p>
          {!['area', 'usar', 'chegar'].includes(tipo) && (
            <label className="mcn-grupo mcn-campo">
              Vínculo
              <input
                className="sz-tool-input"
                value={a.grupo}
                maxLength={48}
                onChange={(e) => editar({ ...a, grupo: e.currentTarget.value })}
              />
            </label>
          )}
          {tipo === 'sequencia' && numero('ordem', 'Passo (1 a 64)', 1, 64)}
          {(alvo ||
            tipo === 'portal' ||
            (tipo === 'area' && marcador.configuracao?.tipo !== 'zona')) &&
            numero('alcance', tipo === 'area' ? 'Raio da área (m)' : 'Alcance (m)', 0.25, 100)}
          {alvo && numero('raio', 'Raio sólido (m) · 0 sem colisor', 0, 5)}
          {!resultado.success && (
            <p role="alert" className="mcn-recusa">
              Confira o vínculo e os limites dos valores. O alcance vai de 0,25 a 100 m e o colisor
              até 5 m.
            </p>
          )}
        </>
      )}
      {(tipo || atual) && (
        <button
          type="button"
          className="sz-tool-pill sz-tool-pill--primary"
          disabled={!!tipo && !resultado.success}
          onClick={() => salvar(resultado.success ? resultado.data : null)}
        >
          {tipo ? 'Guardar objetivo' : 'Remover objetivo'}
        </button>
      )}
    </fieldset>
  )
}
