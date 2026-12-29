# Entrada: conferência

São 17 telas, as mesmas nas sete faixas (119 no total). Em cinco delas (Entrar, EntrarC, Pin, Entrando e EntrarPrazo) o rosto cresce com a faixa, e olhei as cinco nas sete faixas. As outras 12 são idênticas do Explorador ao Realizador, e olhei uma vez cada, na Faísca e no Construtor.

K é `packages/community-kids/src/components/kids` e APP é `packages/community-kids/src/app`.

## 1. O que cada faixa permite nesta área

A porta é a mesma nas sete faixas: antes de entrar, o app ainda não sabe a faixa.

| Função | As sete faixas | Onde está no app |
|---|---|---|
| "Quem vai entrar?": criança ou responsável, e a ajuda | sim | APP/(auth)/login/page.tsx:31 |
| O responsável vai para o Sistema Zero Família | sim | APP/(auth)/login/responsavel/page.tsx, K/familia-handoff.tsx |
| Escolher quem vai criar, com "Entrou por último" | sim | K/student-entry.tsx:430-545 (a frase em 529) |
| Tenho um código | sim | K/student-entry.tsx:559 |
| Número secreto, com teclado, Entrar e chamar um adulto | sim | K/student-entry.tsx:205-310, K/entrada/casas.tsx:90-145 |
| "Não foi esse número." | sim | K/student-entry.tsx:234-243 |
| Código da família e "Voltar aos perfis" | sim | K/student-entry.tsx:335-467 |
| "Esse código não abriu." | sim | K/student-entry.tsx:379-382 |
| Esperas e avisos: "Entrando…", prazo do acesso, "Pedir código", perfis que não vieram, muitas tentativas | sim | K/student-entry.tsx |
| Voltar e Preciso de ajuda, embaixo | sim | K/entrada/porta.tsx:120 |
| Ajuda para entrar, com a parte do adulto | sim | K/entrada/ajuda.tsx |
| Jogo aberto pelo link que não abriu | sim | APP/jogar/[id]/error.tsx:35 |

## 2. Corrigido

- Todas (Explorador ao Realizador): as telas estavam sem cor. Sumiam os cartões azul e verde, os contornos do código e do número secreto, o botão "Tentar de novo" e o título "O jogo não abriu".
- Pin (sete): entra o botão Entrar.
- Entrar (sete): entra "Entrou por último", e os cartões ficam da mesma altura.
- Codigo (sete): entra "Voltar aos perfis".
- Entrar, Pin, PinNao, Codigo e CodigoNao (sete): entram "Voltar" e "Preciso de ajuda", embaixo.
- AjudaEntrar (sete): entram as sete perguntas "Para o adulto".
- QuemEntra, QuemEntraT, QuemEntraC e QuemEntraFamilia (sete, novas): a página "Quem vai entrar?" no computador, no tablet e no celular, e o aviso do responsável. Os textos são os do app. Ela não tem erro nem espera próprios: se a sessão falha, as escolhas aparecem.
- Entrando, EntrarPrazo, PinEspera e PerfisNao (sete, novas): os quatro estados do app que não tinham tela.
- EntrarC e JogarNaoC: agora também na Faísca.
- `entrada()` de `comum.mjs` faz as 17 telas. `entrada-pe.mjs` saiu. As telas que já existiam ficaram iguais, byte a byte.
- JogarNao e JogarNaoC (sete): "Tentar de novo" tem o ícone de sempre, e no celular os botões têm a mesma largura.

## 3. Ficou, com motivo

- "Chamar um adulto" é branco aqui e azul-noite nas outras páginas: o fundo da entrada já é azul-noite.
- A conferência acusa o canto de 22 px nos botões das seis faixas: a porta usa o tamanho da Faísca nas sete, porque o app ainda não sabe a faixa.
- "O jogo não abriu" no lugar de "Ops! O jogo não quis abrir": é o padrão de aviso, que diz o que não abriu.
- Em "Eu sou responsável" o ícone é o de adulto do padrão. O escudo que o app usa não está em `icones.json`.

## 4. Peça comum e dúvida

Nada em aberto nesta área. O texto do modelo Entrada mudou: o PADRAO.md e o canvas do design system precisam ser gerados de novo.
