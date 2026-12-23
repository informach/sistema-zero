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
| 3 | Snapshot e conversor completo; manifestos por faixa/tema; importação incremental | 3.308 identidades, limites, separação dos bancos, exportação e reimportação | Acervo: `a8dd8fb6`; múltiplas partes: `9a167746` |
| 4 | Laboratórios básicos e apoio em casa | Estados, avaliadores, acessibilidade e edição | Implementado no checkpoint conjunto 4–6 |
| 5 | Diagnósticos, simulados, trilhas e acompanhamento por habilidade | Reserva dos itens, resultado postergado, novidade e evidências | Implementado no checkpoint conjunto 4–6 |
| 6 | Laboratórios avançados e 15 desafios de peças, incluindo espaço | Geometria, persistência, controles e conclusão | Implementado no checkpoint conjunto 4–6 |

## Decisões de produto

1. Componentes, tipografia, espaçamentos e cores seguem o Sistema Zero em cada superfície. Os novos formatos pertencem ao player e ao editor existentes.
2. Conteúdo editorial conserva origem, identidades, explicações, dicas, famílias de problema e requisitos. `familyId` da fonte identifica uma família de problemas, nunca uma família de usuários.
3. Justificativa registrada não significa resposta automaticamente correta. Participação, conclusão e domínio de uma habilidade são informações distintas.
4. Os bancos reservados permanecem separados da prática. O resultado de avaliação só aparece depois do encerramento; o navegador não decide aprovação.
5. Manifestações já publicadas conservam seu comportamento. Novas propriedades são opcionais e versionadas quando afetam a política de conclusão.
6. O catálogo grande é particionado respeitando os limites de importação. Um índice documenta todas as partes e suas identidades; nenhuma truncagem silenciosa.
7. Arquivos continuam em `docs/aulas-interativas-tecnico/manifestos-bibliotecas`. O Admin conserva edição manual e exportação/reimportação.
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

### Lotes 4–6: laboratórios, peças, trilhas e acompanhamento

- Os laboratórios básicos e avançados compartilham o mesmo contrato nativo: 19 famílias, 379 modos, dois casos por atividade e o ciclo Prever → Experimentar → Observar → Explicar → Novo caso. Os 48 módulos matemáticos preservam o programa da fonte; o port foi comparado por hash e transpilação.
- São 379 rascunhos em cinco bibliotecas e dez manifestos. A distribuição considera os vínculos curriculares reais da fonte: 23 Explorador, 38 Construtor, 84 Inventor, 106 Arquiteto e 128 Visionário. O editor permite alterar textos, rubricas e as duas montagens iniciais.
- Os 15 desafios de peças usam malhas, polígonos e sólidos. O servidor aceita montagens alternativas geometricamente válidas e recusa sobreposição, lacunas e partes fora do alvo. A validação privada da prévia, aprovação e publicação impede desafios que já começam resolvidos; guardar o rascunho continua possível.
- O Admin importa 14 trilhas editáveis em rascunho, preservando 432 referências ordenadas, fingerprint e replay idempotente. As edições de trilhas existentes são mantidas. O índice integral, incluindo os complementos, fica junto do recibo. Bancos reservados não entram na prática; as faixas das atividades prevalecem sobre sugestões divergentes da fonte.
- Kids possui catálogo próprio de diagnósticos e simulados. Kids e Família mostram acompanhamento por habilidade e histórico com revisão, datas e novidade das famílias de problemas. Resultados de avaliação permanecem retidos até encerrar. Repetições e justificativas não são convertidas em certificação de domínio.
- Ajuda para ler e usar os controles é registrada separadamente das pistas de solução. O histórico conserva esses apoios ao reenviar ou retomar; pistas abertas não são multiplicadas pelo número de envios. O vínculo e a sessão do responsável são relidos, e respostas tardias não aparecem ao trocar de criança.
- Gateway, BFF e Members aceitam até 128 KiB no comando de interação. O payload final também é conferido contra o limite JSONB de 128 KiB, incluindo texto, duas rubricas, escapes, números e apoio. Uma recusa desfaz versão, evidência e operação, sem truncar a resposta. O avaliador desta entrega usa `activity-interactions-v4`; recibos antigos continuam legíveis.
- A prova do player real percorre o grafo de imports antes do tree-shaking e compila o bundle: catálogo editorial, soluções, motores privados e verificador de peças ficam fora do navegador. As provas de compilação foram isoladas em processos para evitar interferência entre dois `Bun.build` na mesma suíte.

#### Verificações do checkpoint

- Core integrado: **109 testes em 12 arquivos, 124.470 asserções**, sem falhas, incluindo formatos anteriores, políticas, conversor, manifestos, laboratórios, peças e acompanhamento.
- PostgreSQL real com migrations oficiais: **20 testes**, sem skips, para respostas, acompanhamento e importação dos 18 manifestos/14 trilhas. Cobrem replay, concorrência de versão, guarda revogada, resultado retido, apoios, Unicode, payload acima do limite e rollback. A mudança posterior da constante de release e o guard privado de autoria receberam testes focais; a integração global permanece a cargo do CI.
- Member-shell conjunto: **22 testes, 6.418 asserções**, incluindo fluxo dos laboratórios, peças, painel e fronteira do bundle. Player Kids: **nove testes**, incluindo apoios, recarga, conflito e exigência de movimentar as peças antes do envio.
- Admin conjunto: **30 testes**; contratos, Gateway, BFF, HTTP e troca de criança do lote de acompanhamento também passaram. Typechecks focais de Core, Admin, member-shell e repositórios Members passaram; o Core completo foi compilado durante a integração. A tentativa local ampla do Members excedeu a memória e não é apresentada como aprovada.
- Chromium com CSS e fontes Kids reais: **57 layouts**, cobrindo as 19 famílias em 1440, 390 e 320 px, teclado, desfazer, novo caso e ocultação de resultados. A inspeção visual corrigiu tokens de cor ausentes e preenchimentos SVG inválidos. Esta prova também foi incluída no workflow canônico.
- Geradores, paridade da fonte, Biome dos arquivos alterados e `git diff --check` conferidos. Os testes dos controles do workflow preservam todos os grupos, limites e a restrição de deploy a staging.

O [guia de importação](README.md) organiza os 29 manifestos de biblioteca, que representam **887 atividades distintas em 16 bibliotecas**. O [guia de acompanhamento e trilhas](ACOMPANHAMENTO-E-TRILHAS.md) detalha rotas, semântica e verificações.

### Correções encontradas no primeiro CI completo

- O checkpoint conjunto foi publicado em `2b0b081a`. O CI canônico #3849 aprovou a imagem final do Members, a prova de navegador dos laboratórios e o grupo completo de tipos que inclui Core, member-shell, Família e Gateway.
- A suíte completa do Kids identificou sete textos dos adaptadores visuais que precisavam seguir a regra de escrita do produto e a ausência de cores dos níveis 10–12 no indicador de atividade. Foram ajustados somente os textos de interface e a apresentação do indicador; os dados autorais e os 48 módulos matemáticos permaneceram intactos.
- A compilação dos apps identificou opções `exact` incompatíveis com o tipo de `getByRole` em um teste e o contrato mutável de `hints` no editor de peças. O teste usa a assinatura correta e o editor passou a receber a definição canônica readonly, compatível com o editor geral. O grupo Members também apontou três acessos a respostas HTTP desconhecidas em testes; esses acessos passaram a validar a resposta pelo schema canônico do player.
- Verificação das correções: nove testes do player, três do editor de peças, cinco de copy/indicador e quatro de renderização/bundle aprovados. O typecheck do editor incluiu o componente geral que o integra. Paridade da fonte, geração dos dez manifestos de laboratório e Biome foram conferidos novamente. A nova revisão repete o CI canônico; o resultado global permanece registrado no PR.

### Compatibilidade dos níveis e isolamento dos testes de tela

- O CI canônico #3852 revelou uma expectativa antiga na ficha da atividade que ainda recusava o nível 10. O contrato ampliado do acervo admite os níveis 0–12. O teste passou a afirmar a aceitação de 10–12 e a recusa de −1 e 13, preservando as verificações de intervalos invertidos e áreas repetidas.
- Os testes de ficha e modos de resposta passaram juntos: 14 testes, 61 asserções. A busca pelas expectativas equivalentes não encontrou outra recusa antiga do nível 10. A revisão com esse ajuste repete o CI completo; seu resultado fica no PR.
- A suíte completa de member-shell revelou interferência entre os três novos testes DOM e testes posteriores de BFF/materialização. O registro de HappyDOM trocava os construtores globais de Request/Response depois que NextResponse já havia sido carregado. As mesmas provas DOM de painel, laboratórios e peças foram isoladas em subprocessos, seguindo o padrão existente do pacote, sem alterar o runtime nem as asserções dos testes anteriores.
- A suíte completa de member-shell passou após o isolamento: 3.711 testes aprovados, 11 pulados, nenhuma falha e 58.542 asserções no processo principal. Os subprocessos também exigem a aprovação das oito provas DOM originais. As 49 falhas causadas pela interferência desapareceram; verificações cruzadas de gzip e autoridade do BFF confirmaram a preservação dos construtores HTTP.
- A suíte padrão local de Members passou com 4.211 testes aprovados, 2.312 pulados e nenhuma falha; os testes de banco pulados por falta de variáveis não contam como qualificação SQL. A etapa completa de Members com PostgreSQL real também passou no CI canônico #3852, assim como os quatro grupos de tipos (58 pacotes).

## Validação e integração

Os testes focais acompanham cada lote. O CI completo continua obrigatório antes da integração de alterações amplas em Core. O fluxo `qa/**` solicita a bateria completa quando ultrapassa seu escopo; esse gate permanece intacto. A branch exata `qa/bibliotecas-acervo-missao-saber` também dispara o `ci.yml`, com todos os grupos e provas canônicas. O job de deploy continua restrito a `staging`. O resultado global e a revisão qualificada ficam registrados no PR #337; estes checkpoints não representam integração em staging.
