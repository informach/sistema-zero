# 11. Recados e ajuda: o que mudou de função

Data: 24/12/2026. Faixas: Explorador ao Realizador. Pranchas em `gen/t11-ajuda.mjs`.
Os caminhos `kids/` e `app/` querem dizer `packages/community-kids/src/components/kids/` e `packages/community-kids/src/app/(app)/`.

## 1. O que mudou

Uma coisa só: toda explicação de "Como fazer" termina com "Ainda tem dúvida?" e o botão "Falar com a equipe". Ele abre os Recados, que já existem em todas as faixas.
Quem recebe e quem responde não muda. O Explorador já tem esse botão (`kids/explorador/espaco/ajuda.tsx:424-432`).

| Página | Faixa | Como é hoje | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|---|
| Uma explicação | Construtor | Termina nos passos e no "Veja também" (`app/como-fazer/[slug]/page.tsx:152`) | Entra "Ainda tem dúvida?" com "Falar com a equipe" | "Escolher entre ajuda, pausa, divisão da tarefa ou nova tentativa" | A saída aparece no lugar em que a dúvida sobra | Quem não conseguiu não precisa voltar à primeira página da ajuda |
| Uma explicação | Inventor | Igual ao Construtor (`app/como-fazer/[slug]/page.tsx:152`) | Igual ao Construtor | "Mantenha uma via privada para pedir ajuda" | O pedido vai só para a equipe, sem passar pela turma | Pede ajuda sem se expor |
| Uma explicação | Arquiteto | Igual ao Construtor (`app/como-fazer/[slug]/page.tsx:152`) | Igual ao Construtor | "Formas de pedir apoio que preservem sua privacidade" | O caminho particular fica à vista, em vez de depender de achar os Recados | Escolhe pedir apoio sem comentar em público |
| Uma explicação | Visionário | Igual ao Construtor (`app/como-fazer/[slug]/page.tsx:152`) | Igual ao Construtor | "Confira como consulta fontes, registra decisões e comunica dúvidas" | Ler a explicação e contar a dúvida ficam em sequência | A pergunta sai enquanto ainda está clara |
| Uma explicação | Realizador | Igual ao Construtor (`app/como-fazer/[slug]/page.tsx:152`) | Igual ao Construtor | "Uma forma privada de pedir apoio" | Nenhuma página de ajuda fica sem próximo passo | Quem está começando no computador não fica preso |

## 2. O que ficou como está

| Página | Faixas | Conferido em | O que muda só no desenho ou na palavra |
|---|---|---|---|
| Recados: lista, vazio e falha | Todas | `app/recados/recados-client.tsx:70-217`, `kids/explorador/convivio-recados.tsx:186-232` | "Como funciona um recado" continua do Construtor em diante (`app/recados/page.tsx:106`, `172`) |
| Um pedido guardado, esperando | Todas | `app/recados/help-center.tsx:29` | Nada além do visual |
| Um recado aberto e a resposta | Todas | `app/recados/[threadId]/recado-thread-client.tsx`, `kids/explorador/convivio-recados.tsx` | Respostas prontas continuam só no Explorador. O microfone continua em todas |
| Preciso de ajuda | Todas | `app/recados/help-center.tsx:341-414`, `app/recados/pedir-ajuda/page.tsx:10` | Seis assuntos só no Explorador; três partes só no Inventor. No Explorador a página vira janela |
| Algo me incomodou | Todas | `app/recados/help-center.tsx:360`, `kids/explorador/convivio-recados.tsx:931`, `1007-1022` | Continua sem microfone em todas, de propósito. Contar é opcional no Explorador e preciso do Construtor em diante. "Outra criança" vira "Outro participante" do Arquiteto em diante |
| Me ajuda e Como fazer, primeira página | Todas | `kids/explorador/espaco/ajuda.tsx:134-146`, `app/como-fazer/page.tsx:134-252` | As duas dicas de uso continuam só no Realizador (`app/como-fazer/page.tsx:192`) |
| Um assunto | Todas | `kids/explorador/espaco/ajuda.tsx:30`, `315`, `app/como-fazer/colecao/[slug]/page.tsx` | Explorador com seis por vez e "Ver mais" |
| Uma explicação no Explorador | Explorador | `kids/explorador/espaco/ajuda.tsx:360` | Todos os passos à vista, com figura, número e Ouvir |
| Procurar e procurar sem resposta | Todas | `kids/help/help-search.tsx:78` | O caminho para a equipe, que já está na mesma página, sobe para junto da resposta vazia |
| Assunto vazio | Todas | `app/como-fazer/colecao/[slug]/page.tsx:72` | Um caminho só: ver os assuntos |
| A ajuda não veio | Todas | `app/como-fazer/page.tsx:57-65` | "Falar com a equipe" nessa tela continua só no Explorador |
