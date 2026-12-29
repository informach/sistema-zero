'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'

/**
 * A chave do ranking da turma nos tablets (prancha GE-Turma). Quem dá aula na turma e quem organiza
 * a escola ligam e desligam; a página relê o ranking depois de salvar.
 */
export function ClassRankingSwitch({ classId, enabled }: { classId: string; enabled: boolean }) {
  const router = useRouter()
  const [on, setOn] = useState(enabled)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function change(next: boolean) {
    setSaving(true)
    setError(null)
    const result = await escolaFetch(`/api/escola/turmas/${classId}/ranking`, {
      method: 'PUT',
      body: { enabled: next },
    })
    setSaving(false)
    if (!result.ok) {
      setError(resultMessage(result, 'Não deu para mudar o ranking da turma agora.'))
      return
    }
    setOn(next)
    router.refresh()
  }

  return (
    <>
      <div className="escola-spread" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
          <p className="escola-b" id="ranking-turma-rotulo">
            Mostrar o ranking da turma nos tablets
          </p>
          <p className="escola-sm escola-sub" id="ranking-turma-texto">
            O XP do mês de cada aluno, dentro desta turma. Aparece no menu do tablet da escola como
            Ranking da turma.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          className="escola-switch"
          aria-checked={on}
          aria-labelledby="ranking-turma-rotulo"
          aria-describedby="ranking-turma-texto"
          disabled={saving}
          onClick={() => void change(!on)}
        />
      </div>
      {error ? (
        <p className="escola-alert" data-tone="error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  )
}
