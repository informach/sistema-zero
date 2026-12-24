# Defeitos de acabamento apontados pela Helena em 24/12/2026

Vistos nos jogos de Computação da Faísca. Causas lidas no código da `origin/staging` (`82f415fbe8`).

| Defeito | Causa | Regra no padrão |
| --- | --- | --- |
| O "check" do Conferir sai preenchido | `packages/community-kids/public/computacao-faisca/style.css:544`: a regra que pinta o ícone de botões só com ícone também pega o Conferir, porque texto solto não conta como elemento | Ícone de traço nunca recebe preenchimento |
| Zappy no desenho 3D antigo | A imagem no servidor já é a flat 2D desde `90fd55bc7e` (24/12, 09h14). O navegador guarda a antiga por um dia, porque o endereço `/zappy/*.webp` não mudou | Zappy sempre flat 2D. Imagem trocada ganha endereço novo |
| Bico do balão solto | `packages/community-kids/public/computacao-faisca/style.css:376`: a ponta é um quadrado girado sem borda | O bico tem a mesma borda do balão |
| A voz muda no meio do jogo | Provável, ainda não confirmado: quando o áudio da frase não vem do servidor, `use-narracao-zappy.tsx` usa a voz do navegador | Nenhuma fala do Zappy sai em outra voz; as falas dos jogos ficam geradas antes |
| A Bia em outro desenho | Cena própria do jogo "A campainha" (Intermediário) | Nas cenas entram Dedé e Debinha em flat 2D |

Os jogos de Computação são pacotes separados em `public/computacao-*`, com estilo próprio, fora das peças do app.
É por isso que consertar um não conserta os outros.

## Desafio final das trilhas (Computação, Faísca)

| Defeito | Causa | Regra no padrão |
| --- | --- | --- |
| Lista, ficha e tentativa em três desenhos, com dois "Começar" e três "Voltar" | O desafio não é reconhecido como jogo (`activity-sheet.tsx:354`) e cai na página genérica; a lista é a de `band-tracks/library-step.tsx` | A etapa abre direto na tela de jogo da faixa, com um "Vamos!" só |
| A tela pisca depois do Começar | Entram duas esperas diferentes, uma depois da outra: o esqueleto geral das páginas (`app/(app)/loading.tsx`, que não tem o desenho desta tela) e a espera da atividade (`activity-sheet.tsx:219`, fundo creme). Só então vem a ficha. Lido no código, falta ver rodando | Uma espera só, na mesma moldura da tela que vai abrir |
| Cartões só com texto e "Níveis 0 a 1", "Em andamento", "Situação 1" | `activity-player.tsx` mostra dados da equipe | Na Faísca, figura em toda opção e nenhuma palavra técnica |

## Dentro das ferramentas

| Defeito | Causa | Regra no padrão |
| --- | --- | --- |
| A tela do Pinta na proposta estava velha e no meio, com sobra dos lados | Era uma foto de antes das Carinhas, encaixada na prancha. No app o editor já vai de borda a borda | O trabalho ocupa a tela toda nas quatro ferramentas. A prancha é refeita quando a ferramenta muda |
| "Peças" e "Carinhas" têm o mesmo ícone de rosto | `pinta/.../faisca/icones.tsx` (peças) e `Smile` em `Carinhas.tsx` | Um ícone, um significado. Peças usa o quebra-cabeça; Carinhas usa o rosto e tem o nome escrito |
| As opções do lápis flutuam por cima do desenho | `.pin-faisca-opcoes` com `position: absolute` | Opções e poses ficam ao lado da folha |
| A alça do menu cobre o primeiro botão das ferramentas | Posição da alça na proposta | Nas ferramentas a alça fica embaixo e nunca cobre um botão |
| Tamanho e giro da carinha são barras finas | `.pf-tools` em `ui/src/styles/character-face.css` | Na Faísca, botões grandes: Maior, Menor, Girar |

Carinhas (Pinta e Molda) entram em todas as faixas, com a mesma janela: a fonte é `packages/pinta/CARINHAS.md` e
`packages/molda/CARINHAS.md`.

## Avisos de outras frentes

- Janela "Enviar o seu projeto?" do Explorador (`studio-block.tsx`): a pergunta passou a ser "Como foi montar o seu jogo?
  (opcional)", e o vídeo de O robô explorador mostra essa frase. Na prancha AulaEnviar, usar a mesma pergunta. Antes de
  redesenhar a janela, avisar a sessão de O robô explorador, porque a cena do vídeo precisa ser recapturada.

## Ferramentas no Realizador (24/12/2026)

- No Realizador, as **quatro** ferramentas (Estúdio, Pinta, Molda e Pensa) são as originais, sem personalização de faixa,
  com a galeria original. Hoje o app faz isso em Estúdio, Pinta e Molda (`creatorToolIsOriginalForBand`); o Pensa ainda
  abre com a tabela da faixa e passa a abrir no original.
- Toda função nova das ferramentas entra também na tela original (exemplo: Carinhas no Pinta e no Molda).
