'use client'

import type { AgeAssuranceDecision } from '@sistemazero/core/family-identity'
import { Button } from '@sistemazero/ui/button'
import { useState } from 'react'
import { AgeAssessmentDialog } from './age-assessment-dialog'

/** Keep an unconfirmed operation attached to its original person, even after changing the learner. */
export function AgeAssessmentEntry({
  subject,
  operatorId,
}: {
  subject: AgeAssuranceDecision['subject']
  operatorId: string
}) {
  const [target, setTarget] = useState(subject),
    [open, setOpen] = useState(false),
    [pending, setPending] = useState(false),
    [epoch, setEpoch] = useState(0)
  return (
    <>
      <Button
        variant="outline"
        onClick={() => {
          if (!pending) {
            setTarget(subject)
            setEpoch((value) => value + 1)
          }
          setOpen(true)
        }}
      >
        {pending ? 'Conferir avaliação pendente' : 'Verificar idade'}
      </Button>
      <AgeAssessmentDialog
        key={epoch}
        subject={target}
        operatorId={operatorId}
        open={open}
        onClose={() => setOpen(false)}
        onPendingChange={setPending}
      />
    </>
  )
}
