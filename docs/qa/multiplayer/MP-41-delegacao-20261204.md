# Mensagem para a outra sessão: MP-41, Pygame-ce

Pode adiantar a parte local da **MP-41: Multiplayer no Pygame-ce**, enquanto a frente principal revisa a MP-40 e integra as MP-30 à MP-38.

## Base e limites

- Crie outra branch e worktree a partir da sua entrega `58e9ee246`. Preserve a branch da MP-40 e informe que seus 13 commits são herança, ainda sem aceite integrado. Entregue a lista só dos commits novos da MP-41.
- Leia `06-adaptadores-python.md`, os contratos `00` e o harness/base comum. Preserve as decisões da proposta Família/Kids/Escola. Não alterar Members, pagamentos, direitos, Core, catálogo ou infraestrutura.
- Não fazer push, merge, deploy nem acesso a banco. Não marcar a MP-41 concluída, nem editar a matriz ou o estado do plano principal.
- As portas, o SDK, o módulo fornecido `sz`, o servidor e a autorização continuam com a frente principal. Não criar rede, SDK, licença ou interpretador provisório para contornar essas dependências.

## Entrega local

1. Implementar a ponte tipada e o adaptador fino `createPythonPygameAdapter` sobre a base comum, usando o renderer e o interpretador reais do pygame-ce.
2. Reaproveitar a camada de apresentação da MP-40 onde o contrato for o mesmo. Extrair código comum pequeno quando necessário; não copiar uma segunda implementação inteira. Conservar os discriminadores por motor: comandos do Pygame Zero e do Turtle não podem alcançar o Pygame-ce, e o contrário também não.
3. Surface, Rect, fonte, som e imagem da criança continuam locais. Um `pygame.Rect` arbitrário não se transforma num objeto distribuído. A partida usa entidades/gerações/dono e colliders declarados, com tamanho independente da imagem.
4. A camada compartilhada deve ficar fora da superfície que Python lê, do screenshot/capa do projeto, do contador de quadros e da pausa do Investigar. Não corrigir a posição depois de uma segunda física local decidir outra colisão.
5. Tick/FPS local limita apresentação, não o relógio autoritativo. Inputs de teclado e toque têm teto de 30 por segundo, filas limitadas e sem tecla presa. Entrada Unicode que o canal não admite permanece no jogo local, sem gerar mensagem inválida da partida. A soltura usa a tecla física originalmente pressionada.
6. Quit, erro, stop, reset, descarte e execução antiga precisam soltar comandos e recursos. Receba o sinal de ciclo de vida do anfitrião; não invente uma mensagem de fechamento que a sessão não fornece. Registre as dependências reais para a integração da prévia.
7. Estado, placar, turno, resultado, efeitos e campo privado vêm da confirmação do kernel. Reaplicar o mesmo estado não duplica efeito; só o dono vê o privado. Nenhum resultado autoral concede prêmio da plataforma.

## Provas e revisão

- Compilador real, kernel qualificado e três modos, incluindo híbrido, FPS diferente por tela, imagem atrasada, concorrência, geração/posse, privado, foco/pausa, quit/erro/reset e execução antiga.
- Interpretador CPython real e regressões do Pygame-ce individual; cem ciclos depois das últimas correções.
- Deixar a bancada e o spec de Chromium com Pyodide real e os dois temas Kids. Diferenciar pixels do motor das provas sem desenho. Testar teclado e toque de verdade onde suportados, registrando o que foi apenas entrada DOM no teste.
- Use a identidade Kids existente: jogador com número/nome/símbolo/padrão e cor, contraste e texto legível, sem depender apenas da cor.
- Rodar os geradores oficiais pertinentes e conferir drift; preservar os fontes portáteis e exemplos individuais. Não editar arquivos gerados manualmente.
- Um processo por vez. Com menos de 4 GiB livres, não iniciar tipos, navegador ou baterias pesadas e não fechar programas da dona. Não esperar memória para escrever os testes. A frente principal pode executar a qualificação pesada no CI; marcar como não executado o que não rodou.
- Rever cada lote, corrigir a causa e acrescentar uma prova que falhe antes e passe depois para cada defeito encontrado. Não substituir o kernel nem o interpretador por um mock positivo.

Entregue commits em ordem, inventário de arquivos, relatório `docs/qa/multiplayer/MP-41.md`, logs e limites das evidências. Atualize só a linha de Estado da MP-41 no subplano. Separe claramente código implementado, teste executado e pendência de integração. A frente principal vai revisar, corrigir, integrar e qualificar a entrega.
