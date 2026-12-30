import { SONORA } from '@sistemazero/core/activity-games/sonora'
import {
  Botao,
  desde,
  Foto,
  Janela,
  Linha,
  Lista,
  quandoFoi,
  TelaDoAdulto,
  useChamarAdulto,
} from '@sistemazero/ui/kids'
import { Dizer, JanelaDoZappy } from '@sistemazero/ui/kids/galeria'
import { Check, Download, History, Music, Pencil, Plus, Trash2 } from 'lucide-react'
import { BotaoDeOuvir } from './botao-de-ouvir'
import { Capa, capaDe } from './capa-guardada'
import { estaSoAqui } from './galeria'
import { LETRAS } from './lateral'
import { canais, efeitos, tipos } from './motor.js'
import { corDoSom, iconeDoSom } from './pistas'

/** "Sua música ficou pronta!", com a capa dela. Diz a verdade de onde ela está guardada. */
export function MusicaPronta({
  p,
  faixa,
  estado,
  ouvindo,
  aoOuvir,
  aoBaixar,
  aoFechar,
  aoSair,
  tentar,
}) {
  const falhou = estado === 'falhou'
  const frase = falhou
    ? 'Ela continua aberta aqui. Tente guardar de novo antes de sair.'
    : estaSoAqui(estado)
      ? 'Ela está guardada só neste computador.'
      : estado === 'guardando'
        ? 'Estou guardando na sua conta.'
        : desde(faixa, 'construtor')
          ? 'Para usar num jogo, abra o Estúdio e toque em Materiais, Sons e Trazer do Sonora.'
          : faixa === 'explorador'
            ? 'Ela está guardada na sua conta.'
            : ''
  return (
    <JanelaDoZappy
      titulo={falhou ? 'A música ainda não foi guardada' : 'Sua música ficou pronta!'}
      frase={frase}
      jeito={falhou ? 'thinking' : 'celebrating'}
      foto={<Capa musica={p} />}
      largura="larga"
      aEsquerda={false}
      onFechar={aoFechar}
      acoes={
        <>
          {falhou ? (
            <Botao papel="denovo" grande onClick={tentar}>
              Tentar guardar de novo
            </Botao>
          ) : (
            <Botao papel="seguir" grande icone={Music} onClick={aoSair}>
              Minhas músicas
            </Botao>
          )}
          <BotaoDeOuvir grande tocando={ouvindo === p} aoTocar={() => aoOuvir(p)}>
            Ouvir a música
          </BotaoDeOuvir>
          <Botao papel="outro" grande icone={Download} onClick={aoBaixar}>
            Baixar
          </Botao>
          <Botao papel="outro" grande icone={Pencil} onClick={aoFechar}>
            Continuar criando
          </Botao>
        </>
      }
    />
  )
}

const COM_ADULTO = 'Baixar com um adulto'
const O_ARQUIVO = 'A música vira um arquivo de som neste computador. Um adulto ajuda a guardar.'

/** Até o Explorador, quem guarda um arquivo no computador é um adulto. */
export function PedirUmAdulto({ faixa, aoBaixar, aoFechar }) {
  const chamar = useChamarAdulto()
  const acoes = (
    <>
      <Botao papel="seguir" grande icone={Download} onClick={aoBaixar}>
        Baixar
      </Botao>
      <Botao papel="outro" grande onClick={aoFechar}>
        Agora não
      </Botao>
    </>
  )
  if (faixa === 'faisca')
    return (
      <JanelaDoZappy
        titulo={COM_ADULTO}
        frase={O_ARQUIVO}
        jeito="speaking"
        onFechar={aoFechar}
        acoes={
          <>
            {acoes}
            {chamar?.({})}
          </>
        }
      />
    )
  return (
    <TelaDoAdulto
      titulo={COM_ADULTO}
      ouvir={<Dizer frases={[COM_ADULTO, O_ARQUIVO]} />}
      acoes={acoes}
      onFechar={aoFechar}
    >
      {O_ARQUIVO}
    </TelaDoAdulto>
  )
}

/** A música inteira ou só um efeito, cada um com o nome do que vai baixar. */
export function JanelaDeBaixar({ p, faixa, temSom, fx, aoEscolher, aoBaixar, recado, aoFechar }) {
  const inteira = desde(p.band, 'inventor')
    ? 'A música inteira, com todas as partes.'
    : 'A música inteira.'
  return (
    <Janela
      titulo="Baixar"
      largura="larga"
      onFechar={aoFechar}
      ouvir={
        <Dizer
          frases={[
            'Baixar',
            inteira,
            'Só um efeito, para o seu jogo.',
            ...efeitos.map((n) => `${n}.`),
          ]}
        />
      }
    >
      <div className="son-janela" data-band={faixa}>
        <div className="son-baixar">
          <Foto src={capaDe(p)} className="son-capa" />
          <span className="kz-item__texto">
            <b className="kz-nome">{p.nome}</b>
            <span className="kz-apoio">
              {temSom ? inteira : 'Ponha um som para baixar a música.'}
            </span>
          </span>
          <Botao papel="seguir" icone={Download} disabled={!temSom} onClick={() => aoBaixar()}>
            Baixar música
          </Botao>
        </div>
        {temSom && (
          <>
            <h3 className="kz-nome">Baixar só uma pista</h3>
            <div className="kz-acoes">
              {canais.map((nome, i) =>
                p.seq.some(([c]) => i === c) || p.partes.some((b) => b[tipos[i]].length) ? (
                  <Botao
                    key={nome}
                    papel="outro"
                    icone={Download}
                    onClick={() => aoBaixar(undefined, i)}
                  >
                    {nome}
                  </Botao>
                ) : null,
              )}
            </div>
          </>
        )}
        <h3 className="kz-nome">Só um efeito, para o seu jogo</h3>
        <div className="son-escolhas" data-efeitos="">
          {efeitos.map((nome, i) => {
            const Icone = iconeDoSom(2, i)
            return (
              <button
                type="button"
                key={nome}
                className="son-ficha"
                aria-pressed={i === fx}
                onClick={() => aoEscolher(i)}
              >
                <span className="son-bolinha" style={{ '--cor': corDoSom(false, i) }}>
                  <Icone aria-hidden="true" />
                </span>
                <span>{nome}</span>
              </button>
            )
          })}
        </div>
        <div className="kz-acoes">
          <Botao papel="outro" icone={Download} onClick={() => aoBaixar(fx)}>
            Baixar o efeito {efeitos[fx]}
          </Botao>
        </div>
        <p role="status" className="kz-apoio">
          {recado}
        </p>
      </div>
    </Janela>
  )
}

const ATE_DOZE = 'Guarde até 12 versões para voltar a uma ideia anterior.'

/** Cada versão com a capa dela, e dá para ouvir antes de voltar. */
export function JanelaDeVersoes({
  versoes,
  ouvindo,
  aoOuvir,
  aoGuardar,
  aoVoltar,
  recado,
  aoFechar,
}) {
  return (
    <Janela
      titulo="Versões da música"
      largura="larga"
      frase={ATE_DOZE}
      onFechar={aoFechar}
      ouvir={<Dizer frases={['Versões da música', ATE_DOZE]} />}
    >
      <div className="son-janela">
        <div>
          <Botao papel="seguir" icone={Plus} onClick={aoGuardar}>
            Guardar esta versão
          </Botao>
        </div>
        <p role="status" className="kz-apoio">
          {recado}
        </p>
        {versoes.length ? (
          <Lista juntas>
            {versoes.map(({ data, p }) => (
              <Linha
                key={data}
                className="son-versao"
                figura={<Foto src={capaDe(p)} className="son-capa" />}
                nome={p.nome}
                frase={quandoFoi(data, { hora: true })}
                lado={
                  <span className="son-versao__acoes">
                    <BotaoDeOuvir tocando={ouvindo === p} aoTocar={() => aoOuvir(p)} />
                    <Botao papel="outro" icone={History} onClick={() => aoVoltar(p)}>
                      Voltar para esta
                    </Botao>
                  </span>
                }
              />
            ))}
          </Lista>
        ) : null}
      </div>
    </Janela>
  )
}

export function TirarParte({ parte, aoTirar, aoFechar }) {
  return (
    <Janela
      titulo={`Excluir a parte ${LETRAS[parte]}?`}
      frase="Todos os sons desta parte saem. Se mudar de ideia, toque em Desfazer."
      onFechar={aoFechar}
      acoes={
        <>
          <Botao papel="tirar" icone={Trash2} onClick={aoTirar}>
            Excluir parte
          </Botao>
          <Botao papel="outro" onClick={aoFechar}>
            Agora não
          </Botao>
        </>
      }
    />
  )
}

/** A dica do que está aberto. Na ajuda da aula e do adulto, com o resto do que dá para fazer. */
export function ComoUsar({ p, dica, completa, aoFechar }) {
  const { sequencia, partes, mixagem } = SONORA[p.band]
  const mais = !completa
    ? []
    : sequencia
      ? [
          `Cada pista tem ${sequencia} casas. Escolha uma casa e toque em outro som para trocar. Para apagar, escolha Tirar.`,
          'Aperte Tocar para escutar tudo!',
        ]
      : [
          'Escolha uma nota e arraste a borda para mudar a duração ou use os botões. Toque em Tirar para apagar. No ritmo e nos efeitos, toque de novo na casa para apagar.',
          'No teclado, as letras de A até K tocam as notas.',
          partes > 1 &&
            `Crie até ${partes} partes. Elas tocam em ordem, de A até ${LETRAS[partes - 1]}.${
              mixagem ? ' Abra Mixagem para ajustar as pistas.' : ''
            }`,
        ].filter(Boolean)
  const titulo = completa ? 'Como usar o Sonora' : 'Dica do Zappy'
  return (
    <JanelaDoZappy
      titulo={titulo}
      frase={dica}
      jeito="speaking"
      onFechar={aoFechar}
      acoes={(fechar) => (
        <Botao papel="seguir" icone={Check} onClick={fechar}>
          Entendi
        </Botao>
      )}
    >
      {mais.map((frase) => (
        <p key={frase} className="kz-janela__frase">
          {frase}
        </p>
      ))}
    </JanelaDoZappy>
  )
}
