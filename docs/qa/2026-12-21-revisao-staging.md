# Kids e Família em staging • 21/12/2026

## Galerias da Faísca

A versão publicada do Kids em `f9e4ef5487` contém as galerias do Estúdio, Pinta, Molda e Pensa. A navegação inicial é preservada durante a hidratação em `888e5aee46`. Os testes locais passaram nos quatro módulos e na montagem inicial, 56 casos no total. A conferência por versão e testes locais não cobre a sessão autenticada de cada criança.

| Ferramenta | Área | Introdução | Casos locais |
| --- | --- | --- | ---: |
| Estúdio | Meus jogos | `3352901386` | 11 |
| Pinta | Meus desenhos | `ca3a04efdf` | 16 |
| Molda | Meus modelos | `0596db79f7` | 17 |
| Pensa | Minhas ideias | `fe63292851` | 11 |

## Conteúdo e publicação

- [Computação do Arquiteto](https://github.com/informach/sistema-zero/actions/runs/50834211112) tem seis atividades no Básico e dez no Intermediário. O Admin confirmou a sequência curso, Básico, Intermediário e simulado final. Os dez arquivos estáticos verificados coincidiram, byte a byte, com a versão do [deploy manual](https://github.com/informach/sistema-zero/actions/runs/50831208100).
- [Laboratórios do Missão Saber](https://github.com/informach/sistema-zero/actions/runs/50837365783) tem 379 atividades publicadas em cinco bibliotecas. São 23 do Explorador, 38 do Construtor, 84 do Inventor, 106 do Arquiteto e 128 do Visionário. A publicação não concede licença. O teste de navegador cobriu 19 famílias em três larguras. A validação técnica local verificou os 379 modos com dois casos.
- As práticas dos PRs #632 e #634 podem ser concluídas individualmente. A busca usa o acervo local e o mural não envia o boletim. O #633 conserva a chave de importação da segunda parada do Explorador ao mudar o título para **Caminho e som**. Reimportar com outra chave separaria tentativas da mesma atividade. No Intermediário e no Avançado de Matemática do Explorador, usar os metadados da parte mais recente da biblioteca ao reunir as partes.
- [A prévia de Matemática do Realizador](https://github.com/informach/sistema-zero/actions/runs/50832329656) encontrou dez aulas com dois painéis HTML e 58 com uma pergunta opcional. A edição do #630 reúne dois momentos em uma prática obrigatória por aula. Preservar as 371 partes de vídeo e os anexos. O teste local abriu cada aula em 390 e 1.280 pixels. Os clipes de dois segundos são mídia provisória exclusiva de homologação.

## Como repetir a conferência local

A partir da raiz, com as dependências instaladas, execute os comandos abaixo. O último usa PostgreSQL e Redis descartáveis via Docker.

```sh
bun docs/como-fazer/validar.ts
bun docs/como-fazer-adulto/validar.ts
(cd packages/community-kids && bun test ./tests/bibliotecas-individuais.test.ts ./tests/computacao*.test.ts ./tests/*matematica*.test.ts)
(cd packages/core && bun test ./tests/activity-labs*.test.ts ./tests/activity-games*.test.ts)
(cd packages/member-shell && bun test ./tests/activity-lab*.test.tsx && node tests/activity-labs-browser.mjs)
(cd packages/multiplayer && bun run test:db)
```

## Inventário remoto

A [planilha de referências](2026-12-21-branches.csv) registra o levantamento inicial de 543 branches em relação a `52e009a49a`. A comparação identificou 81 ancestrais, seis integrações por squash, dez alterações presentes no histórico, dois conteúdos iguais, três referências sem alteração, 113 com diferenças apenas de automação e 328 com outras diferenças. Os números são uma fotografia anterior às integrações seguintes.

A análise de três vias agrupou 4.010 combinações distintas de caminho, versão de origem e alteração proposta. Uma mescla textual limpa não demonstra compatibilidade de esquema, permissão ou comportamento. As branches de qualificação, operações temporárias e reparos de dados exigem revisão do objetivo original antes de reutilizar qualquer parte. Em especial, a [decisão sobre o Multiplayer e o Família](multiplayer/INTEGRACAO-EXTENSAO-STAGING-20261205.md) separa a mudança financeira até que haja migração e preenchimento dos vínculos existentes.

As 86 linhas marcadas como removidas têm a ponta original e o commit de integração conferido em staging. A exclusão foi limitada ao conjunto autorizado e condicionada ao hash remoto. Para recuperar uma referência, verificar antes se o nome está livre e se o objeto original ainda existe no clone ou no registro do PR. A lista de hashes sozinha não é uma cópia dos objetos Git.
