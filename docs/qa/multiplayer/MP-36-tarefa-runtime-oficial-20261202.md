# MP-36: APIs oficiais do runtime Jogo 3D

Tarefa para a sessão externa após a entrega da ponte local em `ebaea61b8`. A frente principal concluiu a MP-09 e recebeu os sete commits da ponte para revisão; a reconciliação comum, o adaptador e o runner continuam com ela. Não iniciar outro adaptador enquanto essas bases estiverem pendentes.

Criar nova branch `feat/multiplayer-game3d-runtime-mp36`, em worktree própria, a partir de `ebaea61b8`. Preservar a branch da ponte entregue. Ler a MP-36 no subplano 05, os contratos normativos e o QA da entrega local. Este complemento faz parte da MP-36 e não a encerra sozinho.

## Objetivo

Fechar as lacunas oficiais do motor identificadas no QA, permitindo que a ponte use contratos do runtime real. A publicação e a prévia reais continuam pertencendo às MP-21/22/27/31. Não criar uma prévia alternativa ou um adaptador provisório.

## Escopo

1. Disponibilizar uma forma oficial de obter a cena vigente, sem `window.__mpScene`, acesso a variáveis privadas ou alteração textual do runtime nas fixtures. Definir comportamento antes da criação, após descarte, troca de cena e falha da fábrica. Uma cena antiga nunca volta a ser a vigente.
2. Oferecer pausa/retomada e notificações de recomeço/descarte pelo ciclo de vida real. A ponte não deve inferir um recomeço exclusivamente na próxima escrita. Evitar eventos duplicados e reentrância; soltar os controles ao pausar e invalidar handles antigos.
3. Expor operações de quaternion e escala por eixo, com validação de valores finitos, convenções de eixos/unidades documentadas e regressões para rotação espelhada. Preservar a API didática existente de graus e escala uniforme.
4. Acrescentar apresentação de cápsula com dimensões derivadas dos colliders autorizados. O collider continua no kernel. GLB e placeholder só mudam a aparência; nunca definem a física por bounding box.
5. Criar uma camada de objetos de apresentação com ownership e orçamento próprios, fora da contagem de 300 objetos autorais e dos cliques do projeto. Isso não pode remover os limites de recursos. Definir limpeza, materiais/geometrias/texturas compartilhados, GLB tardio, descarte e transição de cenas.
6. Consumir essas APIs na ponte e nas fixtures da própria entrega. Remover os caminhos provisórios correspondentes, sem manter uma segunda implementação silenciosa como fallback. Separar a mudança do motor e a adaptação da ponte em commits.

Os nomes e caminhos devem seguir as APIs e a composição reais do repositório. O plano cita `game-3d/{runtime,runtimePlatform,runtimeScene,runtimeModelAssets}.ts`; conferir a propriedade dos fragmentos compartilhados antes de alterar. Se uma capacidade pertence a um módulo compartilhado existente, implementar na fonte dona e qualificar os consumidores afetados. Não duplicar código no motor para evitar o dono real.

## Arquivos gerados

Executar os geradores oficiais de cada fonte alterada e suas conferências, em commits separados dos arquivos escritos à mão quando houver impacto compartilhado. O `check:scene3d-runtime` já falha na base informada: reproduzir a causa, corrigir na fonte ou no gerador responsável e comprovar repetibilidade. Não aceitar apenas a ressalva histórica, editar a cópia gerada manualmente ou enfraquecer a conferência. Conferir também cópias Pro e declarações quando o contrato do runtime as afetar.

## Verificação e entrega

- Testes diretos das novas APIs no runtime real e da ponte consumindo-as; negativas e regressões para cena antiga, fábrica com erro, pausa, controles presos, câmera, quaternion/escala, cápsula, contagem/cliques e recursos compartilhados.
- Jogo individual com e sem a ponte preservado. Nenhuma segunda simulação física de entidades compartilhadas.
- Kernel qualificado e passos explícitos nos três modos, sem copiar a reconciliação comum. Cem recomeços/encerramentos com recursos e listeners estáveis.
- Chromium com WebGL real, teclado e toque quando pertinente, captura dos pixels e identidade Kids nos dois temas. Distinguir transformações em Bun de pixels desenhados no navegador. Não substituir o motor por um mock nos caminhos positivos.
- Regressões dos motores/fragmentos efetivamente alterados, tipos do escopo, Biome e verificações geradas. Fazer revisão, corrigir os achados e repetir os testes afetados. Evitar compilar tipos pesados junto com ensaios de tempo; congelar fontes na rodada final.
- Entregar commits locais pequenos, SHAs, comandos/resultados e QA complementar. Atualizar só a linha de estado da MP-36 no subplano e seus relatórios; não marcar a tarefa inteira concluída.

Sem alterações no contrato comum dos adaptadores, reconciliador, runner/harness, kernel, regras de direitos, Members, Auth, catálogo ou infraestrutura. Não alterar configuração de CI para dispensar testes. Suíte completa, tipos globais, integração com o adaptador, Firefox/WebKit e aceite online ficam com a frente principal. Nenhum push, merge, deploy ou acesso a banco compartilhado.
