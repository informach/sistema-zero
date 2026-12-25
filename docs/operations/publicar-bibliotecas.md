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

## Como publicar muitas de uma vez

São milhares de atividades. O roteiro `docs/aulas-interativas-tecnico/qa/publicar-bibliotecas-no-admin.js`
roda dentro da página do Admin, com a sessão de quem está logado, e usa as mesmas rotas dos botões:

1. importa todas as partes de todas as bibliotecas (a prévia vence quando a biblioteca muda);
2. para cada atividade, faz a prévia, registra a revisão e publica.

Passos do agente:

1. Abrir `/admin/bibliotecas` da staging e criar na página um `<input type="file" multiple>`.
2. Colocar nele os arquivos de `importacao/` de uma faixa por vez.
   Só os que mudaram desde a última publicação (`git diff --name-only <sha publicado> -- '*importacao*'`).
   Na Matemática da Faísca e do Explorador, as primeiras partes (`-01` a `-03`) são a versão 1, que já
   saiu da biblioteca: ficam no repositório como histórico e **não** se importam de novo. Valem só as
   partes dos jogos (Faísca `-02`; Explorador básico e intermediário `-04`, avançado `-03`).
3. Injetar o roteiro e chamar
   `publicarTudo({ manifestos, resumo: { geral, criterio }, conta: window.conta = {} })`.
4. Acompanhar `window.conta`: `fase`, `partes`, `itens`, `publicada`, `igual` e `falhas`.
5. Resolver as falhas e chamar de novo. O que já está publicado com o mesmo conteúdo é pulado.

O `resumo` diz a verdade sobre a conferência: quem revisou, quando, e que não houve teste com
crianças. Conflito não se resolve no escuro: alguém editou a atividade no Admin, e é preciso olhar.

Começar sempre por **uma** biblioteca pequena, abrir no Kids da staging e jogar antes de mandar o resto.

## Depois

- Abrir no Kids da staging uma atividade de cada faixa e matéria.
- Conferir um simulado: responder errado de propósito, ver a explicação e tocar em "Treinar".
- Produção tem outro banco. Só publicar lá com pedido explícito.
