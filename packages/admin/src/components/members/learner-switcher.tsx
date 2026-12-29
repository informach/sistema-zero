'use client'

import { learnerSelectionKey } from '../../lib/learner-selection'
import type { MemberLearner } from '../../lib/member-learners'

export function LearnerSwitcher({
  learners,
  selected,
  onSelect,
}: {
  learners: readonly MemberLearner[]
  selected: MemberLearner | undefined
  onSelect: (learner: MemberLearner) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground text-sm">Ver a ficha de:</span>
      {learners.map((learner) => {
        const active = Boolean(
          selected && learnerSelectionKey(selected) === learnerSelectionKey(learner),
        )
        return (
          <button
            key={learnerSelectionKey(learner)}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(learner)}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${
              active
                ? 'border-[color:var(--primary)] bg-[color:var(--primary)]/10 font-medium'
                : 'border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {learner.label}
          </button>
        )
      })}
    </div>
  )
}
