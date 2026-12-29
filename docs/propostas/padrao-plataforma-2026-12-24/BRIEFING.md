# Padronização da plataforma Kids: instruções do levantamento

Data: 24/12/2026. A plataforma tem sete faixas: Faísca, Explorador, Construtor, Inventor, Arquiteto,
Visionário e Realizador. Cada uma foi desenhada em um momento diferente, e hoje a mesma função aparece de
vários jeitos. Vamos definir tudo no Canvas antes de mexer no app. Esta etapa só levanta o que existe.

## O que a Helena pediu
- Partir sempre do que existe hoje no app. Não inventar tela.
- Um padrão comum de toda a plataforma (voltar, menu, entrada, aula, festas, esperas, janelas, botões)
  e, por cima dele, o padrão de cada faixa.
- Escadinha: cada faixa é a anterior com alguns detalhes a mais, sem baque de uma para a outra.
- Bibliotecas iguais entre si (mapa, abertura, jogo, fim). Cursos iguais entre si.
- Um botão por função. Exemplo dela: o voltar da trilha é diferente do voltar do mapa da biblioteca.
- O caminho da trilha e o ambiente de dentro da aula já são iguais em todas as faixas e ficam como estão.
- O menu lateral da esquerda continua visível também nos jogos e atividades das bibliotecas.
- Cobrir cada cantinho: janelas, estados vazios, erros, esperas, bloqueios, celular e tablet.
- Zappy animado e família em flat 2D. No Kids aparecem Helena, Júlio, Dedé, Debinha e Zappy (nunca a Vivi).

## Onde ler
- Código (só leitura, igual à origin/staging): `C:/Users/tocha/projects/sistema-zero-explorador`
  - `packages/community-kids/src/app/(app)`: páginas. `src/app/*.css`: estilos por faixa.
  - `packages/community-kids/src/components/kids`: peças comuns; subpastas por faixa (`faisca`, `explorador`,
    `construtor`, `inventor`, `arquiteto`, `visionario`, `realizador`), `faixa` e `entrada`.
  - `packages/member-shell`: aula. `packages/studio`, `pinta`, `molda`, `pensa`: ferramentas.
- Levantamento já feito da Faísca (confira, não refaça):
  `C:/Users/tocha/projects/sistema-zero/docs/propostas/faisca-uniformizacao-2026-12-24/inventario-*.md`
- Leia o trecho pertinente do `CLAUDE.md` do pacote.

## Regras de trabalho
- Só leitura. O único arquivo que você escreve é o seu relatório, no caminho dado na sua tarefa.
  Não faça commit, não troque de branch, não edite código nem arquivos de outros.
- O computador é usado por outras pessoas ao mesmo tempo: não suba o app, não rode suítes, typecheck nem
  instalação. Busque com a ferramenta Grep em pastas específicas do `src`, nunca no repositório inteiro.
- Não abra `.env` nem arquivos de senha. Não acesse staging nem produção.
- Não crie outros agentes.
- Só afirme o que leu no código, com `arquivo:linha`. O que não deu para confirmar, escreva "não confirmado".

## Formato do relatório (português, direto, sem travessão)
1. **Telas e estados**: tabela com linha = tela, janela ou estado, e colunas = as sete faixas. Em cada célula,
   qual componente desenha e se é próprio da faixa, herdado de outra ou o comum. Marque o que uma faixa não tem.
2. **O que está diferente sem motivo**: por função (voltar, fechar, ação principal, secundária, ouvir, abas,
   cabeçalho, cartão, vazio, erro, espera...), quantos desenhos existem, onde, com medidas e cores.
3. **O que muda de propósito por faixa** e em que ponto a escadinha quebra (baque entre faixas vizinhas).
4. **Padrão sugerido**: para cada função, qual desenho EXISTENTE deve valer em todas e o que varia por faixa.
5. **Lista de pranchas** que o Canvas precisa ter nesta área: comuns a todas (uma vez só) e por faixa.
6. **Para o design system**: ficha de cada componente compartilhado da área, com nome, função, quando usar e
   quando não usar, partes, tamanhos, estados (normal, foco, apertado, desligado, carregando), texto padrão,
   acessibilidade, arquivo que já existe e serve de base, arquivos que ele substituiria e uma linha por faixa
   dizendo o que muda (ou "igual").

O resultado final desta frente é um design system da plataforma: componentes compartilhados, regras de uso e o
que muda em cada faixa, documentado no repositório e mostrado no Canvas. Escreva pensando em quem vai montar isso.

Na resposta final, devolva só um resumo de até 25 linhas: as maiores diferenças sem motivo, os padrões
sugeridos e as dúvidas reais. O detalhe fica no arquivo.

## Defeitos de acabamento que a Helena já apontou (cace os iguais na sua área)
1. **Ícone de traço com preenchimento**: no botão Conferir dos jogos de Computação da Faísca, o "check" aparece
   preenchido, como uma mancha. Ícone de traço nunca recebe preenchimento.
2. **Zappy 3D**: as falas dos jogos usam o Zappy no desenho 3D antigo. Deve ser o flat 2D (animado quando couber).
3. **Bico do balão solto**: a ponta do balão de fala fica separada, sem a borda. Ela deve ser continuação do balão,
   com a mesma borda e a mesma sombra.
4. **Voz antiga**: no jogo "Onde guardar?" (Computação, Básico), a partir de "Agora separe o que é de brincar e o
   que vai à mesa", a fala usa a voz antiga do Zappy.
5. **Criança genérica**: na "A campainha" aparece a Bia, em outro desenho. Nas cenas entram Dedé e Debinha em flat 2D.

Acrescente ao relatório a seção **7. Defeitos de acabamento**: cada ocorrência desses cinco tipos e qualquer outro
problema de layout que o código deixe ver (texto cortado, espaço vazio demais, desalinhamento, sobreposição,
alvo pequeno, contraste), com arquivo:linha, faixa e correção sugerida.
