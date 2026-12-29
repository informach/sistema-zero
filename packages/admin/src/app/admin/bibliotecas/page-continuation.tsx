import { Button } from '@sistemazero/ui/button'
export type PageContinuationProps = {
  hasMore: boolean
  loading: boolean
  error: string | null
  onMore: () => void
  label: string
}
export function PageContinuation({
  hasMore,
  loading,
  error,
  onMore,
  label,
}: PageContinuationProps) {
  return (
    <div className="flex flex-col items-start gap-2">
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {hasMore ? (
        <Button variant="outline" disabled={loading} onClick={onMore}>
          {loading ? 'Carregando…' : label}
        </Button>
      ) : null}
    </div>
  )
}
