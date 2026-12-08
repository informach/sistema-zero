# Expansão das bibliotecas — Missão Saber

Implementação autorizada em 8 de dezembro de 2026. Cada lote deve ser registrado no GitHub. Esta branch parte de `qa/bibliotecas-manifestos` (PR #336), que depende da biblioteca interativa do PR #335. A validação e integração dessas bases em staging pertencem a outra sessão.

## Fonte e inventário

- Repositório: `informach/informach-apps`.
- Revisão fixada: `e26917c48774e10cd3587b060056de831790f597`.
- Diretório: `apps/missao-saber`.
- 291 missões regulares (2.624 itens), 116 missões de retomada (348 itens) e 28 bancos reservados (336 itens).
- Total: **435 unidades e 3.308 itens autorais únicos**, abrangendo 58 habilidades e 14 trilhas.
- Formatos: 1.752 escolhas, 1.206 respostas numéricas, 175 ordenações e 175 justificativas; oito grafos e uma figura de planificações.
- Outros recursos: 19 famílias de laboratórios (379 modos), 15 desafios de peças, 58 desafios de aprofundamento e 116 propostas de apoio em casa.
- A conferência de origem encontrou correspondência dos 3.308 itens com o registro editorial da fonte. Isso comprova integridade da transferência; a revisão da adaptação continua registrada separadamente.
- PDFs externos de provas não integram a transferência do catálogo autoral.

## Lotes e critérios de entrega

| Lote | Entrega | Verificação necessária | Estado |
| --- | --- | --- | --- |
| 0 | Plano, fonte fixada e checkpoint remoto | Identidade da base e inventário | Publicado no PR #337 |
| 1 | Escolhas, respostas numéricas, justificativas e figuras; editor e player nativos | Parsing, correção, projeção sem gabarito, legado e UI | Publicado: `8e0fca9c` |
| 2 | Missões em etapas e políticas de prática/avaliação | Conclusão no servidor, persistência, feedback e retomada | Publicado: `8e0fca9c` |
| 3 | Snapshot e conversor completo; manifestos por faixa/tema; importação incremental | 3.308 identidades, limites, separação dos bancos, exportação e reimportação | Acervo publicado: `a8dd8fb6`; fluxo de múltiplas partes no checkpoint seguinte |
| 4 | Laboratórios básicos e apoio em casa | Estados, avaliadores, acessibilidade e edição | Pendente |
| 5 | Diagnósticos, simulados, trilhas e acompanhamento por habilidade | Reserva dos itens, resultado postergado, novidade e evidências | Pendente |
| 6 | Laboratórios avançados e 15 desafios de peças, incluindo espaço | Geometria, persistência, controles e conclusão | Pendente |

## Decisões de produto

1. Componentes, tipografia, espaçamentos e cores seguem o Sistema Zero em cada superfície. Os novos formatos pertencem ao player e ao editor existentes.
2. Conteúdo editorial conserva origem, identidades, explicações, dicas, famílias de problema e requisitos. `familyId` da fonte identifica uma família de problemas, nunca uma família de usuários.
3. Justificativa registrada não significa resposta automaticamente correta. Participação, conclusão e domínio de uma habilidade são informações distintas.
4. Os bancos reservados permanecem separados da prática. O resultado de avaliação só aparece depois do encerramento; o navegador não decide aprovação.
5. Manifestações já publicadas conservam seu comportamento. Novas propriedades são opcionais e versionadas quando afetam a política de conclusão.
6. O catálogo grande é particionado respeitando os limites de importação. Um índice documenta todas as partes e suas identidades; nenhuma truncagem silenciosa.
7. Arquivos continuam em `docs/aulas-interativas/manifestos-bibliotecas`. O Admin conserva edição manual e exportação/reimportação.
8. Conteúdo importado nasce como rascunho editorial. Subir arquivos ao GitHub não publica bibliotecas para alunos.

## Registro de checkpoints

Cada entrada abaixo informa implementação, verificações executadas e pendências reais. Não representa integração em staging.

### Lote 0

- Nova branch isolada: `qa/bibliotecas-acervo-missao-saber`.
- Base: `faf58b93f8b267009e24d5ea17e06b8042be96d8`.
- Inventário de origem conferido em leitura, sem alteração do Missão Saber.
- Core, conversor e interfaces sendo implementados em paralelo; commits e publicação são coordenados pela sessão principal.

### Lotes 1–2: formatos e políticas

- Implementados escolhas, números, justificativas e figuras de grafos/planificações no Core, editor e player nativos.
- Políticas versionadas distinguem acerto obrigatório, prática e avaliação. Justificativa é registrada com rubrica; não é marcada automaticamente como correta.
- Avaliação retém dicas e devolutivas no servidor até o encerramento. Tentativas continuam fixadas na revisão, com CAS, ledger idempotente e histórico.
- Metadados editoriais e níveis do Ensino Médio sobrevivem à edição e ao manifesto sem mudar o JSON legado.
- Verificações: testes de contratos, projeção, parsing numérico e regressões; testes DOM Admin/Kids; oito testes de integração com PostgreSQL descartável e migrations oficiais passaram.
- Typecheck focal de Core passou. A compilação ampla puxada por Members/Admin excedeu a memória disponível (exit 137); permanece pendente no CI completo, sem qualificação global de tipos.

### Lote 3: conversor completo e manifestos

- Snapshot editorial reproduzível em 59 partes, fonte fixada e hashes conferidos; não entra no bundle do aluno.
- 493 atividades: 435 unidades originais e 58 investigações; preservados os 3.308 itens e os 174 passos abertos das investigações.
- 18 manifestos, 10 bibliotecas (cinco de prática e cinco reservadas), nas faixas Explorador a Visionário. Cada parte cabe em 50 atividades e 2 MiB e mantém a identidade da biblioteca.
- As 116 propostas familiares estão nos guias. O índice mantém as 432 referências das 14 trilhas; sua importação nativa pertence ao lote 5.
- Onze testes do conversor passaram com 50.624 asserções; Biome e diff sem erros. A geração e a recaptura da fonte foram conferidas byte a byte. O particionamento por bytes foi corrigido para abrir uma nova parte antes de aplicar o teto de 2 MiB. Os 58 nomes de habilidades têm projeção pública independente do acervo editorial.
- O acervo e o conversor foram publicados em `a8dd8fb6`, retomando os arquivos que estavam preparados no encerramento da sessão anterior.

### Complemento do lote 3: importação de várias partes

- O Admin aceita selecionar até 50 arquivos, com teto de 2 MiB por parte e 64 MiB no conjunto, e conduz a conferência e importação na ordem selecionada.
- Cada arquivo conserva sua prévia, decisões de conflito, destino e operação idempotente. A próxima parte só é carregada depois da confirmação; uma falha de rede conserva o mesmo comando para repetição segura.
- O resumo mostra arquivos concluídos e restantes. Usuários com permissão apenas de leitura podem percorrer as prévias, sem executar a importação.
- Testes DOM cobrem duas partes com destinos diferentes, repetição após resposta de rede perdida e prévia com permissão de leitura; a suíte existente de importação e o Biome passaram.

## Validação e integração

Os testes focais acompanham cada lote. O CI completo continua obrigatório antes da integração de alterações amplas em Core. O fluxo `qa/**` pode solicitar o CI completo por ultrapassar seu escopo; isso deve permanecer visível, sem alterar os gates para contorná-los. Esta sessão não realiza merge nem deploy em staging.
