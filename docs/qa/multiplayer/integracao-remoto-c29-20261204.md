# Integração do remoto c29 com Multiplayer, 04/12/2026

Estado: integração qualificada em 04/12/2026, sem deploy. Este documento não encerra MP-30 à MP-38.

## Fonte e escopo

A integração parte de `b5d06a9fd` e do remoto congelado `c29c4eb3ce7d40e18675be0aa4e2f60c7b4b22fb`. Foram incorporadas a vitrine da Família, a expansão compatível dos fatos de aula com `subject_kind`, seus leitores e escritores, os guardas de currículo e a infraestrutura de conferência do remoto. A nova proposta conserva Kids, Família e Escola; contratos antigos de dados não viram uma nova oferta institucional.

A conferência completa encontrou chamadas e fixtures ainda sem o tipo do sujeito. A leitura posterior de `origin/staging` encontrou as correções já publicadas. Foram aplicadas, sem conflitos, as mudanças de 38 caminhos de pacotes provenientes de `7993937af`, `f6804f3dc`, `feb791297` e `a0906afe8`, conferidas contra o estado final `0260fbbdf`. Esta antecipação não importa o J3 nem o novo catálogo familiar dos outros commits desse intervalo. As mudanças desses quatro commits nos documentos de coordenação das outras frentes não foram copiadas.

No percurso antigo, o curso autorizado determina o tipo do fato. No percurso nativo, ele vem do contexto de armazenamento autorizado. A correção não aceita o tipo informado pelo cliente como autoridade e não torna `subjectKind` opcional nos registros persistidos. A janela transitória aceita escritores antigos pelo trigger compatível da migration publicada; não se remove esse mecanismo.

## Histórico preservado

Foram resolvidos os 14 conflitos mantendo os contratos da Família e do Multiplayer. Os testes de desafio e lembretes conservam o preparo pelo histórico oficial completo e os prazos originais; não voltou a preparação parcial de tabelas. Os registros novos levam o tipo do sujeito.

As 246 entradas SQL e seus metadados publicados, mais os 233 snapshots existentes no remoto congelado, foram comparados e preservados byte a byte. A diferença local foi reemitida pelo Drizzle oficial: uma expansão aditiva de 21 tabelas seguida dos 17 SQL customizados locais, com seus corpos preservados. O resultado são 264 entradas Members. Payments conserva suas 45 entradas, sem DDL novo neste lote. Multiplayer conserva suas cinco entradas.

O artefato de regeneração `8072b2f7457cc80fb514adfb1e6765cc44e14320`, [run 47351007698](https://github.com/informach/sistema-zero/actions/runs/47351007698), passou sem banco. O patch de 44 arquivos foi limitado aos caminhos esperados, incluindo as duas pontas das renomeações, antes da aplicação. SHA-256: `d25da36322b0fe718f8ff809a170a228e7cd6937748e81608b02841368acfbce`.

O recibo SQL de `e997ba719f22108b3a309c0a68bcfb0637a941a9`, [run 47354295046](https://github.com/informach/sistema-zero/actions/runs/47354295046), foi conferido contra cada hash e horário dos arquivos atuais: 264 Members, cinco Multiplayer e 23 tabelas do relatório. [Recibo preservado](MP-09-banco-familia-20261204-c29.json). Todos os bancos e serviços dessa prova são locais ao runner e descartáveis; não houve acesso a dados compartilhados.

## Correção da geração portátil

A conferência dos oito geradores detectou o contrato Pro desatualizado após o contrato nativo do Jogo 2D. O gerador oficial acrescentou as declarações dos tipos privados ao único item alterado, `game-2d/runtimeContract.d.ts`, no JSON gerado. Não se acrescentou método à API da criança nem se mudou o texto do motor individual.

A geração e os oito checks passaram em `1c1169ae080ddd504e509ef5b89eeee594a91936`, [run 47355534202](https://github.com/informach/sistema-zero/actions/runs/47355534202). O patch importado tem SHA-256 `daa50df610640130cd3064d40ea2dc67912c63f2e17001e273d91431e63cb5a7`. O escopo e a diferença estrutural do JSON foram conferidos antes do aceite.

## Evidências separadas

- A primeira bateria SQL executou 699 casos: 698 passaram e um falhou, com 84.435 asserções em 87 arquivos. A falha foi a conferência dos links do plano, pois faltavam `docs/estudio-evolucao` e `docs/propostas` no checkout reduzido do roteiro de QA. O caso no checkout completo passou, com quatro asserções. Esse job não é apresentado como integralmente verde.
- Os dois testes novos da vitrine usam PostgreSQL real e as migrations oficiais do Hub. Conferem adulto e criança com o mesmo UUID, exclusão de outros autores e publicações indisponíveis, união, deduplicação, limite e desempate determinístico. Ambos passaram nessa bateria. Não usam repositório simulado.
- Depois das correções publicadas, os tipos completos de Members, member-shell e Multiplayer passaram em `12ce3c69d47a7dc906fa02347c9f9fee8fd5d791`, [run 47356014194](https://github.com/informach/sistema-zero/actions/runs/47356014194). O comando de Multiplayer inclui os testes.
- As 19 regressões alteradas foram executadas em processos separados: 201 testes passaram, sem falha. Geração e Biome também passaram no candidato `77dec4baeb493e537b42762021cf56cd641d2fd4`, [run 47356512550](https://github.com/informach/sistema-zero/actions/runs/47356512550).

- A bateria final de banco, na mesma árvore `77dec4baeb493e537b42762021cf56cd641d2fd4`, passou integralmente: 699 casos, zero falhas, zero testes pulados, 84.435 asserções em 87 arquivos (441,83 segundos). O novo recibo foi comparado novamente, hash e horário de todas as 269 entradas, e é idêntico ao preservado. O job do histórico estático também passou: oito provas, 543 asserções. Não se somam os casos repetidos como testes adicionais.
- No candidato final `a1d0c26d8e0c545535ab9264d0058915dd81e5fc`, [run 47357021645](https://github.com/informach/sistema-zero/actions/runs/47357021645), passaram os três casos reais de publicação Clássico/Pro no Chromium (21,4 segundos) e o navegador da vitrine da Família. A vitrine usa o transporte controlado da fixture; a autorização e o SQL têm as provas separadas acima. As fontes de todos os pacotes e scripts desse candidato coincidem com as preparadas para o commit.
- Os quatro grupos canônicos de tipos globais passaram no candidato final `ab6fb623544fb4c745ca1ed45e8952380f02cce5`, [run 47357163227](https://github.com/informach/sistema-zero/actions/runs/47357163227): 55 workspaces distintos, todos os comandos com saída 0. Os logs foram conferidos por pacote; nenhum foi removido ou executado duas vezes no inventário. Pacotes e scripts desse candidato coincidem com os preparados para o commit.
- Na conferência local final, as oito provas do histórico e o contrato do plano passaram juntos: nove casos, 547 asserções. Os resultados repetidos não são contados como cobertura nova.

Os roteiros temporários de QA não entram no produto. As primeiras falhas de importação e formatação eram do helper temporário, foram identificadas como tal e corrigidas. Não se suprimiu teste, não se relaxou contrato persistido, não se aumentou timeout e não se retirou workspace do CI normal.

## Limites e continuidade

Esta integração não constitui o aceite online das MP-30 à MP-38. As nove etapas continuam abertas. A capacidade nativa do Jogo 2D já tem seu recibo específico, mas a ligação à fachada do SDK e ao PreviewIframe real ainda precisa ser concluída, além do módulo Python e das dependências de servidor e publicação.

A MP-41 continua recebida, sem integração integral. A correção isolada da camada tardia do Pygame Zero já tem prova e commit próprios; ela não equivale ao aceite do pygame-ce. Os achados de concorrência do kernel precisam de reprodução e correção com nova qualificação oficial do WASM; mudar a fixture não os encerra.

Não houve deploy, mudança de catálogo ou acesso a banco compartilhado. O CI normal final da branch permanece uma conferência distinta dos roteiros deste recibo.


## Complemento do CI normal, 04/12

O CI normal do commit `2af8e6dc9`, [run 47359587044](https://github.com/informach/sistema-zero/actions/runs/47359587044), aprovou os quatro grupos globais de tipos, os três grupos Chromium, Firefox, WebKit, Kids, Molda, Arquipélago, kernel, extensões Python, macOS e a imagem Members. O job geral reprovou em dois casos da contagem de downloads; os bancos explícitos posteriores desse job não devem ser apresentados como executados.

O teste antigo forçava objetos incompletos com `as never` e não fornecia `findCourseById`, agora obrigatório para classificar o fato pelo curso. A falha foi reproduzida localmente: zero aprovações e duas reprovações com o mesmo erro. Foram incorporadas somente as correções desse arquivo já publicadas em `d53658e92`, `089655a04` e `8d893bf6d`, conforme o blob final `14e960778c06c7d47de61c1e2595b8fca05cd820` de `0260fbbdf`. Não se importou o J3 nem se alterou o serviço para aceitar a fixture incompleta.

A prova passa a usar o resolvedor real do anexo e os serviços tipados de `buildApp`, com curso publicado, concessão de acesso e material válido. Confere as contagens de Kids e adulto, com o tipo do sujeito, e a entrega preservada quando o registro da contagem falha. A conferência local passou com três casos e seis asserções. O [run 47367200246](https://github.com/informach/sistema-zero/actions/runs/47367200246), árvore `7fb35e047850f8d180077e330992b25dd8b9e2fd`, aprovou novamente esses casos, a formatação e os tipos completos do Members. Pacotes e scripts coincidem com os preparados para o commit.

O primeiro job Windows reprovou a consulta de versão do Node, embora o runner tivesse Node 24.22.3. A causa não foi reproduzida na execução instrumentada: os quatro probes ficaram entre 109 e 2.718 ms, com o orçamento original de dez segundos; os 66 casos nativos passaram. A primeira reprodução reduzida tinha três falhas de importação de receitas pela ausência de `.sistemazero`, corrigida no checkout de QA. A reexecução do próprio job original também passou, sem alterar código ou limites: 66 casos nativos e 95 do desktop. Não se afirma uma correção de causa que não foi identificada.

Esse histórico conserva as falhas iniciais e suas provas. Um CI normal do novo HEAD ainda precisa conferir o conjunto após a correção da fixture e o complemento nativo; o run antigo não é rotulado como integralmente verde. Não houve deploy ou banco compartilhado.
