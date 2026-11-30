# Diretrizes visuais e de experiência — obrigatórias nas quatro fases

Versão 1.0 · 29/11/2026. Este documento define a execução visual dos planos, preservando a identidade existente. Não é uma proposta de nova marca nem tela implementada.

## Três espaços, três identidades preservadas

| Espaço | Quem usa e o que precisa fazer | Base visual e comportamento |
|---|---|---|
| Kids | Criança cria, retoma, testa, joga, pede ajuda e identifica o contexto atual | Preservar linguagem, fontes, paletas selecionáveis, personagens, avatar/quarto, navegação, cartões, botões e ferramentas atuais do Kids. Novas bibliotecas e oficinas devem parecer parte desse mesmo espaço. |
| Responsáveis no Kids `/pais` | Responsável acompanha cada criança, entende acessos e compartilhamentos, controla, paga e conversa | Preservar o shell próprio dos pais e sua linguagem adulta, clareza e hierarquia. Melhorar acompanhamento/compra/controles sem transformar a área em dashboard infantil ou removê-la com a área de aluno adulto. |
| Portal institucional no `community` | Gestor, coordenador, professor ou profissional trabalha com sua instituição/turma, contrato e alunos | Evoluir a identidade já existente no community adulto para trabalho institucional, com navegação e densidade adequadas a cada papel. Escolas e parceiras compartilham esse portal; não recebem uma identidade visual nova a cada módulo. |

Uma pessoa pode ser responsável e professora. Trocar de espaço deve ser uma ação explícita e compreensível, preservando o padrão de cada área e mostrando o papel/contexto. Acesso a dados continua decidido no servidor. Marca da escola/clínica identifica contexto; não substitui indiscriminadamente a marca, navegação ou tema da plataforma.

## Fontes reais verificadas na main

| Caminho | Responsabilidade e regra |
|---|---|
| `packages/ui/src/tokens/palettes.ts` | Registro canônico das paletas e overrides aprovados; cor não nasce em CSS local de uma tela. |
| `packages/ui/src/tokens/recipe.ts` | Receita dos tokens; novas necessidades derivam da semântica existente, sem copiar uma paleta independente. |
| `packages/ui/src/styles/palettes/community.css` | CSS gerado; não editar manualmente. |
| `packages/ui/src/styles/community-kids-theme.css` | Aliases de contrato `--sz-community-*`; manter nomes usados por aplicativos/embarcados. |
| `packages/ui/src/styles/theme-kids.css` | Aliases `--sz-kids-*`; não são fonte independente de valores. |
| `packages/ui/src/styles/tool-chrome.css` | Aparência compartilhada das ferramentas; assegurar imports e geração Tailwind. |
| `packages/community-kids/src/app/globals.css` | Semântica/imports/source do Kids; novas telas precisam herdar essa cadeia. |
| `packages/community-kids/src/app/pais/_components/parent-shell.tsx` | Estrutura e navegação próprias dos responsáveis. |
| `packages/community/src/app/globals.css` | Semântica/imports/source do futuro portal; preservar coerência com sua identidade. |
| `packages/member-shell/src/components/cosmetics/skin.ts` | Pele e texto por audiência; não confundir skin adulta de componentes compartilhados com manutenção da antiga oferta de aluno adulto. |
| `packages/ui/src/components/ui/brand-logo.tsx` | Marca reutilizável; não redesenhar logo por tela. |

A main usa registro canônico que gera CSS e aliases. Copiar valores de `theme-kids.css` como nova fonte criaria divergência. Remover a área adulta não autoriza apagar skins, tokens ou componentes usados por responsáveis, portal ou ferramentas. O nome histórico de um arquivo não determina se ele é descartável.

## Leitura da referência fornecida

Arquivo: `C:/Users/tocha/Downloads/Sistema Zero Famílias e Escolas (1).html`. A leitura de 29/11/2026 identificou 41 telas organizadas em cinco conjuntos. Foram renderizadas e inspecionadas visualmente A1, B5, C2, D2 e E2; as demais telas entram como mapa de orientação a revisar nas tarefas correspondentes, sem alegação de revisão visual individual de todas elas.

| Conjunto de exemplos | Orientação aproveitada | Tarefas de aplicação |
|---|---|---|
| A1–A10: equipe/gestão | Organização, primeiros passos, importação, aparelhos, crachás, gestão de pessoas, vagas/cobrança e relatórios com hierarquia clara | P2-01/P2-02/P2-05/P2-06/P2-10/P2-13; P3-01/P3-02/P3-04 |
| B1–B12: família/pais | Bilhete/código, acesso concluído, visão de família/filho, o que cada instituição vê, conta/planos, recados e limites | P1-02/P1-06/P1-14/P1-18; P2-03/P2-04/P2-09; P3-02/P3-05 |
| C1–C7: criança | Entrada contextual, tarefa em destaque, retomar, Jornada, Mural, recados e identificação da escola | P1-11/P1-14/P1-15; P2-08/P2-09/P2-10; P3-03/P3-05/P3-06 |
| D1–D6: professor/entrada | Formação, visão da turma, atribuir, acompanhar e conversar; escolha consciente da área | P2-02/P2-08/P2-09/P2-13/P2-14; P3-03/P3-04/P3-08 |
| E1–E6: instituição parceira | Código, coordenação, plano combinado, crianças atendidas, aparelho e vagas/famílias | P2-03/P2-04/P2-05/P2-08/P2-10/P2-13/P2-14 |

**Aproveitar a organização; atualizar as regras.** Esses exemplos contêm texto/preços/planos da concepção anterior. Não reintroduzir encontro75min, pacote fixo de seis, restrição a um vínculo, biblioteca incluída na base, ranking/XP por biblioteca, avaliação clínica ou atendimento ao destino errado. Tela de “BNCC” precisa mostrar o recorte curricular factual aprovado; não simular certificação de aprendizagem. IA/Zappy nos exemplos não autoriza ativação sem política, consentimento, janela e quota. Informações exemplificadas não são dados reais.

Na B5 inspecionada, os cartões separam filhos, prática, escola, instituição e ações do responsável; essa hierarquia orienta acompanhamento contextual. Na C2, a tarefa atual e “continuar” têm prioridade sobre exploração, mantendo a Jornada visível. Na E2, pendências da gestão e equipe ficam legíveis sem misturar informação financeira da família ao acompanhamento. As cores ou proporções dos mockups não sobrepõem os tokens e componentes atuais da plataforma.

## Intenção e consistência a documentar antes de desenhar

- **Domínio:** Jornada, postos, criação, oficina, família, turma, instituição, Mural e plano combinado. Usar esses conceitos com o significado da proposta e sem inventar jargões de dashboard.
- **Mundo visual existente:** âncora escura do menu, chão claro, cartões, azul, rosa, verde, amarelo e demais acentos já definidos nos tokens. Herança e seleção de paleta existentes prevalecem sobre preferência do implementador.
- **Assinatura:** a criança mantém sua Jornada/criações e seu perfil ao trocar de contexto; interface explicita origem, interlocutor e ação seguinte com os padrões visuais da casa. Esse reconhecimento aparece no cabeçalho, tarefa, retomada, ajuda e acompanhamento.
- **Três atalhos visuais a evitar:** dashboard genérico→shell e componentes do espaço; CSS local com novas cores→tokens canônicos; mesma densidade para criança/gestão→hierarquia e volume de informação ajustados ao papel, sem romper identidade.

Antes de cada fluxo novo, registrar no PR: pessoa/tarefa, sensação esperada a partir do padrão atual, tokens usados, profundidade/superfícies, tipografia e escala de espaçamento herdadas; indicar componentes reutilizados e motivo do layout. Não redesenhar tudo para parecer mais moderno, nem aplicar automaticamente a estética da documentação HTML à plataforma.

## Processo obrigatório por fase

1. **P1-01:** inventariar telas reais da main de Kids, pais, community e ferramentas; tokens, fontes, ícones, raios, sombras, espaçamento, movimento e navegação. Produzir catálogo visual com capturas e componentes. Referência HTML orienta; plataforma atual define identidade. Não iniciar cada tela de uma folha em branco.
2. **P1-18:** apresentar fluxos completos de Kids e pais usando esse catálogo: assinatura, extra, avulso, bolsa, biblioteca, oficina, acompanhamento, ajuda, controles e conta. Revisar também estados vazio, bloqueado com explicação, carregando, erro, processamento e retorno de operação interrompida.
3. **P2-13:** transformar community em portal institucional preservando sua direção visual e biblioteca compartilhada. Entregar navegação por papel, contexto explícito e telas de todos os módulos; não montar cada painel com outro conjunto de estilos. Remoção da área adulta não remove aparência ou recursos necessários ao portal.
4. **P3-06:** avaliar distribuição da aula presencial no tablet com tarefas reais. Instrução, editor/jogo e ajuda podem alternar painéis ou ocupar áreas simultâneas conforme espaço; decisão nasce do ensaio. Não impor coluna única, nem reduzir dashboard desktop por escala até ficar ilegível.
5. **P4-01/P4-06:** revisar expansão e eliminar divergências acumuladas; não adiar o acabamento das fases anteriores para essa fase. Toda publicação nova mantém o padrão do seu espaço.

Design e engenharia fazem revisão conjunta; produto/direção aceitam os fluxos e fidelidade antes da ativação do público. Reutilizar componente não dispensa inspeção visual no navegador, com fonte/ícone carregados e conteúdo realista.

## Critérios visuais verificáveis V01–V12

| ID | Exigência | Evidência de aceite |
|---|---|---|
| V01 | Identidade correta por espaço | Capturas lado a lado da tela existente e nova no mesmo espaço, tokens/fontes/ícones/superfícies coerentes; Kids não sofre alteração involuntária. |
| V02 | Uma fonte de tokens e componentes | Review de imports e estilos; nenhum hexadecimal arbitrário, CSS gerado editado manualmente ou shell copiado em cada módulo. Mudança de token partilhado testa todos os consumidores. |
| V03 | Reconhecimento de pessoa e contexto | Usuário identifica espaço, criança/instituição/turma, responsável pela ajuda e próxima ação; troca explícita sem mudar permissão no cliente. |
| V04 | Fluxo completo e estados consistentes | Loading/vazio/erro/pendência/negado/sucesso/reconexão têm apresentação da casa, ação de recuperação e texto compreensível. Não usar toast como único registro de operação financeira. |
| V05 | Presencial utilizável no tablet | Ensaio iPad/Android físico, retrato/paisagem, touch/alternativa ao arraste, teclado, safe area, suspensão e rede; controles e instrução não cobrem o trabalho. |
| V06 | Responsividade por modalidade | Desktop/tablet/celular sem overflow de página ou CTA inacessível; tabelas largas podem ter rolagem local sinalizada. Presencial tablet principal; gravado/online desktop principal. |
| V07 | Acessibilidade funcional | Teclado/foco visível, labels/erros, semântica, leitura por tecnologia assistiva, contraste, zoom e redução de movimento testados. Alvos de toque compatíveis com uso infantil e aparelhos qualificados. |
| V08 | Privacidade legível na interface | Pais entendem o que escola/clínica vê; profissional não recebe dados financeiros familiares; interface não sugere compartilhamento ou moderação fora do recorte real. |
| V09 | Acabamento da marca | Logo, fonte, escala tipográfica, margens, alinhamentos, imagens, ícones, raios, sombras e movimento conferidos; sem fonte fallback final, imagens quebradas ou classes Tailwind ausentes. |
| V10 | Retomada segura visível | Salvando/salvo/falhou/conflito, recuperação de rede e progresso não são ambíguos; voltar/trocar aluno não perde silenciosamente trabalho. |
| V11 | Hierarquia e volume adequados | Criança vê tarefa/criação antes de métricas; pais distinguem filhos e fontes; gestor vê ação/pendência e dado autorizado. A tela não vira coleção indiferenciada de cartões. |
| V12 | Aprovação antes do público correspondente | Evidência de design/UX ligada ao gate F1/F2/F3, com telas/papéis/aparelhos e responsável; não há liberação só porque o build passou. |

Cada fase mantém checklist V01–V12 no seu aceite e regressão dos espaços afetados. Baseline visual não é atualizada em massa para esconder regressão: diferenças são justificadas e aprovadas. Não exigir pixel idêntico para layouts novos; exigir continuidade do sistema visual e qualidade funcional, com inspeção humana além de screenshots automatizadas.

## Comandos e testes

Na raiz, executar `bun run --filter @sistemazero/ui test`, `bun run --filter @sistemazero/ui typecheck`, `bun run typecheck:kids`, `bun run test:kids`, `bun run build:kids`; portal alterado acrescenta `bun run typecheck:community`, `bun run test:community`, `bun run build:community`. No pacote ui, `bun run tokens:gen` só quando houver alteração intencional e aprovada no registro/receita; conferir diff do CSS gerado e consumidores.

Adicionar cenários Playwright/capturas por espaço e estado nos testes de cada tarefa de interface. Executar smoke e lesson-layout no Kids; conferir ferramentas embutidas, consentimentos e checkout. Fixtures visuais usam dados sintéticos e versão estabilizada de fontes, sem desativar validação ou permissão do produto. As imagens de referência anexadas ao pacote são orientação, não prova da interface implementada.
