# Digitação nas atividades

Cada faixa do Kids tem um curso de três módulos com nove aulas, três bibliotecas com três atividades cada e um desafio final em três partes. O curso ensina o gesto, a biblioteca varia o modelo e a última atividade combina as habilidades. Os três momentos de cada aula e as três rodadas de cada atividade usam o mesmo programa de Digitação. A conclusão exige digitar o modelo completo. A pessoa pode pausar, corrigir e tentar de novo. Ritmo e precisão são informações para quem pratica.

As duas mãos ficam visíveis nas sete faixas, no treino do Meu Computador, no bloco **Faça você** da aula e na atividade direta da biblioteca. O destaque da tecla e do dedo segue o nível da rodada.

| Nível | Quando o destaque aparece |
| --- | --- |
| Básico | A cada tecla |
| Intermediário | Após quatro segundos de pausa com a rodada visível, ao errar ou ao tocar em **Dica** |
| Avançado | Ao errar ou ao tocar em **Dica** |
| Desafio final | Ao tocar em **Dica** |

A pista vale para o toque atual. Quando uma tecla exige Shift, a indicação inclui o mindinho da mão oposta. No teclado da tela, toque primeiro em Shift e depois na tecla. No teclado físico, mantenha Shift pressionado enquanto digita. No Meu Computador, consultar **Missões** ou **Evolução** e voltar a **Treino** mantém a frase.

O progresso da atividade fica com a aula ou com a biblioteca. Os modelos das trilhas não concedem estrelas nas missões do treino livre. O acesso segue o catálogo de trilhas de Aprender. As três bibliotecas usam o mapa de atividades do Kids.

| Faixa | Habilidade em foco | Desafio |
| --- | --- | --- |
| Faísca | Reconhecer vogais e números, repetir e alternar toques | A senha do Zappy |
| Explorador | Escrever palavras, usar espaços, cedilha e acentos | Um convite no parque |
| Construtor | Combinar maiúsculas, pontuação, horários e quantidades | O anúncio da feira |
| Inventor | Registrar leituras, comparações e comandos | Alerta na estufa |
| Arquiteto | Transcrever medidas, cálculos e código | A entrega do pátio |
| Visionário | Conferir valores, porcentagens e comunicados | O balanço do festival |
| Realizador | Escrever mensagens profissionais com data e preço | Pedido confirmado |

## Manutenção

Edite as sequências em `conteudo.ts` e os nomes para os alunos em `packages/core/src/activity-library/learner-names.ts`. Preserve as chaves já publicadas. A partir da raiz, com as dependências instaladas e o Chromium do Playwright disponível (ou a variável `CHROMIUM` com o caminho do executável), rode os comandos abaixo.

```sh
bun docs/aulas-interativas-tecnico/digitacao/gerar.ts
bun docs/aulas-interativas-tecnico/digitacao/cadernos.ts
bun test docs/aulas-interativas-tecnico/qa/digitacao.test.ts scripts/cursos/lib/trilha-por-faixa.test.ts
```

## Cadastro em staging

O deploy precisa incluir o suporte a `typing.phrase` em Members, Kids e Admin antes da importação. O envio ao Git não publica o conteúdo. Use uma sessão autorizada da equipe.

1. No Admin, confira ou cadastre a área **Digitação** com identificador `digitacao`, público de alunos e intervalo de Faísca a Realizador. Para cada faixa, crie ou localize o curso Kids com o identificador de `digitacao/nativo/curso.json`.
2. Siga o [cadastro de cursos](../../operations/cursos-passo-a-passo.md) com a pasta `docs/aulas-interativas/<faixa>/digitacao/nativo` e a opção `--capa-do-curso` apontando para o arquivo `capa.jpg` dessa pasta. Cada aula reúne um vídeo planejado com capa própria, orientação do Zappy e prática obrigatória no bloco Faça você, sem abrir a área de trabalho. Vincule as gravações antes de publicar. O passo a passo é um download sem prévia de livro. Vincule o PDF ao bloco de materiais da primeira aula e confira as vozes.
3. Use a [importação de bibliotecas](../../operations/publicar-bibliotecas.md) para os três arquivos de `bibliotecas/digitacao` e o arquivo de `digitacao/avaliacoes` da faixa. Confira a ordem das três atividades de cada nível e publique as bibliotecas.
4. Para cada `digitacao/trilha.json`, use `scripts/cursos/trilha-por-faixa.ts` com os passos `inspecionar`, `marcar` e `trilha`. Exemplo de leitura para uma faixa com o identificador da pessoa responsável no Auth em `ATOR`.

```sh
bun scripts/cursos/trilha-por-faixa.ts inspecionar --ambiente staging --ator "$ATOR" --trilha docs/aulas-interativas/construtor/digitacao/trilha.json
```

5. Confira as cinco etapas em **Faixas e trilhas** e publique em staging. O campo `challenge` fica falso nas cinco etapas, pois controla a oferta para a faixa anterior. Confira com um perfil da faixa o acesso pelo Aprender, o retorno à atividade e o progresso após recarregar.

## Edição de homologação de 29/12/2026

As sete trilhas foram publicadas em staging. O mapa de cada nível reconhece a combinação completa dos três títulos e conserva os identificadores das revisões. Ao renomear uma prática, confira também o catálogo de títulos do Kids e rode `bun test tests/bibliotecas/digitacao.test.ts` na pasta `packages/community-kids`.

Para o teste, as 63 aulas usam o mesmo [vídeo provisório de dois segundos](../recursos/video-provisorio/README.md), com uma única miniatura. Os roteiros e as capas individuais continuam disponíveis para a gravação definitiva. A primeira aula de cada faixa oferece o passo a passo em PDF no cartão **Consulte**, sem prévia de livro. Confira os [resultados e as ressalvas antes da promoção](../../qa/2026-12-29-aulas-e-mapas.md).
