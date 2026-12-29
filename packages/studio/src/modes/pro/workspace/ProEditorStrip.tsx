import { Desenho } from '@sistemazero/ui/kids'
import { AppWindow, Ellipsis, Sparkles, X } from 'lucide-react'
import type * as Monaco from 'monaco-editor'
import type { JSX, RefObject } from 'react'
import { cn, IconMore, IconWand, IconWindow, Menu, type MenuSection } from '#ui'
import { LadrilhoDoArquivo } from '../../../components/code/LadrilhoDoArquivo'
import { proFileBaseName, proFileKind } from '../../../components/code/proFileKinds'
import type { MonacoHeaderContext } from '../../../monaco/MonacoTabs'
import { useSettingsStore } from '../../../state/settingsStore'
import { useT } from '../../../studio/i18n'
import { useTelaDoKids } from '../../../studio/useTelaDoKids'
import type { ProStageSubject } from './ProStage'

/** O que a faixa pede ao `ProCodeTools` (as janelas moram lá; a faixa só abre). */
export interface ProEditorTools {
  openSymbols(): void
  openCommands(): void
  findReferences(): void
  rename(): void
}

export const PRO_FONT_SIZES = [14, 16, 18, 20, 24] as const

/**
 * A faixa ÚNICA sobre o código do Pro (redesenho de 11/2026), desenhada pelo `headerSlot` do
 * `MonacoTabs`: as abas (ladrilho da linguagem + nome curto; itálico na temporária, duplo clique
 * fixa; o × na ativa e no hover), e à direita "Mostrar o jogo" (só em "Só o código"), "Arrumar
 * código", o "Aa" dos tamanhos de letra e o menu "Mais" com o que antes eram cinco faixas de
 * botões: Mapa do arquivo, Ir para um arquivo, Procurar neste arquivo, Onde isto é usado, Trocar
 * nome em todo lugar, Mostrar espaços, Fechar as outras abas e Todas as ações.
 */
export function ProEditorStrip({
  ctx,
  subject,
  layout,
  entrypoint,
  tools,
  editor,
  showWhitespace,
  onToggleWhitespace,
  onShowStage,
  onQuickOpen,
  onCloseOthers,
  onReveal,
  onHistory,
}: {
  ctx: MonacoHeaderContext
  subject: ProStageSubject
  layout: 'split' | 'code' | 'game'
  entrypoint?: string | null
  tools: ProEditorTools | null
  editor: RefObject<Monaco.editor.IStandaloneCodeEditor | null>
  showWhitespace: boolean
  onToggleWhitespace: () => void
  onShowStage: () => void
  onQuickOpen: () => void
  onCloseOthers: () => void
  /** Abre o painel Arquivos com o arquivo de agora à vista e em foco. */
  onReveal: () => void
  /** Abre o Histórico do projeto (proposta aprovada em 21/11/2026: menu Mais e Todas as ações). */
  onHistory?: () => void
}): JSX.Element {
  const t = useT()
  const kids = useTelaDoKids()
  const fontSize = useSettingsStore((s) => (s.codeFontSizeChosen ? s.codeFontSize : 16))
  const setFontSize = useSettingsStore((s) => s.setCodeFontSize)
  const fontSections: MenuSection[] = [
    {
      id: 'sizes',
      label: t('pro.fontSize'),
      items: PRO_FONT_SIZES.map((size) => ({
        id: String(size),
        label: `${size}`,
        active: size === fontSize,
        onSelect: () => void setFontSize(size),
      })),
    },
  ]
  const moreSections: MenuSection[] = [
    {
      id: 'navigate',
      items: [
        {
          id: 'symbols',
          label: t('pro.symbols'),
          hint: 'Ctrl+Shift+O',
          disabled: !tools || !ctx.active,
          onSelect: () => tools?.openSymbols(),
        },
        { id: 'quickOpen', label: t('pro.quickOpen'), hint: 'Ctrl+P', onSelect: onQuickOpen },
        {
          id: 'find',
          label: t('pro.findInFile'),
          hint: 'Ctrl+F',
          disabled: !ctx.active,
          onSelect: () => {
            editor.current?.focus()
            void editor.current?.getAction('actions.find')?.run()
          },
        },
      ],
    },
    {
      id: 'edit',
      items: [
        {
          id: 'references',
          label: t('pro.references'),
          hint: 'Shift+F12',
          disabled: !tools || !ctx.active,
          onSelect: () => tools?.findReferences(),
        },
        {
          id: 'rename',
          label: t('pro.renameSymbol'),
          hint: 'F2',
          disabled: !tools || !ctx.active,
          onSelect: () => tools?.rename(),
        },
      ],
    },
    {
      id: 'view',
      items: [
        {
          id: 'whitespace',
          label: t('pro.showWhitespace'),
          active: showWhitespace,
          onSelect: onToggleWhitespace,
        },
        {
          id: 'reveal',
          label: t('pro.revealInTree'),
          disabled: !ctx.active,
          onSelect: onReveal,
        },
        // A aba temporária (itálico) também se fixa pelo teclado, não só com o duplo clique.
        ...(ctx.active && ctx.temporaryFile === ctx.active
          ? [{ id: 'pin', label: t('pro.pinTab'), onSelect: () => ctx.pinFile(ctx.active) }]
          : []),
        {
          id: 'closeOthers',
          label: t('pro.closeOtherTabs'),
          disabled: ctx.files.length < 2,
          onSelect: onCloseOthers,
        },
      ],
    },
    {
      id: 'all',
      items: [
        ...(onHistory
          ? [{ id: 'history', label: t('pro.recoverCommand'), onSelect: onHistory }]
          : []),
        {
          id: 'commands',
          label: `${t('pro.commands')}…`,
          hint: 'Ctrl+Shift+P',
          disabled: !tools,
          onSelect: () => tools?.openCommands(),
        },
      ],
    },
  ]
  const botao = (soDesenho: boolean) =>
    kids ? 'sz-code-btn' : cn('sz-pro-btn sz-pro-btn--sm', soDesenho && 'sz-pro-btn--icon')
  return (
    <div className={kids ? 'sz-code-head flex' : 'sz-pro-strip'}>
      {/* Botões, e não uma lista de abas: o × de fechar mora ao lado de cada aba, e uma
          `tablist` só pode ter abas dentro. A aba de agora leva `aria-current`; o nome acessível
          é o CAMINHO (src/main.ts e src/converted/main.ts não podem soar iguais). */}
      <nav
        aria-label={t('pro.tabs.list')}
        className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
      >
        {ctx.files.map((file) => {
          const active = file.name === ctx.active
          const kind = proFileKind(file.name, { entrypoint })
          const temporary = ctx.temporaryFile === file.name
          return (
            <div
              key={file.name}
              data-aberta={active || undefined}
              className={cn('group flex flex-none items-center', kids && 'sz-code-tab')}
            >
              <button
                type="button"
                aria-current={active ? 'true' : undefined}
                aria-label={file.name}
                title={file.name}
                className={cn(!kids && 'sz-pro-edtab', temporary && 'sz-pro-edtab--temporary')}
                onClick={() => ctx.setActive(file.name)}
                onDoubleClick={() => ctx.pinFile(file.name)}
              >
                {kids ? null : <LadrilhoDoArquivo menor kind={kind} />}
                <span className="sz-pro-edtab__name">{proFileBaseName(file.name)}</span>
              </button>
              {ctx.canClose(file.name) ? (
                <button
                  type="button"
                  aria-label={t('pro.tabs.close', { name: file.name })}
                  className={
                    kids
                      ? 'sz-code-tab__close'
                      : cn('sz-pro-edtab__close', !active && 'sz-pro-edtab__close--quiet')
                  }
                  onClick={() => ctx.closeFile(file.name)}
                >
                  {kids ? <Desenho icone={X} /> : '×'}
                </button>
              ) : null}
            </div>
          )
        })}
      </nav>
      <div className={cn('flex flex-none items-center', kids ? 'sz-code-head__fim' : 'gap-1')}>
        {layout === 'code' ? (
          <button
            type="button"
            className={botao(ctx.compact)}
            aria-label={t(`pro.showStage.${subject}`)}
            title={ctx.compact ? t(`pro.showStage.${subject}`) : undefined}
            onClick={onShowStage}
          >
            {kids ? <Desenho icone={AppWindow} /> : <IconWindow />}
            {!ctx.compact ? <span>{t(`pro.showStage.${subject}`)}</span> : null}
          </button>
        ) : null}
        <button
          type="button"
          className={botao(ctx.compact)}
          disabled={ctx.formatBusy || !ctx.canFormat}
          aria-busy={ctx.formatBusy}
          aria-label={t('pro.organizeCode')}
          title={`${t('pro.organizeCode')} (Shift+Alt+F)`}
          onClick={ctx.format}
        >
          {kids ? <Desenho icone={Sparkles} /> : <IconWand />}
          {!ctx.compact ? <span>{t('pro.organizeCode')}</span> : null}
        </button>
        <Menu
          trigger={<span className="sz-pro-aa">Aa</span>}
          label={t('pro.fontSize')}
          triggerClassName={kids ? 'sz-code-btn' : undefined}
          sections={fontSections}
        />
        <Menu
          trigger={kids ? <Desenho icone={Ellipsis} /> : <IconMore size={18} />}
          label={t('pro.more')}
          triggerClassName={kids ? 'sz-code-btn' : undefined}
          sections={moreSections}
        />
      </div>
    </div>
  )
}
