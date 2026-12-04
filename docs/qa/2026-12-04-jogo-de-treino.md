# Revisão do Jogo de Treino — 04/12/2026

Solicitação: revisão integral da extensão, dos recursos gerais introduzidos por ela e integração
em staging local e remota. Produção, compras, matrículas e conteúdo publicado estão fora desta entrega.

## Referências e escopo

Foram lidos a proposta completa Família (especialmente capítulos 13 e 15), o estudo
`Jogos que a criança constrói.html`, as 27 pranchas de `Jogo de Treino no Estúdio-project`, o plano
aprovado de implementação e o repasse entre frentes. O material visual é referência de produto,
não evidência de execução. As cópias versionadas estão em `docs/bibliotecas-de-atividades/`.

Base inicial: `46c0f613e0b9af243675ee8f96f80c326a5d12cc`, contendo a extensão da integração
`3283b32bd4`. Revisão isolada em `D:/sz-jogo-treino-review-20261204`, branch
`review/jogo-treino-20261204`. O checkout principal com trabalho de outras frentes foi preservado.

Inventário revisado: todos os módulos de `official-extensions/training-game/` (manifesto, índice,
áreas, IR, catálogo, blocos, paleta, codec, runtime e seus fragmentos, arte, IA, exemplos e testes);
encaminhamento nas áreas, parser/gerador e validação de projetos; autoria, travas, lacunas,
montador, seletores de arte, Ponte, ciclo de vida e aviso de rodadas; desbloqueio do host e
contratos de integração com bibliotecas. O relatório arquitetural está em
`.audits/architectural-analysis-2026-12-04-jogo-treino.md`.

## Achados e correções

| Prioridade | Achado | Correção e prova |
|---|---|---|
| Alta | A volta pela Ponte mudava a ordem de dois jogos e de comandos após um jogo. | Só separar em áreas o jogo final elegível; comparar código antes/depois com Blockly real. |
| Alta | A Ponte descartava travas, cartões e lacunas ao editar o código. | Projetos guiados mostram código em leitura, com orientação; projetos comuns seguem editáveis. Não se anuncia edição reversível desses metadados. |
| Alta | Travas e marcas de cartões não podiam ser desfeitas. | Evento nativo Blockly agrupado, com antes/depois das flags próprias e dos dados; undo/redo testado. |
| Alta | Cartões podiam escrever em campos não marcados e workspaces de leitura. | Setter valida autoria, elegibilidade e leitura; controles refletem a mesma política. |
| Alta | Desenhos truncavam o valor ensinado (por exemplo base dez, grupos, fração imprópria e ponto negativo). | Domínios visuais limitados explicitamente; representação numérica fiel fora deles, sem loops proporcionais a valores enormes. Dinheiro inclui centavo. |
| Alta | Resposta digitada excluía negativos, decimais e números longos; soma decimal podia ser rejeitada. | Teclas e entrada assinada/decimal, validação finita e tolerância numérica relativa pequena; booleanos estritos. |
| Alta | Ordenação podia entrar em loop com sorteios repetidos. | Amostragem limitada sem reposição, com limite de oito passos e faixa inteira válida. |
| Média | Nomes como `__proto__` e `constructor` colidiam com propriedades herdadas. | Dicionários sem protótipo e despacho restrito às propriedades próprias. |
| Média | VF com resposta booleana falsa contrariava o enunciado. | Interpretar booleano diretamente; preservar perguntas numéricas. |
| Média | Robô oferecia “se” sem executar condição; reiniciar deixava animação anterior alterar a tentativa. | Condicional explícita de parede à direita e passo para baixo; token de execução invalida animação antiga. |
| Média | Reinício perdia preferências; descarte podia deixar início pendente e recursos ativos. | Preservar som/voz/legendas/calma, cancelar início pendente e descartar contexto gerenciado. |
| Média | Foco sumia ao responder; pausa não isolava teclado; telas estreitas podiam esmagar controles. | Restaurar foco, modal com conteúdo inerte/Tab/Escape e rolagem vertical. |
| Média | Peças e escolhas perdiam contraste em cenário escuro; “Zappy” era um círculo com Z. | Cores de texto explícitas e bytes do personagem oficial empacotados, com conferência de origem. |
| Baixa | Constante/bloco de nome nunca registrado e branch de codec inalcançável. | Removidos sem eliminar nenhum tipo de bloco válido salvo. |

Não há novo formato de projeto, migração de dados, licença ou segundo motor. O runtime continua
único para os contextos que o host autoriza. A extensão é JavaScript; não se adicionou uma versão
Python paralela. Não foram modificados o guardião contra canvas descartado nem a recuperação do
incidente anterior de projetos entre partes de aula.

## Cobertura real e dependências

O catálogo oferece dez mecânicas (tocar, sequência, ordenar, caixas, reta, montar, caminho,
verdadeiro/falso, digitar e história) e seis exemplos executáveis. As **16 peças** são grupos,
quadro de dez, reta, base dez, contas, dinheiro, relógio, fração, balança, malha, plano, formas,
colunas, roleta, binário e número. As famílias das pranchas incluem mais representações do que
essas implementações: calendário, régua/transferidor, sólidos/planificações, tabelas e outros
gráficos, instrumentos de medida e outros materiais continuam exigindo trabalho próprio.
Não é uma certificação de cobertura integral da BNCC.

P1-10/P1-11 e F3 ainda devem ligar vínculo imutável, paleta/nível/extensões por variante,
autoria no Admin, conferência server-side e progresso do player. O repasse contém requisitos de
identificação da janela/execução, validação e deduplicação dos avisos de rodada. Um projeto autoral
pode emitir mensagens; isso não autoriza acesso, certificado, XP nem prova aprendizagem.

Travas de autoria orientam a atividade; não são uma fronteira de segurança contra código hostil.
Os direitos continuam nas fontes canônicas de acesso. Um curso avulso não passa a liberar o
Estúdio livre pelo fato de conter a extensão. Nenhuma unidade editorial é obrigatória para o motor.

## Evidência de qualificação

Todos os testes, builds e navegadores executam no GitHub; localmente foram feitas leitura,
edição, lint dos arquivos próprios e empacotamento/conferência do pequeno asset oficial.

- Regressões iniciais: [47389967373](https://github.com/informach/sistema-zero/actions/runs/47389967373)
  mostrou 12 falhas; [47390575040](https://github.com/informach/sistema-zero/actions/runs/47390575040)
  passou 22 casos após correções. A segunda reprodução
  [47391133109](https://github.com/informach/sistema-zero/actions/runs/47391133109) mostrou cinco
  falhas adicionais de runtime e a de undo. As rodadas 47392965729/47393327535 falharam por
  profundidade insuficiente do checkout do harness; não são regressões de produto.
- [47395290539](https://github.com/informach/sistema-zero/actions/runs/47395290539): testes focados,
  reprodução antes/depois e tipos do Estúdio passaram no commit `219166690`.
- [47395290817](https://github.com/informach/sistema-zero/actions/runs/47395290817): **25 cenários
  em cada um de Chromium, Firefox e WebKit**, com runtime compacto e parser/gerador reais.
  Incluem as seis receitas em 390×844 e 1024×768, todas as mecânicas, teclas numéricas,
  teclado/foco/pausa/reinício e contraste escuro. Screenshots de grupos, pausa e cenário escuro
  foram inspecionadas; o Zappy é o oficial. Simulação de viewport não qualifica hardware real.
- A candidata composta com staging, `395d1d480`, foi enviada para regressão completa
  [47396207703](https://github.com/informach/sistema-zero/actions/runs/47396207703), além das
  rodadas focada 47396208935 e de navegadores 47396208886. O CI completo revelou uma importação
  JSON sem atributo exigido pelo executor Node dos E2E, embora Bun e o build Vite aceitassem a
  forma anterior. Corrigida a causa em `c0386b00a`; rodada antiga cancelada e nova regressão
  completa [47396847225](https://github.com/informach/sistema-zero/actions/runs/47396847225).
  Resultados e integração serão registrados abaixo após término.
- [47396842724](https://github.com/informach/sistema-zero/actions/runs/47396842724): reprodução
  antes/depois, restrições do montador, demais regressões focadas e tipos passaram em `c0386b00a`.
- [47398074146](https://github.com/informach/sistema-zero/actions/runs/47398074146): o job
  `guided-editor` passou os dois cenários no editor completo em `65a9a529f`, incluindo IndexedDB,
  tentativa de escrita, reabertura e controle de projeto comum. A rodada anterior encontrou uma
  seleção incorreta de aba no teste de controle (a reabertura começa no HTML); corrigido o teste
  para abrir `script.js`, mantendo as verificações de persistência.

## Integração

Código integrado à staging remota pelo [PR 327](https://github.com/informach/sistema-zero/pull/327),
merge **`9c3983c41b2ac6524db5c64701bde563481379ee`**. A integração preservou as entregas que chegaram
durante a revisão, inclusive Auth e crédito de curso. Nenhum commit foi substituído ou forçado.

Nesse SHA exato, [47398764409](https://github.com/informach/sistema-zero/actions/runs/47398764409)
passou os quatro jobs: Chromium, Firefox e WebKit com 25 cenários cada, e os dois cenários do editor
guiado/comum. O CI geral [47398764281](https://github.com/informach/sistema-zero/actions/runs/47398764281)
ficou na fila atrás da rodada anterior de staging. **Integração de código confirmada; implantação
do aplicativo ainda não confirmada.** Não confundir a prova do runtime com deploy concluído.

Staging local: `C:/Users/tocha/projects/sistema-zero-fase1-20261129`, merge
**`4aecf5b992514c5378514c2c379020910ceb37d4`**, árvore limpa na conferência. Havia 11 commits locais
da Jornada ainda não publicados, com ponta `5365dff03`; foram preservados. Backup de referência:
`preservado/staging-antes-jogo-treino-20261204-5365dff`. O único conflito foi o teste de readiness
criado nas duas frentes: a versão remota já cobria todos os casos locais e ampliava a conferência
das duas rotas privadas; foi mantida integralmente. Nenhum desses commits locais adicionais foi
enviado ao remoto. O conteúdo funcional do Studio e dos workflows foi comparado com `9c3983c41`,
sem diferenças.

Produção não foi alterada. A composição local mais ampla da Jornada continua dependendo da
qualificação e da autorização da sua própria frente; não foi declarada pronta por este merge.

### Superfície de regressão e recuperação

O código compartilhado do Studio é consumido por Admin, Comunidade e Kids. As áreas, geração e
metadados podem afetar projetos JavaScript antigos; os testes de codec incluem projeto sem a
extensão, e a regressão completa cobre editores, compartilhamento, persistência, aulas e motores
existentes. A revisão não altera troca de perfil, sincronização de contas nem o protocolo entre
abas, mas as provas existentes desses fluxos continuam exigidas. A prova nova do editor tenta
substituir o código guiado e reabre o projeto; o controle correspondente edita/reabre um projeto
comum. O runtime novo também é exercitado separadamente em todos os motores.

Não há alteração de banco nem regravação de projetos de alunos nesta revisão. Se surgir regressão,
interromper a promoção e reverter os commits desta revisão por histórico normal, preservando as
entregas concorrentes. Reverter código não recupera um projeto que já tenha sido salvo incorretamente:
nesse caso preservar seus registros e usar o procedimento canônico de recuperação, sem sobrescrever
o trabalho com um exemplo. Esta revisão não migra nem elimina os históricos existentes.
