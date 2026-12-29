# Integração local das MP-30 e MP-31 em 02/12/2026

Base anterior: `9b3c24e45`, na worktree `sistema-zero-multiplayer-20261129`, branch `feat/multiplayer-completo-20261129`. Integração local, sem push, deploy, banco remoto ou ativação do complemento.

## Entregas incorporadas

Os nove commits da persistência local da MP-31, de `6d3c1fef3` a `162c0fd2b`, foram incorporados como `5afe68b21` a `f52727ec8`. Incluem mapa de fonte e rótulos Python, registro opcional no documento v3, leitores, fluxos locais e conversão com backup. Os três commits da paleta, `b7719c32c`, `05909c1b2` e `9c4418425`, entraram como `46e97eb76`, `7c21eca32` e `6a52e4447`. Não houve conflito de merge nem alteração do financeiro por essas entregas.

## Achados reproduzidos e corrigidos na integração

1. **Identificador de sala no documento.** O filtro omitia `roomId`, um campo real de `RoomBinding`. Três testes dos fluxos de gravação, exportação e comunicação com o host falharam antes da correção. O campo agora sai da metadata de sessão; o código da criança permanece intacto. O fixture inclui esse identificador explicitamente, sem depender só da lista do próprio filtro.
2. **Conversão durante uma abertura pendente.** A guarda consultava somente editores já abertos. A conversão agora confere também `beginProjectOpening` no escopo capturado.
3. **Conversão enquanto o editor abre durante o hash.** Depois do preparo assíncrono, a operação podia promover o documento por baixo do editor. A disponibilidade é reconferida na decisão síncrona da mesma transação IndexedDB que compara e grava documento e backup. Os dois novos casos falharam antes da correção; ambos verificam que todos os registros originais permanecem iguais.
4. **Zappy abria uma seção de outro ramo.** O fallback global por nome escolhia a primeira seção homônima. A procura agora fica no ramo indicado, ignora a categoria de busca e recusa correspondências ambíguas. Quatro testes novos falharam antes e passaram depois.
5. **Zappy fechava a seção já selecionada.** A conferência com Blockly real no Chromium reproduziu o problema ao percorrer os 45 blocos: `setSelectedItem` alterna a seleção quando recebe o item atual. O tutor agora mantém a seção aberta. O teste unitário novo falhou antes e passou depois; o percurso real passou depois nos três navegadores.

Também foram corrigidas as incompatibilidades de tipos dos testes novos, sem `any` ou casts para ocultar dados inválidos. O teste de regras reabertas usa `validateRules` antes de comparar bytes canônicos. Duas asserções da paleta passaram a comparar listas de strings com o mesmo conteúdo, sem alterar a expectativa.

Dois testes do compilador juntavam muitas invocações independentes de CPython sob o mesmo prazo padrão de cinco segundos. Na execução agrupada ocorreram timeouts; o mesmo arquivo isolado passava. Cada entrada negativa agora é um caso parametrizado separado. Foram conservadas as 105 asserções, sem aumentar prazo, enfraquecer negativas ou substituir o Python real. O arquivo passou com 36 testes; o grupo de 250 arquivos de extensões passou com 5.672 testes antes da incorporação da paleta. A execução conjunta posterior é registrada abaixo.

## Paleta e conferência visual

São cinco subcategorias e 31 operações comuns. Os 45 blocos Python incluem dez variantes de regra e quatro peças de valor necessárias ao contrato atual de codecs. Elas permanecem visíveis junto do conceito correspondente, preservando ids e encaixes. Os dois codecs internos continuam fora da paleta. A contagem de operações não foi confundida com a contagem de blocos.

Um fixture local montou o construtor de toolbox, os codecs, os defaults de blocos, o tema Kids e o tutor reais em um `WorkspaceSvg` do Blockly. Ele não instalou o complemento nem fabricou aprovação de release. A conferência percorreu as 11 seções, comparou a ordem dos blocos apresentados com o catálogo, abriu os 45 blocos pelo tutor e verificou os caminhos de busca de tela e regra. Passou em Chromium, Firefox e WebKit, com layouts vertical de 1440 × 1000 e horizontal de 620 × 900, sem erros de página ou console.

Evidência: [recibos por navegador](MP-30-paleta-navegador.json), [paleta de regras](MP-30-paleta-regras.png) e [layout estreito](MP-30-paleta-estreita.png). Isso verifica a superfície isolada do Blockly; não equivale ao aceite da jornada do editor com uma release MP-22 nem a uma medição em aparelho físico.

A superfície de regras ainda mostra entradas técnicas como `public`, `input` e o dicionário do tipo compartilhado. Os rótulos de direção, pulo e política de troca de dono estão em português; os encaixes divergem dos do JavaScript. Esta integração não muda silenciosamente o contrato desses blocos. A autoria infantil final e sua curadoria continuam sendo requisito do aceite, junto da configuração e da integração reais. Não chamar a versão completa de pronta com base nas imagens.

## Verificação

Python dos ensaios: CPython 3.14.2 indicado por `STUDIO_MULTIPLAYER_PYTHON`, não o Python padrão 3.13 do computador. Bun 1.3.11 e TypeScript 5.9.3. A simulação WASM real está disponível nesta worktree; o caso que a sessão externa não pôde executar por falta do artefato passou aqui.

Antes da última entrega da paleta, foram concluídos:

| Área | Resultado |
| --- | --- |
| Core, testes e Multiplayer | 1.063 passam, zero falhas, 81 arquivos |
| Members completo | 3.097 passam, 895 pulados, zero falhas, 453 arquivos |
| studio-runtime completo | 449 passam, 56 pulados, zero falhas, 78 arquivos |
| Tipos completos | Core, Studio, Members, Admin, studio-runtime e testes do runtime aprovados |
| Persistência e migração, sete arquivos afetados | 101 passam, zero falhas |

Os testes pulados não contam como prova SQL ou nativa. Não houve migration de banco nesta integração. Recibos locais em `.cache/mp31-{core-regression,members-regression,studio-runtime-full}.log` e `.cache/mp31-*-types.log`.

Após a paleta, os testes dirigidos de catálogo (37), seleção (8), ida e volta (6) e tutor (11) passaram. A nova conferência completa de tipos do Estúdio passou, sem erros, em `.cache/mp31-studio-types-combined.log`.

**Qualificação conjunta encerrada:** `bun --no-env-file run test`, com CPython 3.14.2 configurado, passou com **13.094 testes, sete pulados, zero falhas e 438.927 asserções**, somados os resultados reportados pelos 183 processos isolados do runner oficial. A seleção cobriu os 1.031 arquivos de teste. Não houve exclusão de arquivo, mudança do runner nem aumento de timeout. Recibo: `.cache/mp31-studio-full-combined.log`, código de saída zero. O teste do tutor na execução conjunta já contém os 11 casos finais.

A integração do painel Zappy foi repetida no código final: 36 testes, 91 asserções, zero falhas, em `.cache/mp31-zappy-integration-final.log`. `check:python-visual-examples`, Biome dos 12 arquivos TS/JSON afetados e `git diff --check` também passaram. A parte local entregue das MP-30/31 fica validada; as tarefas inteiras permanecem abertas pelos itens abaixo.

Os arquivos `python-playtest.generated.mjs` e `validation-profile.json` foram regenerados pelo comando oficial `gen:validation-profile`; `check:validation-profile` passou. Um candidato local da distribuição Python foi construído pelo gerador oficial: 129 arquivos, hash `23e459c668de969d17016509c576519342443a58fa9365c14e148f1d476dccb6`. Nenhuma release congelada foi regravada ou publicada, e esse candidato não representa homologação MP-22.

## Fronteiras e próximos passos

- MP-30 continua parcial: aprovação dos ids, módulo/ponte Python, release que declara o complemento e jornada integrada da MP-22.
- MP-31 continua parcial: publicação com recompilação e recibo no servidor, hashes qualificados, revisão retida da MP-27, migração de referências na troca de motor e telas/configuração. O servidor deve distinguir formato futuro antes de qualquer ativação de escrita.
- Todos os leitores do documento precisam estar publicados com o novo esquema antes que uma tela grave o campo. Esta entrega não ativa essa escrita.
- A frente externa recebeu somente o [núcleo local e painel isolado da MP-32](MP-32-tarefa-simulador-20261202.md). A integração com SDK e adaptadores permanece condicionada às dependências reais.
- A matriz conserva MP-30/31/32 abertas. O total de tarefas integralmente aceitas permanece em 10 de 64.
