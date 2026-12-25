import {
  Eye,
  Grid3x3,
  Palette,
  Pencil,
  Plus,
  Puzzle,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react'
import type { JSX } from 'react'
import type { ProjectAsset } from '#core'
import { Button } from '#ui'
import { ASSET_LIBRARY, type LibraryAsset } from '../../../asset-library/catalog'
import type { PersonalAsset } from '../../../asset-library/personal'
import { useT } from '../../../studio/i18n'
import type { EditTarget } from '../creationOrigin'
import { EditInOriginButton } from '../EditInOriginButton'
import {
  AcaoDoMaterial,
  AssetNameInput,
  type AssetsTabCommon,
  CartaoDoMaterial,
  DeleteAssetButton,
  EmptyHint,
  GradeDosMateriais,
  ParteDosMateriais,
  SeloDoMaterial,
} from './common'

export interface ImagesTabProps extends AssetsTabCommon {
  images: ProjectAsset[]
  allowUpload: boolean
  busy: boolean
  onUpload: () => void
  /** "Trazer do Pinta" — ausente quando o host não passa o adapter. */
  onOpenPinta: (() => void) | null
  onReviewPintaImage?: (asset: ProjectAsset) => void
  /** "Trazer da equipe" (Pensa em equipe) — ausente sem o adapter do host. */
  onOpenTeam?: (() => void) | null
  /** Abre o editor de peças/fatiamento daquela imagem. */
  onConfigureTiles: (asset: ProjectAsset, mode: 'tileset' | 'tilemap') => void
  editTargetOf: (asset: ProjectAsset) => EditTarget | null
  onOpenInOrigin: (asset: ProjectAsset, target: EditTarget) => void
  /** A imagem tem `libId` pessoal e NENHUM dos dois catálogos a conhece. */
  isOriginUnknown: (asset: ProjectAsset) => boolean
  /** "Meus desenhos" (lista legada): só sem o "Trazer do Pinta". */
  personalImages: PersonalAsset[] | null
  onAddFromPersonal: (drawing: PersonalAsset) => void
  onEditDrawing: ((id: string) => void) | null
  onDeletePersonal: (drawing: PersonalAsset) => void
  /** A biblioteca de imagens prontas (SVG); `null` quando o projeto não abre SVG (Raylib). */
  onAddFromLibrary: ((lib: LibraryAsset) => void) | null
  /** O nome da imagem escolhida como capa do card (ausente = foto automática). */
  coverAssetName: string | undefined
  /** Escolher uma imagem como capa; `null` = voltar à foto automática. */
  onSetCover: (asset: ProjectAsset | null) => void
}

/** Aba "Imagens": o que o jogo desenha, mais as duas fontes de onde elas vêm. */
export function ImagesTab({
  images,
  allowUpload,
  busy,
  onUpload,
  onOpenPinta,
  onReviewPintaImage,
  onOpenTeam = null,
  onConfigureTiles,
  onRename,
  onDelete,
  codeNameOf,
  editTargetOf,
  onOpenInOrigin,
  isOriginUnknown,
  personalImages,
  onAddFromPersonal,
  onEditDrawing,
  onDeletePersonal,
  onAddFromLibrary,
  coverAssetName,
  onSetCover,
}: ImagesTabProps): JSX.Element {
  const t = useT()
  return (
    <div className="flex flex-col gap-4">
      {allowUpload || onOpenPinta || onOpenTeam ? (
        <div className="flex flex-wrap items-center gap-3">
          {/* Redesenho de 11/2026: a arte da criança vem do Pinta, então "Trazer do Pinta" é o
              botão principal; enviar do computador fica ao lado, mais quieto. */}
          {onOpenPinta ? (
            <Button
              variant="primary"
              papel="projeto"
              icone={Palette}
              size="sm"
              onClick={onOpenPinta}
            >
              {t('pintaImport.button')}
            </Button>
          ) : null}
          {allowUpload ? (
            <Button
              variant={onOpenPinta ? 'subtle' : 'primary'}
              size="sm"
              icone={Upload}
              disabled={busy}
              onClick={onUpload}
            >
              {busy ? t('assets.processing') : t('assets.uploadFromComputer')}
            </Button>
          ) : null}
          {onOpenTeam ? (
            <Button
              variant={onOpenPinta || allowUpload ? 'subtle' : 'primary'}
              size="sm"
              icone={Users}
              className="min-h-11"
              onClick={onOpenTeam}
            >
              {t('teamImport.button')}
            </Button>
          ) : null}
        </div>
      ) : null}

      <ParteDosMateriais titulo="No projeto">
        {images.length === 0 ? (
          <EmptyHint>{t('assets.images.empty')}</EmptyHint>
        ) : (
          <GradeDosMateriais>
            {images.map((asset) => {
              // Quem edita esta imagem: o Pinta (desenho) ou o Molda (textura).
              const editTarget = editTargetOf(asset)
              const isCover = coverAssetName !== undefined && asset.name === coverAssetName
              // O desenho da vaga de arte volta a cada abertura com o nome da vaga: renomear ou
              // apagar aqui não teria efeito duradouro (e renomear soltaria o vínculo).
              const lessonArt = asset.source === 'lesson-art'
              return (
                <CartaoDoMaterial key={asset.id} imagem={{ src: asset.dataUrl, alt: asset.name }}>
                  {lessonArt ? (
                    <span className="truncate font-mono text-xs text-sz-fg" title={asset.name}>
                      {asset.name}
                    </span>
                  ) : (
                    <AssetNameInput
                      asset={asset}
                      what="a imagem"
                      onRename={onRename}
                      codeName={codeNameOf?.(asset)}
                      className="w-full"
                    />
                  )}
                  <div className="sz-material__acoes flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {lessonArt ? (
                      <SeloDoMaterial title={t('assets.lessonArt.hint')}>
                        {t('assets.lessonArt.badge')}
                      </SeloDoMaterial>
                    ) : null}
                    {asset.tilemap ? (
                      <span
                        className="text-[9px] text-sz-fg-soft"
                        title={`mapa ${asset.tilemap.cols}×${asset.tilemap.rows}`}
                      >
                        🗺️ mapa
                      </span>
                    ) : null}
                    {lessonArt ? null : asset.pintaImage ? (
                      onReviewPintaImage ? (
                        <AcaoDoMaterial
                          icone={Eye}
                          nome={t('pintaImport.image.review')}
                          className="min-h-11 text-xs text-sz-accent hover:underline"
                          onClick={() => onReviewPintaImage(asset)}
                        >
                          {t('pintaImport.image.review')}
                        </AcaoDoMaterial>
                      ) : null
                    ) : (
                      <>
                        <AcaoDoMaterial
                          icone={Puzzle}
                          nome={`Definir as peças de ${asset.name}`}
                          soDesenho
                          title="Definir o tamanho das peças e os tiles sólidos"
                          className="text-[10px] text-sz-fg-soft hover:text-sz-accent hover:underline"
                          onClick={() => onConfigureTiles(asset, 'tileset')}
                        >
                          🧩 peças
                        </AcaoDoMaterial>
                        <AcaoDoMaterial
                          icone={Grid3x3}
                          nome={`Fatiar ${asset.name} como mapa`}
                          soDesenho
                          title="Fatiar esta imagem como um mapa de tiles"
                          className="text-[10px] text-sz-fg-soft hover:text-sz-accent hover:underline"
                          onClick={() => onConfigureTiles(asset, 'tilemap')}
                        >
                          🗺️ fatiar
                        </AcaoDoMaterial>
                      </>
                    )}
                    {editTarget ? (
                      <EditInOriginButton
                        assetName={asset.name}
                        origin={editTarget.origin}
                        onClick={() => onOpenInOrigin(asset, editTarget)}
                      />
                    ) : null}
                    {isCover ? (
                      <>
                        <SeloDoMaterial tipo="premio" icone={Star}>
                          {t('assets.cover.current')}
                        </SeloDoMaterial>
                        <AcaoDoMaterial
                          icone={X}
                          nome={t('assets.cover.reset')}
                          aria-label={t('assets.cover.resetAria')}
                          title={t('assets.cover.resetHint')}
                          className="text-[10px] text-sz-fg-soft hover:text-sz-accent hover:underline"
                          onClick={() => onSetCover(null)}
                        >
                          {t('assets.cover.reset')}
                        </AcaoDoMaterial>
                      </>
                    ) : (
                      <AcaoDoMaterial
                        icone={Star}
                        nome={t('assets.cover.use')}
                        aria-label={t('assets.cover.useAria').replace('{name}', asset.name)}
                        title={t('assets.cover.useHint')}
                        className="text-[10px] text-sz-fg-soft hover:text-sz-accent hover:underline"
                        onClick={() => onSetCover(asset)}
                      >
                        {t('assets.cover.use')}
                      </AcaoDoMaterial>
                    )}
                    {isOriginUnknown(asset) ? (
                      <span className="text-xs text-sz-warn">
                        Não sei de onde veio este desenho. Traga ele de novo pelo Pinta ou pelo
                        Molda.
                      </span>
                    ) : null}
                    {lessonArt ? null : <DeleteAssetButton asset={asset} onDelete={onDelete} />}
                  </div>
                </CartaoDoMaterial>
              )
            })}
          </GradeDosMateriais>
        )}
      </ParteDosMateriais>

      {/* Com o "Trazer do Pinta" presente, a seção morre (a modal cobre a
          galeria INTEIRA, com busca). Sem o adapter (ex.: perfil que perdeu
          a posse do Pinta), a lista antiga preserva o acesso ao que já foi
          enviado. O EFEITO de sincronia da casca roda nos dois casos — ele
          alimenta o auto-update dos jogos e o "✏️ editar desenho". */}
      {personalImages ? (
        <ParteDosMateriais titulo="Meus desenhos">
          {personalImages.length === 0 ? (
            <EmptyHint>
              Desenhe no Pinta e toque em "Usar no Estúdio". Seus desenhos aparecem aqui.
            </EmptyHint>
          ) : (
            <GradeDosMateriais>
              {personalImages.map((drawing) => (
                <CartaoDoMaterial
                  key={drawing.id}
                  imagem={{ src: drawing.dataUrl, alt: drawing.name }}
                >
                  <span className="truncate font-mono text-xs text-sz-fg" title={drawing.name}>
                    {drawing.name}
                    {drawing.tilemap ? (
                      <span
                        className="ml-1 text-[9px] text-sz-fg-soft"
                        title={`mapa ${drawing.tilemap.cols}×${drawing.tilemap.rows}`}
                      >
                        🗺️ mapa
                      </span>
                    ) : null}
                  </span>
                  <div className="sz-material__acoes flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <AcaoDoMaterial
                      icone={Plus}
                      nome="Pôr no projeto"
                      className="text-xs text-sz-accent hover:underline"
                      onClick={() => onAddFromPersonal(drawing)}
                    >
                      Adicionar ao projeto
                    </AcaoDoMaterial>
                    {onEditDrawing ? (
                      <AcaoDoMaterial
                        icone={Pencil}
                        nome={`Editar ${drawing.name}`}
                        soDesenho
                        title="Abrir este desenho no Pinta (ele se atualiza nos seus jogos sozinho)"
                        className="text-xs text-sz-fg-soft hover:text-sz-accent hover:underline"
                        onClick={() => onEditDrawing(drawing.id)}
                      >
                        ✏️ Editar
                      </AcaoDoMaterial>
                    ) : null}
                    <AcaoDoMaterial
                      icone={Trash2}
                      nome={`Tirar ${drawing.name}`}
                      soDesenho
                      papel="tirar"
                      className="text-xs text-sz-error hover:underline"
                      onClick={() => onDeletePersonal(drawing)}
                    >
                      Excluir
                    </AcaoDoMaterial>
                  </div>
                </CartaoDoMaterial>
              ))}
            </GradeDosMateriais>
          )}
        </ParteDosMateriais>
      ) : null}

      {onAddFromLibrary ? (
        <ParteDosMateriais titulo="Biblioteca">
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {ASSET_LIBRARY.map((lib) => (
              <li key={lib.id}>
                <button
                  type="button"
                  title={`Adicionar "${lib.name}"`}
                  className="sz-material-pronto flex w-full flex-col items-center gap-1 rounded-md border border-sz-border bg-sz-bg p-2 hover:border-sz-accent"
                  onClick={() => onAddFromLibrary(lib)}
                >
                  <img
                    src={lib.dataUrl}
                    alt={lib.name}
                    width={40}
                    height={40}
                    loading="lazy"
                    className="h-10 w-10 object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <span className="max-w-full truncate text-[10px] text-sz-fg-soft">
                    {lib.name}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </ParteDosMateriais>
      ) : null}
    </div>
  )
}
