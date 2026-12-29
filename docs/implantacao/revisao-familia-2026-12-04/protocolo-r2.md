# Materiais privados: protocolo R2 conferido na staging

A coordenação qualificou o contrato de envio do material com o SDK e o armazenamento reais,
no bucket **testes-privado**. Projeto, ambiente, serviço, deployment e SHA foram verificados
antes das chamadas. Credenciais permaneceram no processo do Admin e nenhuma URL assinada saiu
no resultado. O probe foi isolado do aplicativo e não precisou alterar sua imagem.

O PUT usa os mesmos campos da função revisada: tamanho e tipo, SHA256 esperado, cabeçalhos
assinados e checksum mantido no cabeçalho. O texto sintético correto retornou200. Com a mesma
URL/cabeçalhos e outro texto do mesmo tamanho, o R2 retornou400/BadDigest; a leitura conservou o
hash original. O único objeto temporário foi apagado, e HEAD404 confirmou a limpeza.

O preflight real, com a origem atual do Admin staging informada pelo Railway, retornou204,
a origem correspondente, PUT e os dois cabeçalhos requisitados. A regra já permitia o checksum;
não foi necessário modificar CORS. O fingerprint da configuração permaneceu igual nas leituras.
Nenhum bucket de produção foi alvo do probe.

A [evidência sanitizada](evidencias/r2-protocolo-2026-12-05.json) registra versões do SDK,
identidade do runtime, resultados e limites. Essa prova cobre armazenamento/assinatura/CORS;
não representa login de administrador, autoria completa pela interface, arquivos grandes ou
outros buckets. Os testes de BFF e navegador com transporte controlado continuam identificados
separadamente. Não houve cobrança, nota fiscal ou mensagem real.

## Conferência da documentação

A nota oficial R2 de 16/06/2023 registra suporte SHA256 em PutObject; a extensão FULL_OBJECT
posterior refere-se a multipart. A tabela resumida não demonstra incompatibilidade do envio
simples. [Notas oficiais R2](https://developers.cloudflare.com/r2/platform/release-notes/#2023-06-16).

A AWS distingue checksum de um PUT simples do cálculo agregado de multipart. O desenho revisado
prende o checksum na assinatura e deixa a validação dos bytes ao armazenamento; o probe acima
confirma o comportamento do R2. [Integridade no S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/checking-object-integrity-upload.html).

A consulta documental e a revisão independente não confirmaram defeito nesse protocolo; nenhuma
proteção alternativa especulativa foi introduzida. Domínio definitivo do Família e operação em
produção conservam seus próprios critérios de implantação.


## Remoção privada e concorrência com envio tardio

Em05/12 o SDK fixado no workspace foi executado no Admin da staging61c, com
identidade completa do deployment e bucket testes-privado conferidos antes de
qualquer acesso. Um objeto sintético de propriedade desta revisão comprovou:
criação IfNoneMatch, recusa412 da criação repetida e do IfMatch divergente,
substituição com ETag correto, recusa412 do envio tardio e leitura exata do
tombstone. Ao final, somente esse objeto foi apagado e o HEAD404 foi conferido.
[Evidência de CAS, namespace e agendador](evidencias/r2-cas-2026-12-05.json).

O worker da aplicação mantém o tombstone mínimo na mesma chave: não apaga essa
barreira para permitir a recriação tardia. O DELETE do probe removeu apenas seu
objeto sintético qa, sem ledger de cliente. Admin/Família/Kids foram comparados
em memória quanto a conta, bucket e endpoint privados; nenhuma credencial ou
tag de comparação foi registrada. Members continua sem credenciais R2.

O agendador Cloudflare existente foi consultado sem alterações: versão publicada
e cron */5confirmados, com ambos os destinos configurados. Esta constatação
não equivale à execução da nova fila privada antes de seu deployment. As provas
SQL do ledger e os testes do worker declaram seus dublês; não substituem o aceite
integrado posterior ao corte explícito de emissão.
