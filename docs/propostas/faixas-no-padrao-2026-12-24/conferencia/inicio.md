# Início, menu e a página do padrão: conferência

Foram olhadas 54 telas: Início, 4 da Faísca e 37 das outras seis; padrão, 1 da Faísca e 12 das outras.

Nas linhas do app, K é `community-kids/src/components/kids`, A é `community-kids/src/app/(app)` e CORE é `core/src`. Tudo dentro de `packages`.

## 1. O que cada faixa permite nesta área

| Função | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador | Onde está no app |
|---|---|---|---|---|---|---|---|---|
| Menu: Início, Aprender, Criar e Meu espaço | sim | sim | sim | sim | sim | sim | sim | K/nav.ts:62-122 e 344 |
| Menu: Mural direto | só na proposta (decisão da Helena) | sim | não | não | não | não | não | K/nav.ts:358, CORE/kids-platform/index.ts:83-84 |
| Menu: Comunidade, com Nossa turma, Mural e Clube | não | não | sim | sim | sim | sim | sim | K/nav.ts:97-102, CORE/kids-platform/index.ts:83 |
| Menu: Oficinas | não | não | não | sim | sim | sim | sim | K/nav.ts:70-73 e 350, CORE/kids-platform/index.ts:85 |
| Menu: ferramentas dentro de Criar | não | não | sim | sim | sim | sim | sim | K/nav.ts:84-91, CORE/kids-platform/index.ts:82 |
| Menu: perfil, personagem e quarto dentro de Meu espaço | não | não | sim | sim | sim | sim | sim | K/nav.ts:114-119 |
| Nome da ajuda | Me ajuda | Me ajuda | Como fazer | Como fazer | Como fazer | Como fazer | Como fazer | CORE/kids-platform/index.ts:86 |
| Dias, moedas e XP à vista | no pé do menu | no pé do menu | no pé do menu | no pé do menu | no pé do menu | no pé do menu | no pé do menu | K/app-sidebar.tsx:480-483, K/arquiteto/arquiteto-parts.tsx:50 |
| Destaque para continuar | sim | sim | sim | sim | sim | sim | sim | K/home/faisca-home.tsx:100, K/explorador/explorador-inicio.tsx:138, K/explorador/explorador-home.tsx:150, K/arquiteto/arquiteto-home.tsx:174 |
| Seu dia: dias, meta, missões e liga | não | sim, em cartões | sim | sim | sim | não | não | K/explorador/explorador-inicio.tsx:141 e 379, K/explorador/explorador-home.tsx:163, K/arquiteto/arquiteto-home.tsx:149, K/home/seu-dia.tsx:175 e 343 |
| Minhas criações | sim | sim | sim | sim | sim | só na proposta | só na proposta | K/home/faisca-home.tsx:373, K/explorador/explorador-inicio.tsx:597, K/explorador/explorador-home.tsx:435, K/arquiteto/arquiteto-home.tsx:425 |
| Novidade, um curso só | sim | sim | não | não | não | não | não | K/home/faisca-home.tsx:436, K/explorador/explorador-inicio.tsx:635 |
| Últimos lançamentos | não | não | sim | sim | sim | sim | sim | A/page.tsx:311 |
| Tema do mês | não | não | sim | sim | sim | sim | sim | A/page.tsx:327, K/challenge-card.tsx:19-56 |
| "Sua trilha agora" | não | não | não | não | sim | sim | sim | K/arquiteto/arquiteto-home.tsx:333, A/page.tsx:316, K/home/track-home-cards.tsx:98-121 |
| Para retomar | não | não | não | não | sim | só na proposta | só na proposta | K/arquiteto/arquiteto-home.tsx:261-293 |
| "Quer ir além?" | não | não | não | não | sim | sim | não | K/arquiteto/arquiteto-home.tsx:479, A/page.tsx:317, K/home/track-home-cards.tsx:151 |
| Aviso da família | sim | sim | sim | sim | sim | sim | não | A/page.tsx:207 e 340-344, K/family-watch-notice.tsx:18-76 |
| Convite "Tudo feito" | não | sim | não | não | não | não | não | K/explorador/explorador-inicio.tsx:353 |

"Só na proposta" quer dizer que o app não mostra hoje. O motivo está em `mudancas/t1-inicio.md`. O modo Ponte chega no Inventor e o Pro no Arquiteto (CORE/age-bands/index.ts:135-147); nenhuma tela do Início oferece isso antes.

## 2. Corrigido

- Inicio, InicioT, InicioC (seis): a saudação é a do app, "Oi" até o Explorador e "Olá" do Construtor em diante. As capas não cortam mais o desenho.
- Inicio e as versões de tablet e celular (Explorador): as partes da aula têm número e nome, e "Curso · aula X de Y".
- Inicio (Arquiteto): nome do curso, "Aula 3 de 15", nome da aula e o aviso do computador no tablet e no celular.
- Inicio (Explorador ao Arquiteto): as missões são as que existem ("Acerte 1 quiz", "Conclua 1 aula", "Envie um projeto"). Havia missões inventadas.
- Inicio (Construtor em diante): os textos do Tema do mês, da Novidade e de "Quer ir além?" voltaram a ser os do app.
- InicioPrimeira (seis): os números começam em zero, e entram os lançamentos e o Tema do mês onde o app mostra.
- InicioPronto (Explorador): as missões aparecem feitas, como pede o convite "Tudo feito".
- InicioAoVivo (seis): o texto do encontro é o de cada faixa.
- Inicio e InicioPrimeira (Faísca): entram o aviso da família com Ouvir, as estrelas que faltam e o nome do curso "Oi, Gato!".
- InicioT e InicioC (Faísca): entram as três portas (Aprender, Criar, Meu espaço), a Novidade, "Ver todas" e o aviso da família, que faltavam.
- PadraoMenu (Construtor ao Realizador): a página mostrava só os itens fechados. Agora mostra o que abre dentro de Criar, Comunidade e Meu espaço, e diz que no celular Oficinas fica em Comunidade.
- Main do padrão (Explorador e Construtor): "A cor de cada lugar" citava Oficinas e Comunidade em faixas que não têm. Agora só aparece o que a faixa tem.

- Início e Aprender contam a mesma história nas sete faixas: o curso do Início é a etapa de agora da trilha.

| | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
|---|---|---|---|---|---|---|---|
| Curso de agora | O caminho da estrela | Guarda-estrelas | Patrulha Espacial | Missão Aurora | Estação Aberta | Pulso Verde | Oficina do Bairro |
| Etapas feitas | 2 de 7 | 3 de 8 | 1 de 5 | 0 de 4 | 0 de 4 | 0 de 4 | 0 de 4 |
| Aula de agora | não aparece | 1 de 2 | 3 de 5 | 2 de 15 | 4 de 15 | 1 de 15 | 3 de 15 |

- Para isso mudaram também os números de `t3-aprender.mjs` e `t3b-cursos.mjs` (feitas, curso e aula de agora). Do Inventor em diante a trilha tem um curso só, por isso nada feito ainda. O selo de feito aparece em TrilhaBib, TrilhaFim e EtapaFeita.
- Inicio (Explorador): eram 4 partes, uma delas da aula 2. Agora são as 3 da aula 1, como na página do Curso.
- Inicio (seis): "Últimos lançamentos" com os cursos e os números de aulas reais.
- TrilhaBib (Inventor ao Realizador): faltava o Simulado final. Aprender dizia 5 etapas e a trilha, 4. Agora são 5 nas duas.

## 3. Ficou, com motivo

- "O seu curso não veio agora": o PADRAO pede o nome do que não abriu. O app diz só que não abriu.
- "Minhas criações" e "Ver todas" no lugar de "Meu acervo": é o nome do menu.
- "Meu personagem" no lugar de "Meu avatar": já decidido no padrão.
- As portas da Faísca mantêm a mãozinha. O app a tirou no Início, mas ela está na peça do padrão e nas portas do Explorador.
- O segundo "Continuar" do Construtor em diante é branco e sem ícone, porque o amarelo é um só.
- Os números ficam no alto da página do Explorador ao Inventor, no pé do menu do Arquiteto em diante, e não aparecem na Faísca: é a regra do padrão (PADRAO.md:171, 194 e 416). No app de hoje eles ficam no pé do menu.
- No celular a barra tem cinco itens, e Oficinas fica dentro de Comunidade (PADRAO.md:2212). O app de hoje mostra todos.

- O menu do Construtor abre só o grupo da página, e o app abre todos: a dona pediu o mesmo menu nas sete faixas.

## 4. Peça comum e dúvida

De outras áreas:

- `t7-aula-dados.mjs:42`: a aula do Guarda-estrelas tem 4 partes. No curso real são 3: "O número que sobe e desce", "Mais uma estrela" e "O pássaro pega uma".
- `t7-aula-dados.mjs`: as telas da Aula seguem em Nave Contra Asteroides no Construtor e em Corre, Dino! no Inventor. O curso de agora é Patrulha Espacial e Missão Aurora.
- `t4-espaco.mjs:171`: do Inventor em diante, os certificados mostram como terminado o curso que ainda está em andamento.
- CursoMat, e CursoComp no Explorador e no Construtor, mostram o meio de um curso que Aprender já dá como feito. São exemplos do estado, por isso ficaram.
- O texto do modelo Início mudou: o PADRAO.md e o canvas do design system precisam ser gerados de novo.
