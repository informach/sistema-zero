import { Music, Upload } from 'lucide-react'
import type { JSX } from 'react'
import type { ProjectAsset } from '#core'
import { Button } from '#ui'
import type { PgzeroAudioRole } from '../../../core/pgzeroMediaPaths'
import {
  AssetNameInput,
  AssetRow,
  type AssetsTabCommon,
  DeleteAssetButton,
  EmptyHint,
  ParteDosMateriais,
} from './common'

export interface SoundsTabProps extends AssetsTabCommon {
  sounds: ProjectAsset[]
  allowUpload: boolean
  busy: boolean
  /** Pygame Zero keeps short sounds and songs in different folders: two doors. */
  pgzero?: boolean
  /** Raylib too (sounds/ and music/), and the code opens them by path. */
  raylib?: boolean
  onOpenSonora?: () => void
  onUpload: (role?: PgzeroAudioRole) => void
}

/**
 * Aba "Sons". Antes deste lote o som não tinha porta própria — morava atrás da
 * palavra "Imagens", numa seção que só existia QUANDO JÁ HAVIA sons: quem ainda
 * não tinha nenhum não via nada sobre som em lugar nenhum.
 */
export function SoundsTab({
  sounds,
  allowUpload,
  busy,
  pgzero = false,
  raylib = false,
  onOpenSonora,
  onUpload,
  onRename,
  onDelete,
  codeNameOf,
}: SoundsTabProps): JSX.Element {
  return (
    <div className="flex flex-col gap-4">
      {onOpenSonora ? (
        <Button
          variant="primary"
          papel="projeto"
          icone={Music}
          size="sm"
          disabled={busy}
          onClick={onOpenSonora}
        >
          Trazer do Sonora
        </Button>
      ) : null}
      {allowUpload && (pgzero || raylib) ? (
        <div className="flex flex-col items-start gap-2">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              papel="projeto"
              icone={Upload}
              size="sm"
              disabled={busy}
              onClick={() => onUpload('sound')}
            >
              {busy ? 'Processando…' : '🔊 Enviar som curto'}
            </Button>
            <Button
              variant="primary"
              papel="projeto"
              icone={Upload}
              size="sm"
              disabled={busy}
              onClick={() => onUpload('music')}
            >
              {busy ? 'Processando…' : '🎵 Enviar música'}
            </Button>
          </div>
          {raylib ? (
            <p className="text-xs text-sz-fg-mute">
              Som curto vai para a pasta sounds e abre com load_sound('sounds/nome.wav'). Música vai
              para a pasta music e abre com load_music_stream('music/nome.mp3'). WAV, OGG, MP3 ou
              FLAC, até 5 MB por arquivo.
            </p>
          ) : (
            <p className="text-xs text-sz-fg-mute">
              Som curto (WAV ou OGG) vai para a pasta sounds e toca com sounds.nome.play(). Música
              (MP3 ou OGG) vai para a pasta music e toca com music.play('nome'). Até 5 MB por
              arquivo.
            </p>
          )}
        </div>
      ) : allowUpload ? (
        <div className="flex flex-col items-start gap-2">
          <Button
            variant="primary"
            papel="projeto"
            icone={Upload}
            size="sm"
            disabled={busy}
            onClick={() => onUpload()}
          >
            {busy ? 'Processando…' : '🔊 Enviar som'}
          </Button>
          {/* O que cabe, ANTES do envio. A dúvida veio da dona do produto ("qual
              tipo de som aceita, quanto tempo?") e o WAV é a armadilha: pelo
              mesmo som ele ocupa ~10× o de um mp3, então 1 minuto já estoura
              enquanto o mp3 aguenta uns 5. O erro de teto já existia, mas só
              aparecia DEPOIS de escolher o arquivo. */}
          <p className="text-xs text-sz-fg-mute">
            Som: mp3, wav, ogg ou m4a, até 5 MB por arquivo. Um mp3 cabe com uns 5 minutos; um wav,
            só uns 30 segundos (ele ocupa bem mais pelo mesmo som).
          </p>
        </div>
      ) : null}

      <ParteDosMateriais titulo="No projeto">
        {sounds.length === 0 ? (
          <EmptyHint>
            {allowUpload
              ? 'Nenhum som ainda. Envie um do computador aqui em cima; depois use o nome dele no bloco "Carregar o som".'
              : 'Nenhum som ainda. Os sons deste projeto já vêm escolhidos.'}
          </EmptyHint>
        ) : (
          <ul className="flex flex-col gap-2">
            {sounds.map((asset) => (
              <AssetRow key={asset.id}>
                <span className="text-lg" aria-hidden>
                  🔊
                </span>
                <AssetNameInput
                  asset={asset}
                  what="o som"
                  onRename={onRename}
                  codeName={codeNameOf?.(asset)}
                  className="min-w-0 flex-1"
                />
                {/* biome-ignore lint/a11y/useMediaCaption: efeito sonoro de jogo, sem fala/legenda */}
                <audio src={asset.dataUrl} controls preload="none" className="h-8 max-w-[46%]" />
                <DeleteAssetButton asset={asset} onDelete={onDelete} />
              </AssetRow>
            ))}
          </ul>
        )}
      </ParteDosMateriais>
    </div>
  )
}
