# Carinhas no Molda

## Criar

1. Selecione a cabeça ou outra peça e toque no botão de rosto **Carinhas**. Quando só há uma peça, o editor usa essa peça. Com várias peças e sem seleção, escolha pelo nome.
2. Escolha um dos seis estilos. Em **Mover**, toque na superfície para colocar o rosto ou arraste para reposicionar. Em **Girar peça**, arraste para ver o lado desejado e volte a **Mover**. Os controles ajustam o tamanho e a inclinação. **Caber aqui** sugere um tamanho para o espaço disponível.
3. Teste as cinco expressões. Em **Detalhes**, escolha olhos, boca, sobrancelhas e cor. Em **Desenhar**, substitua uma das expressões. **Usar estilo** restaura aquela expressão.
4. **Pronto** grava uma edição que pode ser desfeita. **Tirar** remove a carinha e mantém a pintura da peça. Para evitar olhos duplicados, deixe o local do rosto livre de olhos e boca pintados à mão.
5. Salve o personagem e envie a versão atualizada ao Estúdio. Cópias antigas incorporadas a projetos continuam iguais até serem atualizadas.

O botão aparece na oficina e no bloco de aula. A alteração respeita o acesso às peças e os bloqueios de edição. A aula guarda o documento editável. O GLB é gerado na exportação. Se a peça mudar a ponto de perder a superfície escolhida, reabra **Carinhas** e toque de novo. Os desenhos continuam disponíveis.

## Contrato para quem desenvolve

- Cada nó de malha pode ter um `expressionFace`. A posição usa superfície, triângulo local e pesos baricêntricos. A cópia automática de espelho fica sem um segundo rosto. O recorte acompanha a peça e os pesos dos ossos. Em malha livre, a projeção fica na face escolhida. Use uma face larga para que a expressão caiba.
- O estilo e os desenhos editáveis vêm de `@sistemazero/core/character-face`. A confirmação gera uma folha RGBA de cinco células de 160 × 160, comprimida com DEFLATE no documento. O exportador monta o PNG sem precisar de DOM. Os vértices da camada extra contam nas estatísticas de exportação e a textura entra no limite de pixels.
- O GLB tem uma camada com `extras.szCarinha = 1` e `szSemContato = true`. Os UVs iniciais mostram apenas a primeira célula. Um visualizador GLB comum mostra a expressão normal. Para animar, preserve os extras, o material e o mapa de textura ao otimizar o modelo.
- No Cena Viva, **Carinha** troca todas as carinhas vinculadas àquela instância. Sem vínculo, o personagem mantém o aspecto original e recebe o balão de emoção. Os personagens prontos que já usavam malhas por expressão continuam funcionando.
- Consulte [Carinhas no Estúdio e no Studio Pro](../studio/CARINHAS.md) para os exemplos em JavaScript e [Carinhas no Pinta](../pinta/CARINHAS.md) para a versão 2D.

## Conferência

Abra uma caixa e uma esfera no editor e na aula. Confira frente, lateral, verso, espelho, desfazer, reabrir, remover e entrega somente para leitura. Em seguida, exporte o GLB, carregue duas cópias e mude a expressão de apenas uma. Teste também um modelo sem carinha. Os testes do documento, pesos, recorte e validador oficial do GLB ficam em `src/model/expressions.test.ts`.
