'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { MORADA_CATALOG, moradaFileUrl } from '@sistemazero/core/morada'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardPaste,
  Copy,
  Download,
  Move,
  Palette,
  RotateCcw,
  RotateCw,
} from 'lucide-react'
import { useState } from 'react'
import {
  Amostras,
  Botao,
  BotaoComFigura,
  desde,
  Fechar,
  PecaDaLoja,
  Prateleira,
  Recolhivel,
  Setas,
} from '../../kids'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import type { MoradaRoomControls, ParteDaPeca, PecaEscolhida } from './morada-room-controls'
import { CORES_DA_PECA } from './quarto-textos'
import { RoomShopThumbnail } from './room-shop-thumbnail'

/** O painel da peça escolhida: o lugar, a cor, em cima de quê, e o pé com girar e tirar. */

interface PropsDaPeca {
  c: MoradaRoomControls
  peca: PecaEscolhida
  faixa: AgeBand
}

export function MexerNaPeca({ c, peca, faixa }: PropsDaPeca) {
  const faisca = faixa === 'faisca'
  const como = peca.onde === 'wall' ? 'Arraste ou use os botões.' : 'Arraste ou use as setas.'
  return (
    <>
      <div className="kz-item">
        <RoomShopThumbnail src={peca.figura} className="kz-item__peca" />
        <span className="kz-item__texto">
          <h2 className="kz-nome">{peca.nome}</h2>
          {faisca ? null : (
            <span className="kz-apoio">
              {peca.emCimaDe ? `Está em cima de: ${peca.emCimaDe.toLowerCase()}.` : como}
            </span>
          )}
        </span>
        <ZappyOuvirButton
          textos={faisca ? ['O que você quer fazer com esta peça?'] : ['A peça escolhida.', como]}
          compacto
        />
        <Fechar rotulo="Fechar a peça" onClick={c.soltar} />
      </div>
      {faisca ? (
        <MexerDaFaisca c={c} peca={peca} />
      ) : (
        <div className="kz-rola">
          <Lugar c={c} peca={peca} />
          <Cores c={c} peca={peca} faixa={faixa} />
          <EmCimaDe c={c} peca={peca} faixa={faixa} />
        </div>
      )}
    </>
  )
}

/** Quatro botões cheios, um embaixo do outro. As cores só aparecem quando a criança pede. */
function MexerDaFaisca({ c, peca }: Omit<PropsDaPeca, 'faixa'>) {
  const [cores, setCores] = useState(false)
  return (
    <div className="kz-rola">
      <Botao papel="outro" cheio icone={Move} onClick={c.pegarNaMao}>
        Mudar de lugar
      </Botao>
      <Botao papel="outro" cheio icone={RotateCw} aria-label="Girar a peça" onClick={c.virar}>
        Girar
      </Botao>
      {peca.trocaCor ? (
        <Botao
          papel="outro"
          cheio
          icone={Palette}
          aria-expanded={cores}
          onClick={() => setCores(!cores)}
        >
          Mudar a cor
        </Botao>
      ) : null}
      {cores ? <CoresDaPeca escolhida={peca.cor} onEscolher={c.pintar} /> : null}
      <BotaoComFigura acao="tirar" className="kz-botao--cheio" onClick={c.tirar}>
        Tirar do quarto
      </BotaoComFigura>
    </div>
  )
}

function Lugar({ c, peca }: Omit<PropsDaPeca, 'faixa'>) {
  const altura = peca.altura ? (
    <>
      <Botao papel="outro" icone={ChevronUp} onClick={c.subir}>
        Mais alto
      </Botao>
      <Botao papel="outro" icone={ChevronDown} onClick={c.descer}>
        Mais baixo
      </Botao>
    </>
  ) : null
  if (peca.onde !== 'wall')
    return (
      <>
        <Setas rotulo="Mudar de lugar" onMover={c.mover} />
        {altura ? <div className="kz-dois">{altura}</div> : null}
      </>
    )
  return (
    <fieldset aria-label="Mudar de lugar" className="kz-dois">
      {altura}
      <Botao papel="outro" icone={ChevronLeft} onClick={() => c.mover('esquerda')}>
        Esquerda
      </Botao>
      <Botao papel="outro" icone={ChevronRight} onClick={() => c.mover('direita')}>
        Direita
      </Botao>
    </fieldset>
  )
}

/** As cinco cores e, do Construtor em diante, "Outra cor", com o seletor do aparelho. */
function CoresDaPeca({
  escolhida,
  onEscolher,
  outra = false,
}: {
  escolhida: string | null
  onEscolher: (cor: string) => void
  outra?: boolean
}) {
  const agora = escolhida?.toLowerCase()
  return (
    <Amostras
      rotulo="A cor"
      opcoes={CORES_DA_PECA.map((cor) => ({
        id: cor.hex,
        nome: cor.nome,
        fundo: cor.hex,
        clara: 'clara' in cor,
      }))}
      escolhida={CORES_DA_PECA.find(({ hex }) => hex === agora)?.hex ?? null}
      onEscolher={onEscolher}
    >
      {outra ? (
        <label className="kz-botao kz-botao--branco kz-amostras__outra">
          <Palette strokeWidth={3} aria-hidden />
          <span>Outra cor</span>
          <input
            type="color"
            value={agora?.startsWith('#') ? agora : CORES_DA_PECA[0].hex}
            onChange={(evento) => onEscolher(evento.target.value)}
          />
        </label>
      ) : null}
    </Amostras>
  )
}

function Cores({ c, peca, faixa }: PropsDaPeca) {
  const completa = desde(faixa, 'construtor')
  const [aberta, setAberta] = useState<string | null>(null)
  if (!(peca.trocaCor || (completa && peca.partes.length))) return null
  // Sem uma parte escolhida, a cor vai para a peça toda (a família de cor principal dela).
  const alvo = completa
    ? (peca.partes.find(({ id }) => id === aberta) ??
      (peca.partes.length === 1 || !peca.trocaCor ? peca.partes[0] : undefined))
    : undefined
  return (
    <>
      {completa && peca.partes.length > 1 ? (
        <>
          <h3 className="kz-nome">Qual parte</h3>
          <Amostras
            rotulo="Qual parte"
            opcoes={peca.partes.map(({ id, nome, cor }) => ({
              id,
              nome,
              fundo: cor ?? 'var(--sz-ground)',
              clara: true,
            }))}
            escolhida={alvo?.id ?? null}
            onEscolher={(id) => setAberta(id === aberta ? null : id)}
          />
        </>
      ) : null}
      <h3 className="kz-nome">
        {alvo && peca.partes.length > 1 ? `A cor: ${alvo.nome}` : 'A cor'}
      </h3>
      <CoresDaPeca
        escolhida={alvo ? alvo.cor : peca.cor}
        onEscolher={(cor) => (alvo ? c.vestir(alvo.id, { color: cor }) : c.pintar(cor))}
        outra={completa}
      />
      {alvo && alvo.textura !== undefined ? <Texturas parte={alvo} onVestir={c.vestir} /> : null}
      {completa ? (
        <div className="kz-dois">
          <Botao papel="outro" icone={Copy} onClick={c.copiarCores}>
            Copiar cores
          </Botao>
          {c.colarCores ? (
            <Botao papel="outro" icone={ClipboardPaste} onClick={c.colarCores}>
              Colar cores
            </Botao>
          ) : null}
          <Botao papel="outro" icone={RotateCcw} onClick={c.comoVeio}>
            Cores de antes
          </Botao>
        </div>
      ) : (
        <div>
          <Botao papel="outro" icone={RotateCcw} onClick={() => c.pintar(null)}>
            A cor de antes
          </Botao>
        </div>
      )}
    </>
  )
}

/** Fechado de começo: são dezenas, e a cor resolve quase tudo. */
function Texturas({
  parte,
  onVestir,
}: {
  parte: ParteDaPeca
  onVestir: MoradaRoomControls['vestir']
}) {
  return (
    <Recolhivel titulo="A textura">
      <Prateleira rotulo="A textura" colunas={3}>
        <PecaDaLoja
          nome="Sem textura"
          figura={
            <span
              className="kz-peca__cor"
              style={{ background: parte.cor ?? 'var(--sz-ground)' }}
            />
          }
          escolhida={!parte.textura}
          onClick={() => onVestir(parte.id, parte.cor ? { color: parte.cor } : {})}
        />
        {Object.values(MORADA_CATALOG.textures).map(({ id, label, file }) => (
          <PecaDaLoja
            key={id}
            nome={label}
            figura={<RoomShopThumbnail src={moradaFileUrl(file)} className="kz-peca__cor" />}
            escolhida={parte.textura === id}
            onClick={() => onVestir(parte.id, { texture: id })}
          />
        ))}
      </Prateleira>
    </Recolhivel>
  )
}

function EmCimaDe({ c, peca, faixa }: PropsDaPeca) {
  return (
    <>
      {desde(faixa, 'construtor') && peca.apoios.length ? (
        <>
          <h3 className="kz-nome">Colocar em cima de</h3>
          <Prateleira rotulo="Colocar em cima de" colunas={3}>
            {peca.apoios.map(({ id, nome, figura, aqui }) => (
              <PecaDaLoja
                key={id}
                nome={nome}
                figura={<RoomShopThumbnail src={figura} />}
                estado={aqui ? 'Está aqui' : 'Livre'}
                escolhida={aqui}
                onClick={() => {
                  if (!aqui) c.porEmCimaDe(id)
                }}
              />
            ))}
          </Prateleira>
        </>
      ) : null}
      {peca.emCimaDe ? (
        <Botao papel="outro" cheio icone={Download} onClick={c.paraOChao}>
          Pôr no chão
        </Botao>
      ) : null}
    </>
  )
}

/** Sempre à vista, embaixo do painel. Na Faísca os botões já estão todos no painel. */
export function PeDaPeca({ c, peca }: Omit<PropsDaPeca, 'faixa'>) {
  return (
    <>
      <div className="kz-dois">
        <Botao papel="outro" icone={RotateCw} aria-label="Girar a peça" onClick={c.virar}>
          Girar
        </Botao>
        {peca.copia ? (
          <Botao papel="outro" icone={Copy} onClick={c.maisUma}>
            Mais uma
          </Botao>
        ) : null}
      </div>
      <BotaoComFigura acao="tirar" className="kz-botao--cheio" onClick={c.tirar}>
        Tirar do quarto
      </BotaoComFigura>
    </>
  )
}
