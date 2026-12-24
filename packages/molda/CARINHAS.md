# Carinhas no Molda

## Proposta para os personagens criados pela criança

O Pinta já usa `@sistemazero/core/character-face`. O pacote oferece seis estilos, peças, desenhos livres, a lista de expressões e o SVG para cada uma delas. A edição e a exportação abaixo são a próxima etapa do Molda. O editor 3D ainda não grava esse vínculo.

## O que aparece para a criança

1. Selecione a cabeça ou outra peça e toque em **Carinhas**. O Zappy pode ler “Toque onde vai ficar o rosto”. Uma prévia acompanha o toque na superfície. Funciona até numa estrela ou num carro.
2. Toque num dos seis rostos. O editor gera a expressão normal e mais quatro. Um contorno mostra a área que receberá olhos e boca. A pintura que já estava na peça continua intocada.
3. Arraste para posicionar e ajuste tamanho e giro. Use uma alça própria para girar o modelo e conferir de lado. Se o rosto atravessar uma borda, deixe visível o recorte e ofereça **Caber aqui**. Nunca aplique a mesma cara no verso.
4. Teste as cinco expressões no modelo. Em **Detalhes**, troque olhos, boca, sobrancelhas e tinta. Em **Desenhar**, substitua uma expressão por um desenho livre. **Usar estilo** restaura só aquela expressão.
5. **Pronto** grava uma ação que dá para desfazer. **Tirar** recupera a pintura original. Com o bloco Carinha, a mudança acompanha a cabeça ao andar, virar e trocar de pose.

No Faísca, use cartões grandes com ícones, prévia e a escuta da plataforma. No Explorador, acrescente nomes curtos. Nos demais perfis, preserve a apresentação ativa e ofereça ajuste numérico e encaixe preciso. A autoria independe de ter o Cena Viva instalado. A extensão consome o recurso.

## Como preservar o rosto na peça

- Guarde no modelo um vínculo opcional com o identificador da peça e a superfície escolhida. Em caixas, use o identificador da face e coordenadas locais UV. Em malhas, guarde o triângulo e as coordenadas baricêntricas do toque, com a orientação tangente. A transformação do rosto é local à peça. A câmera pode girar livremente.
- Use o primeiro ponto visível do raio do toque. Na superfície curva, projete apenas nos triângulos vizinhos voltados para o mesmo lado. Recorte o adesivo no limite da peça. Em uma alteração de topologia que invalide o encaixe, peça para recolocar o rosto e preserve os desenhos.
- Reutilize `CharacterFace`, `faceField`, `expressions` e `faceUrl` do núcleo. Componha a pintura e a transparência da expressão sem gravar por cima da pele original. Atualize a prévia e a miniatura normal. Ao duplicar, refaça os vínculos com os novos identificadores. Não replique uma segunda cara no gêmeo do espelho automaticamente.
- Inclua o vínculo em salvar, reabrir, importar, sincronizar e desfazer. Valide a peça, a superfície, a orientação, os limites de desenho e a versão de leitura do cliente. Modelos antigos devem continuar funcionando.

## Exportação e uso fora do Cena Viva

Hoje `src/export/modelGlb.ts` monta um atlas e uma malha fundida. Em `src/export/glb.ts`, há um único nó. Preserve a malha do corpo. Reserve uma região do atlas para cada expressão e gere só a pequena superfície recortada do rosto com as UVs correspondentes. Para não haver cintilação, confira a profundidade em todos os ângulos e distâncias.

Na cena padrão do GLB, exiba apenas o corpo e a expressão normal. Para o Estúdio, mantenha as quatro alternativas no arquivo e declare os índices em metadados versionados do modelo. O carregador deve instanciar as alternativas ocultas. Use os nomes `cara-normal-0`, `cara-feliz-0`, `cara-triste-0`, `cara-bravo-0` e `cara-surpreso-0` reconhecidos pelo Cena Viva. Outros consumidores podem usar a mesma lista. Confirme que a otimização e a clonagem preservam os nomes e a independência das instâncias.

Quando o modelo não tiver vínculo ou faltar a expressão solicitada, preserve a pintura e exiba o balão de emoção no Cena Viva. Uma exportação estática deve mostrar só a expressão normal.

## Validação antes da liberação

- Criar e reabrir uma cabeça cúbica, uma esfera e uma peça inclinada com textura. Conferir frente, verso, giro, escala, animação, troca de pose e espelho.
- Testar duas instâncias do mesmo modelo com emoções diferentes, reiniciar e conferir a expressão inicial. Conferir um projeto antigo sem vínculo.
- Abrir o GLB em um visualizador comum. Verificar que não há cinco rostos sobrepostos e que o corpo continua único.
- Medir bytes, triângulos e atlas contra os limites do Molda e do Estúdio. Se não couber, explicar como reduzir a resolução antes do envio. Nunca descartar uma expressão silenciosamente.
