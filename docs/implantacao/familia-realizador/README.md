# Família: redesenho pelo perfil Realizador (implantação, 12/12/2026)

## Contexto

A proposta aprovada está no canvas "Família: redesenho completo da área dos pais"
(https://claude.ai/artifact/RfdKyWP4FgBtAJ93eJFdVZ, versão 1797107188-50f5). Ela tem 69 pranchas,
e cada uma separa num post-it o que "Já existe" do que é "Novo no sistema".

**Regras de texto da dona:**
- "Pais" não aparece na tela.
- Com perfil de criança, as telas dizem "seu filho".
- Sem perfil de criança, o Família é todo da pessoa e não fala de filho.

Branch: `qa/familia-realizador-20261212`.

## O que foi feito

### Lote 1: visual e moldura

**Tema** (`ui/src/styles/system-familia.css` e `familia/src/app/globals.css`):
- os papéis `dark` apontam para o cartão, a linha e a tinta, então o menu e o `.sz-palco` ficam claros;
- `--cta` é a cor de ação da paleta, sem degrau;
- a página é branca;
- os títulos usam Nunito 800, com h1 de 30 px;
- os cartões têm borda de 1 px e raio de 12 px.

**Marcação da página:** `<html data-band="realizador">` vem do servidor (`familia/src/app/layout.tsx`).

**Menu:**
- Início, Minha família, Aprender, Criar e Comunidade; no pé, Recados (com os não lidos), Ajuda e Conta;
- o menu tem 240 px, em px de propósito;
- Recados saiu do menu do perfil;
- no celular, as abas são Início, Família, Aprender, Criar e Mais, e a página `/mais` é nova.

### Lote 2: duas experiências

**Saber se a pessoa tem criança:** `familyHasChildren` (`server/family-children.ts`) roda no layout
e lê o diretório uma vez por requisição (`cache`). Se a leitura falhar, a resposta é `true`.

**Sem perfil de criança:**
- Minha família sai do menu e das abas;
- o Início mostra o curso, os recados, o ritmo, "Por onde seguir" e os cursos;
- com vaga no plano, aparece o cartão "Seu plano tem vaga para crianças";
- a aba Bibliotecas some do Aprender.

**Boas-vindas:** a pergunta é "O que você quer fazer por aqui?", com marcação múltipla.
- O core ganhou `FAMILY_WELCOME_PURPOSES`, `welcomeAudienceForPurposes` e `purposesForWelcomeAudience`.
- A resposta gravada continua a de antes: com "acompanhar" vira `me_and_child_now`, sem ele vira
  `just_me`.

**Texto:** "Curso para você" e "Cursos para você" no lugar de "para pais". O teste
`sem-pais-na-tela.test.ts` vigia isso.

### Lote 3: Início com filhos

- **"Precisa de você":** os aparelhos que pedem decisão (lidos no servidor) e os pedidos do Mural de
  cada filho.
- **"Seus filhos esta semana":** em grade, com "Para conversar hoje" tirado da aula em destaque.
- **"Ouvir esta página":** prop `ouvir` do `PageBand`.

### Lote 4: aula e Aprender

**Tema adulto da aula:**
- regras no fim de `ui/src/styles/creator-theme.css`, com escopo `data-sz-system="familia"`;
- sem a figura do Zappy;
- botão "Texto maior".

**Próximo passo do adulto:**
- tabela `members.adult_course_next_steps` (migration 0331) e rotas
  `GET|PUT /members/courses/:slug/next-step`;
- entradas no gateway, no member-shell e no BFF;
- a remoção e a purga do adulto cobrem a tabela;
- "Parar e anotar onde parei" e "Leve uma ideia para casa" gravam a frase, que aparece no
  "Continue de onde parou".

**Aprender:**
- o título do Realizador vem do core;
- a trilha diz "sugerida, não obrigatória";
- os certificados têm "Copiar link de validação".

### Lote 5: Minha família

- Resumo e Crianças viraram uma tela só em `/minha-familia`.
- As abas são Crianças, Responsáveis, Recados das crianças, Oficinas e Duplas.
- Na página do filho, Autorizações virou aba própria (`?aba=autorizacoes`).
- Limites ganhou a frase "Tudo aqui volta atrás com um toque".
- A faixa aparece assim que a data de nascimento é digitada.

### Lotes 6 e 7: Comunidade, Criar e Conta

- **Comunidade:** as abas Conversas, Mural, Tema do mês e Ranking; o Tema do mês diz que participar
  não é obrigatório.
- **Ranking:** o adulto pode sair do ranking e da liga. A escolha fica em `leagueSelfOnly` da conta,
  e o members lê também as contas adultas.
- **Sala ao vivo:** a pergunta só para quem conduz.
- **Seu ritmo:** "Estudar 2 dias por semana já conta".
- **"Como prefiro usar", em Conta:** campos `largeText`, `captions` e `voiceInput` nas preferências
  de plataforma; a letra maior e o menos movimento são aplicados no `<html>`.
- "Embaixador" virou "Indicações".

### Lote 8: entrada e celular

- **Entrada:** o formulário à esquerda e a coluna clara à direita.
- **Celular:** a barra de cima da aula fica clara.

## O que ficou de fora

**Precisa de backend que ainda não existe:**
- O aviso de "autorização com versão nova" no "Precisa de você" e o "O que mudou nesta versão".
  A conferência de consentimento não distingue "versão nova" de "nunca decidiu".
- O aviso de "quem aceitou acompanhar". O `guardian-management` não devolve `acceptedAt`.
- F11: mudar as permissões de quem acompanha sem encerrar o vínculo.

**Rearranjo grande de tela:**
- K8: Recados com a lista e a conversa lado a lado.
- A7: a ficha ao lado da lista nas bibliotecas.
- F12: o filtro por filho.
- K9: a busca pelo que a pessoa quer fazer.
- E3: o código em caixas.
- M2: as abas do filho com rolagem lateral.

**Detalhes pequenos:**
- A8: o aviso fixo.
- F5: o prazo em botões e o código grande.
- K3: os três números da assinatura.
- K7: a criança de outra faixa desligada.
- G2: os estados e avisos.
- R1: a tabela das ferramentas.

**Limpeza:** `parents-client.tsx` (o antigo Resumo) não é mais usado pelas páginas. Só os testes
`guarded-parent-area`, `parent-courses` e `guarded-parent-browser` ainda o usam.

## Conferência

**Prova de navegador:** `node packages/familia/tests/realizador-moldura-browser.mjs`. Usa o CSS e as
fontes reais e confere:
- o menu branco de 240 px;
- o botão principal sem o amarelo;
- o Início com e sem criança, no computador e no celular.

As fotos ficam em `.cache/fase1-familias/realizador-moldura`.

**Ainda falta:** a conferência logada na staging, com uma conta com filho e outra sem, e a medida de
desempenho do Início, de Minha família, da aula e do Aprender.
