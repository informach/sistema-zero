# Mensagem para a outra sessão: MP-42, Raylib 2D

Pode adiantar a parte local da **MP-42: Multiplayer no Raylib 2D**, enquanto a frente principal termina a integração das MP-30 à MP-38 e revisa as entregas Python.

## Base e limites

Crie outra branch/worktree a partir de `bdf113da5`, preservando a MP-41. Informe separadamente seus commits novos e a herança das MP-40/41. A frente principal já qualificou a parte local da MP-40 em outra linha de integração, com correção no texto do campo privado e nos helpers de tipos; isso não significa aceite da MP-41 nem dispensa a revisão da herança.

Leia os contratos 00, o subplano 06, a MP-42 e a base comum. Preserve Família/Kids/Escola. Não alterar Core, kernel, Members, pagamentos, direitos, catálogo, infraestrutura ou CI. Não fazer push, merge, deploy ou acesso a banco. Não marcar a etapa concluída nem editar matriz/plano principal.

## Implementação local

1. Ponte tipada e adaptador fino `createPythonRaylib2dAdapter` sobre a base comum, com runtime/renderizador e módulo Python existentes de verdade. Sem SDK, rede, módulo `sz` ou licença provisórios.
2. Estado compartilhado vem do kernel: posição, geração, dono, collider e efeitos. Desenho, câmera e recursos gráficos são apresentação local; o motor não roda outra física para corrigir depois a posição.
3. Canal próprio, discriminado por motor. Turtle, Pygame Zero, pygame-ce e Raylib 3D não recebem comandos da partida Raylib 2D. Reaproveitar contratos comuns onde forem realmente iguais, sem copiar outra ponte inteira nem generalizar os demais motores sem necessidade.
4. A apresentação compartilhada fica fora da superfície lida pelo Python da criança, da captura/capa, da contagem de quadros e da pausa do Investigar. O programa individual conserva sua aparência e comportamento. A camada só nasce com uma partida efetiva.
5. Teclado/toque com teto de 30 intenções/s e filas limitadas. Unicode fora do protocolo fica só no programa local. Soltar com modificadores, perder foco, pausar, encerrar, falhar, rodar novamente e descartar não deixa comando preso.
6. Placar, turno, resultado e campo privado vêm da confirmação. Para escolhas privadas, usar o rótulo declarado nas regras; números permanecem números, sem somar 1; booleanos precisam de texto compreensível. Somente o dono recebe o privado.
7. Entrega de modelos/imagens atrasada ou recusada muda só a apresentação. Recursos têm orçamento, referências por geração e descarte definido. Nenhuma URL arbitrária do projeto vira capacidade do host.
8. Usar a identidade Kids: número, nome, símbolo/padrão e cor, com contraste e controles por toque. A identidade visual da janela e do personagem deve ser coerente.

## Verificação e revisão

- Provas com compilador real, kernel qualificado, quatro participações, três modos e híbrido, FPS/rede diferentes, concorrência, posse/gerações, privado, foco/pausa e execução antiga.
- Interpretador real com o módulo existente; não apresentar um mock positivo como prova do Raylib. Diferenciar protocolo/cena de pixels do navegador. Execução nativa fica na MP-49.
- Regressões individuais, testes de canal errado e fim de programa, limites, descarte e cem ciclos depois da última correção.
- Deixar bancada/spec do Chromium com Pyodide real, dois temas Kids e controles efetivos. Não dizer que um spec escrito foi executado.
- Um processo por vez. Abaixo de 4 GiB livres, não iniciar tipos, navegador ou baterias pesadas, nem fechar programas da dona. Deixar o código e os testes escritos; a frente principal pode qualificar no CI. Não adicionar skips silenciosos: o job obrigatório deve exigir o runtime que pretende provar.
- Rodar os geradores oficiais pertinentes. Não editar manualmente arquivos gerados, não recompilar ou substituir o kernel para acomodar a fixture.
- Rever os lotes e corrigir a causa; cada defeito corrigido precisa de teste que falhe antes e passe depois.

Os achados do kernel relatados nas MP-39/41 estão com a frente principal. Preserve a reprodução mínima da regra original que falha; mudar somente a fixture para evitar o caso não resolve o kernel. Não mexer nele nesta frente.

Entregue os commits em ordem, inventário, comandos/resultados e limites. Escreva `docs/qa/multiplayer/MP-42.md` e altere só a linha Estado da MP-42 no subplano. Separe implementação local, prova executada e pendência de integração. A frente principal fará revisão, correções, integração e aceite.
