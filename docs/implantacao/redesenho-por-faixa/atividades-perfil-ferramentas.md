# Atividades, perfil, apoios e ferramentas nas 7 faixas (proposta de 11/12/2026)

## Por que esta proposta existe

Ela pediu este redesenho em 11/12/2026. Ainda havia partes iguais a antes em todas as faixas:

- **Atividades:** "Minhas bibliotecas" e "Para fazer e continuar".
- **Perfil:** os controles de "Do seu jeito", "Proteja sua sequência" e as cores.
- **Apoios de uso:** o menu e a função das opções.
- **Ferramentas:** as galerias e o interior das quatro.

## Decisões dela

1. **Atividades só dentro das trilhas.** "Minhas bibliotecas" sai do Aprender.
   - A trilha aceita uma **biblioteca inteira** como etapa, além de atividade solta.
   - A atividade que não está em nenhuma trilha não aparece para a criança. O Admin mostra quais são, para a equipe encaixar.
2. **"Para fazer" em casa traz todas as atividades da escola**, com o prazo e o nome da professora.
   - A que só pode ser feita em sala aparece com "Fazer na escola" e não abre.
   - Também entram as sugestões da família e o que a criança começou ("Continuar").
3. **As sete faixas entram.** Visionário e Realizador ganham visual próprio, tirado do Guia de Perfis.
4. **Proposta no canvas antes**, implementação depois.

Este documento guarda a especificação, para a proposta e para a implementação.

## Regras comuns

### Escala de toque

A escala vale como um token por faixa (`--fx-toque`, `--fx-toque-g`). Botão, link com cara de botão, ladrilho e controle das ferramentas usam a mesma escala.

| Faixa | Botão | Botão grande | Ladrilho do menu | Raio da carta | Relevo |
|---|---|---|---|---|---|
| Faísca 5–6 | 68 | 84 | blocos de cor (88) | 22 | degrau de 5 px |
| Explorador 7–8 | 58 | 70 | 44 | 18 | degrau de 5 px |
| Construtor 9–10 | 52 | 62 | 38 | 16 | degrau de 4 px |
| Inventor 11–12 | 50 | 58 | 36 | 15 | degrau de 4 px |
| Arquiteto 13–14 | 44 | 52 | 32 | 14 | contorno de 1,5 px + degrau de 4 px |
| Visionário 15–17 | 44 | 48 | ícone de traço com marcador de cor (28) | 12 | contorno de 1 px + degrau de 2 px |
| Realizador 18+ | 40 | 44 | ícone de traço (24) | 10 | contorno de 1 px + sombra suave, sem degrau |

**Onde vai o relevo:** em toda a plataforma e nas galerias das ferramentas. Dentro dos editores, os painéis ficam planos e só a ação principal (Rodar, Salvar, Exportar) tem relevo. As galerias e os editores passam a usar o mesmo token de raio e de relevo da faixa.

### Visionário (15–17)

O Guia pede projetos com propósito, escopo viável e escolhas justificadas, comunicação para um público, linguagem juvenil sem infantilizar e o computador na autoria.

- **Superfície:** neutra azulada (`#F4F6FB`), cartões brancos, tinta `#141B2D`.
- **Cor:** a cor de ação vem da paleta escolhida pelo jovem.
- **Menu:** escuro, de 232 px, com ícones de traço e um pequeno marcador da cor de cada área. Sem ladrilho cheio.
- **Títulos:** Baloo 2 com peso 800 e tamanho contido (h1 de 34 px). O texto é Nunito de 16 px.
- **Zappy:** sai do centro e vira assistente no canto e nos painéis de ajuda.
- **Ouvir:** fica em ícone pequeno.
- **Linguagem do produto:** portfólio. Os cartões de projeto mostram miniatura grande, versão, data e estado (rascunho, publicado). As listas aparecem em tabela quando há muitos itens.

### Realizador (18+)

Produto adulto: parte do propósito da pessoa, com privacidade e acessibilidade à frente.

- **Superfície:** branca, com bordas de 1 px `#E3E7EF`, tinta `#111827` e cor de ação da paleta.
- **Menu:** claro, de 240 px, com ícones de traço e o item ativo com fundo suave.
- **Títulos:** Nunito com peso 800 (h1 de 30 px). O texto é Nunito de 16 px.
- **Mascote:** nenhum nas páginas. O Zappy é o assistente no painel de ajuda e no Pensa.
- **Ouvir:** opcional, nos apoios.
- **Densidade:** de produto. Há tabelas, filtros em linha e ações secundárias em menu.

### Interruptor e escolha da faixa (componentes únicos)

- **`Interruptor`** (substitui a caixa de marcar):
  - Faísca: linha grande com ícone colorido e trilho de 96×56.
  - Explorador: 80×46.
  - Construtor e Inventor: 64×36.
  - Arquiteto: 52×30.
  - Visionário: 44×26.
  - Realizador: 40×24.
  - Ligado = cor de ação, com o texto "Ligado"/"Desligado" lido pelo Ouvir nas faixas pequenas.
- **`Escolha`** (substitui a lista de escolha e o rádio):
  - Até 4 opções, em botões lado a lado com o estado marcado em relevo.
  - Na Faísca e no Explorador, em cartões com ícone.
  - Mais de 4 opções vira uma lista que abre por baixo, com o mesmo desenho.
- **`Dias`** (substitui a data nativa em "Proteja sua sequência"): a fila dos próximos 14 dias em pastilhas, para tocar no começo e no fim.

## Apoios de uso (um menu só)

O mesmo menu "Apoios" aparece em todas as páginas e dentro das ferramentas, no canto de cima. Ele vale para a plataforma e para as quatro ferramentas, guardado uma vez no perfil. A mudança vale **na hora**: não existe mais "Guardar apoios".

| Opção | O que muda de verdade |
|---|---|
| **Botões maiores** | Sobe um degrau na escala de toque (botão, link com cara de botão, ladrilho, controle das ferramentas e zoom dos blocos) e aumenta a letra em 2 px. Nunca diminui o que já é grande. |
| **Menos movimento** | Para as transições, as animações das cenas, o mascote animado, o confete e o vídeo que toca sozinho. A cena fica parada no último quadro e os efeitos aparecem sem animação. |
| **Palavras junto aos ícones** | Mostra o nome embaixo de cada ícone do menu, das barras das ferramentas e das ações dos cartões. |
| **Botão para ouvir** | Mostra o Ouvir com a voz do Zappy em títulos, orientações e cartões. Já vem ligado na Faísca e no Explorador. |

Cada opção tem o desenho da faixa (o `Interruptor`) e uma frase curta do que faz.

## Atividades

- **Aprender:**
  - No topo, o destaque "Para fazer", que só aparece quando há alguma coisa. Até 3 cartões, com "Ver tudo".
  - Depois vêm as trilhas da faixa, como hoje.
  - "Minhas bibliotecas" sai do Aprender.
- **Página "Para fazer"** (a `/atividades` de hoje) tem três partes:
  - **Da escola:** a atividade com o nome da turma, a professora e o prazo ("até terça, 16 de março"). Quando é só de sala, mostra "Fazer na escola". Mensagens da professora não lidas aparecem como um ponto.
  - **Da família:** "Sugestão da família", com o andamento (Ainda não começou, Em construção, Você já fez).
  - **Continuar:** o que a criança começou e não terminou.
  - Sem nada, o estado vazio leva às trilhas.
- **Trilha:** uma etapa pode ser **uma biblioteca inteira**. Ela aparece como uma etapa maior com o número de atividades ("12 atividades · 3 feitas"). Ao abrir, mostra as atividades dela em ordem, cada uma com o estado. A volta é para a trilha.
- **Ficha da atividade e tentativa:** com o visual da faixa.
- **Admin:**
  - No editor da trilha, "Adicionar etapa" passa a ter Curso, Atividade e **Biblioteca inteira**.
  - Nova lista "Atividades fora de trilha", com "Pôr numa trilha".

## Aprender e missões do dia (decisões de 12/12/2026)

- **O Aprender mostra a lista das trilhas da faixa**, sem mapa aberto e sem o seletor "Ver como caminho / Lista". O mapa e esse seletor ficam só na página da trilha.
- **O desafio é a última trilha da lista**, com o selo "Desafio · faixa seguinte" e "XP em dobro". O Realizador não tem desafio.
- **O Aprender tem uma coluna só, em todas as faixas, nesta ordem:**
  1. o título e, nas faixas que têm, "Como aprender" como uma faixa curta que pode ser recolhida;
  2. "Para fazer";
  3. as trilhas da faixa, com a em andamento primeiro e o desafio por último;
  4. "Para relembrar" no fim, só quando houver: as trilhas das faixas anteriores em linhas compactas, clicáveis, com o andamento.
- **A liga vai para o Início**, junto com as missões e a sequência de dias.
- **O recado "Para o adulto"** (a ordem é uma sugestão) fica só na página da trilha.
- **Missões do dia só no Início, nunca no Aprender.**
  - **Têm no Início:** Explorador, Construtor, Inventor e Arquiteto. O Arquiteto passa a ter, num cartão compacto.
  - **Não têm:** Faísca, porque o Início já é uma sequência guiada com o adulto. Visionário e Realizador também não, porque o Guia pede autonomia e objetivos próprios; o Início deles mostra o projeto em andamento e o próximo passo.
  - **O servidor não muda:** as missões continuam pagando XP.
- **O Guia de Perfis não trata de missões, XP nem liga.** A regra acima é da gamificação da plataforma, alinhada ao tom de cada faixa.

## Perfil (Meu espaço)

- **"Do seu jeito":** usa o `Interruptor` para "Botões maiores" e "Menos movimento" (as mesmas opções dos Apoios) e a `Escolha` para "Ao abrir o Início".
- **"Proteja sua sequência":** usa a fila de `Dias`, com o cartão e as pastilhas da faixa.
- **"As cores da plataforma":** amostras grandes, em cartões com o nome da paleta, no tamanho da faixa.
- **Os outros cartões:** a mesma família de carta, título e botão da faixa.

## Ferramentas

- **Galerias:**
  - Uma casca só para as quatro ferramentas (o Pensa passa a usar `sz-tool-bands`).
  - Um botão de começar por galeria.
  - Cartões com o relevo da faixa.
  - Estado vazio com o Zappy até o Inventor e só texto a partir do Arquiteto.
  - **Visionário:** portfólio com versão e estado.
  - **Realizador:** tabela com filtros.
- **Dentro das ferramentas:**
  - Barras e botões no token de toque da faixa.
  - Painéis planos.
  - A ação principal com relevo.
  - O mesmo menu Apoios.
- **Cena Viva:**
  - O palco não mostra mais "Cena Viva · palco 2D/3D".
  - A barra do palco tem só Rodar, Parar, Começo (no Explorador) e as estrelas.
  - O cabeçalho do editor continua "Jogo".

## Unidades na trilha (decisão de 12/12/2026)

- **Unidades:** a trilha é dividida em unidades, como os módulos do curso. Cada unidade tem título, ordem e itens em ordem: cursos, bibliotecas inteiras e atividades.
- **Baú:** fica sempre no fim de cada unidade.
  - Paga a soma dos baús dos módulos dos cursos que estão nela.
  - Sem curso na unidade, paga o padrão da faixa.
  - O Admin pode trocar o prêmio de cada unidade.
  - O baú da última unidade é o baú grande da trilha.
- **Admin:** a equipe cria as unidades e escolhe os itens de cada uma.
- **Trilhas que já existem:** continuam funcionando como uma "Unidade 1".
- **Atividade fora de trilha:** não aparece para a criança. A exceção é o "Para fazer", quando a escola passa a atividade ou a família sugere.
