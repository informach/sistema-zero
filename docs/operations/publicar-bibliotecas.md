# Publicar bibliotecas no Admin da staging

As bibliotecas (Matemática, Educação financeira, Computação e os simulados) moram no banco. O deploy
leva só as telas: **texto e questão novos aparecem depois de importar e publicar no Admin**.

## Antes

1. Os textos estão prontos. O `contentVersion` não precisa subir: a importação compara o conteúdo de
   verdade com o que está no banco e com a última importação (`activity-manifests.repository.ts`). Só
   vira conflito quando o arquivo traz uma versão **menor** que a última importada, ou quando alguém
   editou a atividade no Admin. Subir o número serve para marcar uma edição nova do acervo.
2. O deploy terminou, nesta ordem: Members, depois Kids, Família e Admin. Um app antigo recusa o
   simulado novo.
3. O Admin da staging está aberto e logado no Chrome com a extensão do Claude. A senha é digitada pela
   pessoa, nunca pelo agente.

## O nome da biblioteca

São dois, e cada um tem o seu lugar (decisão de 27/12/2026):

- **Título interno** (`library.title`, só a equipe lê): `Matéria · Faixa · Nível`, sempre com o ponto do
  meio. O nível é Básico, Intermediário, Avançado, Desafio final (Faísca) ou Simulado final. Exemplo:
  "Computação · Explorador · Básico". As provas reservadas seguem com "Avaliação reservada · …".
- **Nome que a criança lê** (`library.learner`): o próprio, como "O Dia da Feira", em
  `packages/core/src/activity-library/learner-names.ts`.

## Como publicar muitas de uma vez

São milhares de atividades, e o gateway aceita 20 publicações por minuto: conte umas 3 horas e meia para
4 mil. O roteiro já segura o ritmo (`comRitmo`). Numa aba em segundo plano o Chrome atrasa os relógios:
deixe a aba à vista ou, melhor, use `publicar-bibliotecas.mjs`, na mesma pasta: ele roda no Node, abre uma
aba só dele no Chrome já logado (com porta de depuração) e pode parar e recomeçar. Se o Chrome
descartar essa aba por falta de memória, ele abre outra e repete o mesmo pedido.

No fim, rode `node docs/aulas-interativas-tecnico/qa/recibo-das-bibliotecas.mjs lista.json`: ele só lê o
Admin, confere se cada atividade dos arquivos está publicada com o título certo e se nenhuma que saiu
continua no ar, e grava os recibos (`qa/bibliotecas-na-staging.json` e os `cadastro-staging.json` da
Matemática). Guarde os recibos num commit.

O roteiro `docs/aulas-interativas-tecnico/qa/publicar-bibliotecas-no-admin.js`
roda dentro da página do Admin, com a sessão de quem está logado, e usa as mesmas rotas dos botões:

1. importa todas as partes de uma biblioteca (a prévia vence quando a biblioteca muda) e segue para a
   próxima enquanto publica;
2. para cada atividade, faz a prévia, registra a revisão e publica.

Passos do agente:

1. Abrir `/admin/bibliotecas` da staging e criar na página um `<input type="file" multiple>`.
2. Colocar nele os arquivos que `python docs/aulas-interativas-tecnico/qa/arquivos-para-publicar.py
   <sha já publicado>` listar, uma faixa por vez. **Não** pegar a pasta `importacao/` inteira: ela guarda
   também as versões antigas (`-parte-01`, `canguru-b.json`, `.v2.json`…), e importar a antiga devolve o
   texto velho. O script escolhe só a versão mais nova de cada atividade.
3. Injetar o roteiro e chamar
   `publicarTudo({ manifestos, resumo: { geral, criterio }, conta: window.conta = {} })`.
4. Acompanhar `window.conta`: `fase`, `partes`, `itens`, `publicada`, `igual` e `falhas`.
5. Resolver as falhas e chamar de novo. O que já está publicado com o mesmo conteúdo é pulado.

Se a atividade mudar enquanto aguarda na fila, o roteiro registra a falha em `conta.falhas` e
continua as demais. Compare a edição do Admin com o arquivo antes de repetir a importação.
A conferência usa a versão do rascunho prevista na importação. Também vale quando o arquivo não
mudou desde a última importação.

O `resumo` diz a verdade sobre a conferência: quem revisou, quando, e que não houve teste com
crianças. Conflito não se resolve no escuro: alguém editou a atividade no Admin, e é preciso olhar.

Começar sempre por **uma** biblioteca pequena, abrir no Kids da staging e jogar antes de mandar o resto.

## Depois

- Abrir no Kids da staging uma atividade de cada faixa e matéria.
- Conferir um simulado: responder errado de propósito, ver a explicação e tocar em "Treinar".
- Produção tem outro banco. Só publicar lá com pedido explícito.
