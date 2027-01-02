# Sonora no Kids e no Família

O editor é compartilhado por Criar, aulas e bibliotecas. A regra de faixa está em
`packages/core/src/activity-games/sonora.ts`. O Família monta o Realizador com a identidade visual
do Família, conta adulta e armazenamento separado.

| Faixa | Edição | Efeitos |
| --- | --- | --- |
| Faísca | Palco e oito casas, duração curtinha ou comprida | Troca direta com Desfazer |
| Explorador | Doze casas, duração curta, média ou longa | Ouvir o trecho antes de confirmar uma troca |
| Construtor | Uma parte de 16 passos, pulso e Juntar | Comparar com o original, trocar ou combinar |
| Inventor | Uma oitava, setas e Arranjo com duas partes | Variações da música |
| Arquiteto | Baixo, oitavas, intensidade e até três partes | Biblioteca, criação do zero, duas camadas e curva de volume |
| Visionário | Até quatro partes, grade intermediária e mixagem progressiva | Seis camadas, curvas e filtros sob demanda |
| Realizador e Família | Oito partes de até oito compassos, modo avançado, quantização e mixagem completa | Laboratório completo |

## Formatos e reprodução

- Uma sequência antiga continua em `seq` até a primeira edição das casas. A sequência nova usa
  `partes[0].camadas` e `seq` vazio. Nas três primeiras faixas, cada posição é oito vezes o passo
  mais o índice do som. A duração registra canal, posição e articulação ou passos.
- A partir do Inventor, `abrirPiano` lê a grade anterior sem regravar o original. A primeira
  edição guarda `partes[].piano` com `bars` e `notes`. O relógio usa 960 pulsos por tempo e quatro
  tempos por compasso. As listas antigas ficam vazias para haver uma única fonte de ataques.
  Sem duração explícita, a nota antiga conserva a amostra original.
- A avaliação conta ataques audíveis em instantes distintos. Prévia, WAV e Estúdio usam o mesmo
  relógio de notas, balanço e síntese. A cópia de pista leva as durações e amplia a parte de
  destino quando necessário. Timbre, efeitos e mixagem valem para a música.
- Em `laboratorio`, as sete primeiras posições correspondem aos modelos. As notas apontam para
  uma posição. Os sons pessoais têm `uid` estável. A cópia de um efeito do zero guarda em
  `fonteUid` o vínculo usado por “Usar na parte”, inclusive depois de renomear e reabrir.
- A galeria da conta fornece a biblioteca pela edição mais recente de efeitos (`bibliotecaEm`).
  Uma música conserva a versão dos sons que utiliza. Ao abrir outra, `abrirComBiblioteca`
  concilia as posições sem substituir o que já toca. A aula recebe apenas o próprio arranjo.
  O JSON exportado inclui os sons criados na música e os usados nela.
- A galeria, as versões e os arquivos da conta mantêm o envelope `v: 1`. O servidor valida
  o mesmo esquema no envio. Publicar o avaliador no Members antes dos editores Kids e Família.

## Arquivos MIDI

Na criação livre do Realizador (Kids e Família), a barra e a janela Baixar abrem
`janela-midi.jsx` sob demanda. A leitura do arquivo e a prévia acontecem no navegador.
A confirmação cria outra música com ID próprio e passa pela biblioteca e pela galeria
do perfil. A aula e as outras faixas não oferecem essas ações.

- `validar-midi.ts` limita o arquivo a 1 MiB, 64 pistas e 50 mil eventos antes de
  decodificar os blocos do arquivo. Aceitamos SMF 0 e 1 com pulsos por tempo e 4/4.
- `midi.js` separa as pistas por canal, converte as posições para 960 PPQ e reparte
  o trecho escolhido a cada oito compassos. A prévia informa adaptações. Não há
  automações de pedal nem mudanças de andamento na representação do Sonora.
- A saída SMF 1 inclui tempo, compasso e uma pista para cada destino selecionado.
  A percussão usa o canal 10. O laboratório de efeitos continua disponível em WAV.
- A validação da nova música inclui o banco de efeitos e o limite de 1 MiB do JSON
  da conta. O arquivo MIDI original não é enviado nem guardado na galeria.

## Verificação

Rodar os testes de Sonora no core e no member-shell, `tests/sonora-livre.test.tsx` e
`node tests/sonora-browser.mjs` no community-kids e
`node tests/ferramenta-original-browser.mjs` no familia.
