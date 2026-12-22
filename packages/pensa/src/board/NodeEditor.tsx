import {
  type PensaBoardDocument,
  type PensaBoardNode,
  PensaBoardNodeSchema,
} from '@sistemazero/core/pensa'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'

export function NodeEditor({
  node,
  document: doc,
  expanded,
  blocked,
  onApply,
  onMove,
  onRemove,
  onDuplicate,
  onConnect,
  onDisconnect,
  onDraftChange,
  readOnly = false,
  focusOnMount = false,
  faisca = false,
  listen,
}: {
  /**
   * Faísca (proposta visual de 11/12/2026, prancha F5): o painel não pede texto à criança. A caixa
   * de texto fica recolhida em "Escrever (para um adulto)", para registrar o que ela contou.
   */
  faisca?: boolean
  listen?: ReactNode
  onDraftChange(dirty: boolean): void
  node: PensaBoardNode
  document: PensaBoardDocument
  expanded: boolean
  blocked: boolean
  readOnly?: boolean
  focusOnMount?: boolean
  onApply(patch: Partial<PensaBoardNode>): void
  onMove(x: number, y: number): void
  onRemove(): void
  onDuplicate(): void
  onConnect(target: string, label: string): void
  onDisconnect(id: string): void
}) {
  const [text, setText] = useState(node.text),
    [labels, setLabels] = useState(node.labels.join(', ')),
    [reference, setReference] = useState(node.reference ?? ''),
    [role, setRole] = useState(node.role),
    [target, setTarget] = useState(''),
    [linkText, setLinkText] = useState(''),
    [message, setMessage] = useState('')
  const nodeLabels = node.labels.join(', ')
  const hasDraft =
    text !== node.text ||
    labels !== nodeLabels ||
    reference !== (node.reference ?? '') ||
    role !== node.role
  useEffect(() => {
    setText(node.text)
    setLabels(nodeLabels)
    setReference(node.reference ?? '')
    setRole(node.role)
  }, [node.text, nodeLabels, node.reference, node.role])
  useEffect(() => {
    onDraftChange(
      text !== node.text ||
        labels !== nodeLabels ||
        reference !== (node.reference ?? '') ||
        role !== node.role,
    )
    return () => onDraftChange(false)
  }, [
    text,
    labels,
    reference,
    role,
    node.text,
    nodeLabels,
    node.reference,
    node.role,
    onDraftChange,
  ])
  const inputId = useId()
  // "Dúvida resolvida" (proposta visual do Arquiteto): só o registro do tipo Dúvida, só no Arquiteto.
  const arquiteto = useCreatorPresentation()?.band === 'arquiteto'
  const resolvida =
    arquiteto && node.role === 'question' && node.kind === 'text' ? (
      <label className="pz-check">
        <input
          type="checkbox"
          checked={node.resolved === true}
          disabled={blocked || readOnly}
          onChange={(e) => onApply({ resolved: e.target.checked || undefined })}
        />
        Dúvida resolvida
      </label>
    ) : null
  const textField = useRef<HTMLTextAreaElement>(null)
  const adultSummary = useRef<HTMLElement>(null)
  useEffect(() => {
    // Na Faísca a caixa de texto está recolhida: o foco vai para o "Escrever (para um adulto)".
    if (focusOnMount) (faisca ? adultSummary.current : textField.current)?.focus()
  }, [focusOnMount, faisca])
  function apply() {
    try {
      if (reference && new URL(reference).protocol !== 'https:') throw Error()
      const patch = {
        text,
        labels:
          labels === nodeLabels
            ? node.labels
            : labels
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean)
                .slice(0, 8),
        reference: reference || null,
        role,
      }
      PensaBoardNodeSchema.parse({ ...node, ...patch })
      onApply(patch)
      setMessage('Alteração aplicada.')
    } catch {
      setMessage('Confira o texto, as etiquetas e o endereço que começa com https://.')
    }
  }
  return (
    <div className="pz-stack">
      <h2 className="pz-title">{node.kind === 'group' ? 'Seu grupo' : 'Sua ideia'}</h2>
      {!hasDraft ? listen : null}
      {faisca ? (
        <details className="pz-board__adult">
          <summary ref={adultSummary} className="pz-muted">
            Escrever (para um adulto)
          </summary>
          <div className="pz-stack">
            <label htmlFor={inputId}>
              {node.kind === 'image' ? 'Descrição da imagem' : 'O que você está pensando?'}
            </label>
            <textarea
              ref={textField}
              id={inputId}
              className="pz-input pz-textarea"
              rows={4}
              value={text}
              maxLength={4000}
              disabled={readOnly}
              onChange={(e) => setText(e.target.value)}
            />
            {expanded ? (
              <>
                <label>
                  Tipo de registro
                  <select
                    className="pz-input"
                    value={role}
                    disabled={blocked}
                    onChange={(e) => setRole(e.target.value as PensaBoardNode['role'])}
                  >
                    <option value="idea">Ideia</option>
                    <option value="question">Dúvida</option>
                    <option value="alternative">Possibilidade</option>
                    <option value="decision">Decisão</option>
                  </select>
                </label>
                <label>
                  Etiquetas, separadas por vírgula
                  <input
                    className="pz-input"
                    value={labels}
                    maxLength={480}
                    disabled={blocked}
                    onChange={(e) => setLabels(e.target.value)}
                  />
                </label>
                <label>
                  Referência (https://)
                  <input
                    className="pz-input"
                    type="url"
                    value={reference}
                    maxLength={2000}
                    disabled={blocked}
                    onChange={(e) => setReference(e.target.value)}
                  />
                </label>
              </>
            ) : null}
            <button
              type="button"
              className="pz-btn pz-btn--action"
              disabled={blocked}
              onClick={apply}
            >
              Aplicar
            </button>
            {message ? <p role="status">{message}</p> : null}
          </div>
        </details>
      ) : (
        <>
          <label htmlFor={inputId}>
            {node.kind === 'image' ? 'Descrição da imagem' : 'O que você está pensando?'}
          </label>
          <textarea
            ref={textField}
            id={inputId}
            className="pz-input pz-textarea"
            rows={4}
            value={text}
            maxLength={4000}
            disabled={readOnly}
            onChange={(e) => setText(e.target.value)}
          />
          {expanded ? (
            <>
              <label>
                Tipo de registro
                <select
                  className="pz-input"
                  value={role}
                  disabled={blocked}
                  onChange={(e) => setRole(e.target.value as PensaBoardNode['role'])}
                >
                  <option value="idea">Ideia</option>
                  <option value="question">Dúvida</option>
                  <option value="alternative">Possibilidade</option>
                  <option value="decision">Decisão</option>
                </select>
              </label>
              {resolvida}
              <label>
                Etiquetas, separadas por vírgula
                <input
                  className="pz-input"
                  value={labels}
                  maxLength={480}
                  disabled={blocked}
                  onChange={(e) => setLabels(e.target.value)}
                />
              </label>
              <label>
                Referência (https://)
                <input
                  className="pz-input"
                  type="url"
                  value={reference}
                  maxLength={2000}
                  disabled={blocked}
                  onChange={(e) => setReference(e.target.value)}
                />
              </label>
            </>
          ) : null}
          <button
            type="button"
            className="pz-btn pz-btn--action"
            disabled={blocked}
            onClick={apply}
          >
            Aplicar
          </button>
          {message ? <p role="status">{message}</p> : null}
        </>
      )}
      {node.reference ? (
        <a href={node.reference} target="_blank" rel="noopener noreferrer">
          Abrir referência
        </a>
      ) : null}
      <details>
        <summary>Mover e organizar</summary>
        <div className="pz-row">
          {(
            [
              ['Esquerda', -40, 0],
              ['Direita', 40, 0],
              ['Acima', 0, -40],
              ['Abaixo', 0, 40],
            ] as const
          ).map(([label, x, y]) => (
            <button
              type="button"
              className="pz-btn pz-btn--card"
              disabled={blocked}
              key={label}
              onClick={() =>
                onMove(
                  Math.max(0, Math.min(3760, node.x + x)),
                  Math.max(0, Math.min(3820, node.y + y)),
                )
              }
            >
              {label}
            </button>
          ))}
        </div>
        {node.kind !== 'group' ? (
          <label>
            Grupo
            <select
              className="pz-input"
              value={node.groupId ?? ''}
              disabled={blocked}
              onChange={(e) => onApply({ groupId: e.target.value || null })}
            >
              <option value="">Sem grupo</option>
              {doc.nodes
                .filter((item) => item.kind === 'group')
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.text || 'Meu grupo'}
                  </option>
                ))}
            </select>
          </label>
        ) : null}
        <div className="pz-row">
          <button
            type="button"
            className="pz-btn pz-btn--card"
            disabled={blocked || hasDraft}
            onClick={onDuplicate}
          >
            Duplicar
          </button>
          <button
            type="button"
            className="pz-btn pz-btn--card"
            disabled={blocked || hasDraft}
            onClick={onRemove}
          >
            Remover
          </button>
        </div>
      </details>
      <details>
        <summary>Ligar a outra ideia</summary>
        <label>
          Ideia
          <select
            className="pz-input"
            value={target}
            disabled={blocked}
            onChange={(e) => setTarget(e.target.value)}
          >
            <option value="">Escolha uma ideia</option>
            {doc.nodes
              .filter((item) => item.id !== node.id)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.text.slice(0, 60) || 'Sem texto'}
                </option>
              ))}
          </select>
        </label>
        <label>
          O que liga as duas?
          <input
            className="pz-input"
            value={linkText}
            maxLength={120}
            disabled={blocked}
            onChange={(e) => setLinkText(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="pz-btn pz-btn--card"
          disabled={blocked || !target}
          onClick={() => {
            onConnect(target, linkText)
            setTarget('')
            setLinkText('')
          }}
        >
          Ligar ideias
        </button>
        {doc.links
          .filter((link) => link.from === node.id || link.to === node.id)
          .map((link) => (
            <div key={link.id}>
              <span>
                {link.label || 'Ligação'} ·{' '}
                {doc.nodes
                  .find((item) => item.id === (link.from === node.id ? link.to : link.from))
                  ?.text.slice(0, 40) || 'Ideia'}
              </span>
              <button
                type="button"
                className="pz-btn pz-btn--card"
                disabled={blocked}
                onClick={() => onDisconnect(link.id)}
              >
                Desligar
              </button>
            </div>
          ))}
      </details>
    </div>
  )
}
