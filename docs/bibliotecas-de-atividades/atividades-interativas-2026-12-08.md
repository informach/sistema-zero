# Bibliotecas com atividades interativas

Implementação inicial preparada em 08/12/2026, a partir da staging `294d67a57637ae52b9a2815e55efcec20e155384`.

**Estado desta entrega:** o piloto está preparado no código e foi exercitado localmente. Nenhuma biblioteca ou atividade deste conjunto foi publicada remotamente em staging ou produção. A publicação editorial continua sendo uma etapa posterior à integração e implantação aprovadas.

## O que muda

Uma biblioteca pode reunir atividades de criação e atividades interativas. Cada atividade mantém suas variantes de público e aparelho; as variantes de uma mesma atividade seguem uma modalidade compatível com seus critérios. As atividades de criação existentes conservam seus projetos, materiais, lacuna autoral, experimentação e tentativas em andamento.

A modalidade interativa tem três motores: ordenar passos, construir um caminho na malha e resolver padrões. A criança pode salvar, continuar, conferir, rever uma resposta e concluir explicitamente. A conferência é feita no Members, usando a definição da revisão fixada na tentativa. O navegador envia somente o estado da resposta e a declaração de apoio; não envia regras, gabarito nem resultado.

O visual usa os componentes e tokens da plataforma: paleta do perfil, Nunito no texto, Baloo 2 pela receita `sz-display`, cartões, botões com o relevo existente, ícones Lucide e o Zappy oficial. Os controles têm alternativas por botão e teclado; não exigem arrastar. As instruções, cartões, regras, pistas e devolutivas podem ser ouvidos pelo recurso de voz já existente.

## Primeiro conjunto do Missão Saber

São **nove modelos, três para cada uma de três faixas**, definidos em `packages/core/src/activity-interactions/pilot.ts`. Os títulos, níveis e tempos abaixo correspondem aos dados do piloto; os tempos são estimativas editoriais, não metas de velocidade.

| Faixa sugerida | Atividade | Experiência | Níveis sugeridos | Tempo estimado |
| --- | --- | --- | --- | --- |
| Explorador, 7–8 anos | Como explicar um caminho | Ordenação | 2–3 | 6 min |
| Explorador, 7–8 anos | Dê as instruções | Caminho | 1–3 | 6 min |
| Explorador, 7–8 anos | O bloco que se repete | Padrão visual | 1–2 | 5 min |
| Construtor, 9–10 anos | Descobrir e conferir a regra | Ordenação | 3–5 | 7 min |
| Construtor, 9–10 anos | Tentar, voltar e encontrar | Caminho com bloqueios | 3–5 | 8 min |
| Construtor, 9–10 anos | Figuras que crescem | Crescimento de figuras | 4–5 | 7 min |
| Inventor, 11–12 anos | Contar caminhos com passos independentes | Ordenação por dependências | 4–6 | 8 min |
| Inventor, 11–12 anos | Desvie do bloqueio | Menor caminho | 4–6 | 10 min |
| Inventor, 11–12 anos | Máquina de instruções | Regra de transformação | 5–6 | 8 min |

Os modelos incluem variantes para casa e mediação profissional, objetivo, critério, guias inline, conversa opcional e proposta de criação. Faixa, idade sugerida e nível conceitual são campos separados. Os recortes de nível e faixa são propostas editoriais para revisão; nenhuma correspondência BNCC foi inventada. Bibliotecas que exigem um currículo continuam bloqueando a publicação até suas referências serem preenchidas.

Proveniência: `informach/informach-apps`, commit `452dc1c4644c39fc21a70f7d888966c7e4bc1b79`, app `missao-saber`. O README de `packages/core/src/activity-interactions/` identifica os módulos e as adaptações. O CSS e a interface do aplicativo de origem não são importados.

## Como preparar as bibliotecas

1. No Admin, abrir **Bibliotecas** e criar ou escolher uma biblioteca, por exemplo “Missão Saber · Explorador”.
2. No cartão **Atividades do Missão Saber**, escolher a faixa e o modelo; clicar em **Preparar rascunho**.
3. Revisar a ficha, objetivo, linguagem, regra, pistas, guias e referências curriculares. O editor permite alterar os três tipos de desafio sem escrever JSON.
4. Repetir para as atividades desejadas e para as bibliotecas das outras faixas.
5. Gerar a prévia e realizar a revisão editorial normal. Outra pessoa da equipe deve revisar. Só depois publicar a atividade e a biblioteca.

O importador prepara um rascunho por operação. Repetir uma operação após falha mantém os identificadores de criação e salvamento e evita recriar o rascunho durante aquela preparação. Nenhuma revisão aprovada, publicação, licença ou venda é criada automaticamente. A equipe também pode iniciar uma atividade vazia com **Adicionar variante interativa**.

## Registro, apoio e continuidade

As respostas pertencem à tentativa da criança, com controle de versão e idempotência. O histórico usa `participation_evidence`, tipo `interactive_response`, com payload tipado. Retomar consulta a última resposta de cada etapa. Um novo salvamento substitui a conferência anterior para fins de conclusão; depois de mudar uma resposta, a criança precisa conferir novamente.

Abrir uma pista pedagógica marca apoio na resposta; esse indicador é enviado quando a criança salva ou confere. Ouvir a instrução ou receber ajuda para acionar os controles não marca apoio intelectual. A devolutiva do desafio não é diagnóstico nem comprovação de domínio geral. Reflexões e convites de criação são opcionais nos nove modelos; não há avaliação automática de texto livre.

Na Família, a demonstração usa os mesmos controles e conserva as escolhas apenas durante a visita. Ela não confere nem salva respostas, não cria tentativa da criança e não concede conclusão. O guia familiar mostra as orientações inline; a solução editorial não integra a projeção da criança.

## Integração e implantação

- Core: modalidade opcional, política interativa v2, novos contratos e motores puros. O JSON legado não recebe defaults adicionais; seus hashes permanecem estáveis.
- Members, pela borda: `POST /members/activity-attempts/:attemptId/interactions`, com `action: save | submit`, versão esperada, operação idempotente e regras de acesso existentes.
- Member-shell: BFF da ação em `/api/bibliotecas/tentativas/:attemptId/interactions`, cliente e player compartilhado. O Gateway já cobre a rota genérica de ações; o acesso de crachá escolar não foi ampliado.
- Migração: `0311_activity_interactive_responses`, gerada com snapshot e journal. Deve entrar pelo migrador oficial no lançamento da versão, antes de publicar conteúdo interativo.
- Admin: importação de modelos, autoria visual, guias inline e rótulos de revisão adequados à modalidade.

A implementação não modifica dados de produção. A publicação de conteúdo deve ocorrer depois da atualização coordenada dos serviços e aplicativos. O primeiro piloto não inclui atividades para Faísca, Arquiteto, Visionário ou Realizador; o mecanismo admite nova curadoria sem criar outro player. Também não importa todos os laboratórios ou experiências 3D do Missão Saber.

## Evidências de verificação

- Testes de contrato, publicação, projeção sem solução e política antiga/nova no Core.
- PostgreSQL 16 real com migrações oficiais: salvar/retomar, regra fixada no servidor, propriedade da tentativa, expiração, respostas forjadas, concorrência, repetição, invalidação e recompensa única; regressão de projetos e materiais privados.
- Testes do BFF/Gateway, demonstração e guia da Família, autoria/importação no Admin e player Kids.
- Ensaio visual local com o player e CSS reais e uma API simulada: 1440px e 390px, paletas azul e rosa, controles de toque, ausência de transbordamento e fluxo de caminho até a conclusão. Capturas de revisão em `atividades-interativas-qa/`.

O ensaio local está em `packages/community-kids/tests/visual/serve-activity-interactive-preview.ts`; a captura e as verificações de navegador estão em `capture-activity-interactive.ts`. O servidor de ensaio em loopback usa dados fictícios, estado em memória e o avaliador puro real. A API simulada permite verificar a interação visual; a prova de persistência, transação, permissões e concorrência vem dos testes separados do Members com PostgreSQL real.

**TypeScript:** as checagens focalizadas passaram para o player/API/controles compartilhados, os consumidores Família e os novos testes/ensaios Kids; também passaram os oito arquivos de produção alterados/novos do Admin e os três novos testes/fixtures de autoria, importação e revisão. O foco de autoria identificou e confirmou a correção do tipo mutável usado no editor, que agora preserva as tuplas de dependência entre cartões. Os focos usam o compilador e as opções oficiais, sem relaxar a checagem estrita. As tentativas de typecheck completo excederam a memória do ambiente; a validação completa permanece pendente. Esses resultados focais complementam os testes e não substituem o CI completo exigido pelo repositório para mudanças no Core. A aprovação desse CI continua necessária antes de integrar e implantar.
