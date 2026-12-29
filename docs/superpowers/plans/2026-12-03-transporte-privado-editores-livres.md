# Transporte privado dos editores livres

**Objetivo:** expor os serviços preparados por contrato privado estrito, sem montar rotas ou serviços em produção.

**Fronteiras:** Members valida token interno, consumer member-shell, ator original e DTO; Gateway exige HMAC, protege telemetria e limita por sujeito e namespace. A aplicação existente continua responsável por identidade atual, licença, armazenamento e recibos. Nenhuma alteração em Core, repositórios, R2, BFF, schema ou DI.

- [x] Criar DTOs estritos reutilizando os schemas Core de identidade, intenção numerada, paleta e Estúdio. Converter a data de metadados ISO para Date e as datas dos resumos/lápides para ISO na resposta.
- [x] Criar controller com POSTs literais learner/adult para inspect, list, usage, reserve, confirm, download, remove, numbered-intent, palette-head, palette-ticket, studio-head e studio-ticket. Conferir discriminante, rejeitar cabeçalhos de identidade alternativa e preservar private,no-store inclusive nas recusas. Inspect aceita somente operation inspect.
- [x] Medir provas válidas de 128 partes e definir teto limitado compartilhado entre política Members e configuração Gateway, sem aumentar caminhos desconhecidos. O Gateway tem configuração equivalente própria, verificada por teste de paridade.
- [x] Criar factory Gateway não montada: HMAC member-shell; telemetry protected; nenhum audit de corpo. Cotas/minuto: list120, usage120, inspect120, reserve300, confirm300, download300, remove120, numbered-intent/head/ticket600. Bucket por rota e identidade JSON, separando learner/adult.
- [x] Provar HTTP do controller, autorização HMAC e isolamento das cotas; provar limite real do createServer por Content-Length e stream sem esse cabeçalho. Somente testes focados, sem SQL/build/tsc global.
- [x] Entregar manifesto dos arquivos e provas em .tmp/native-free-creations-transport.md. Root compõe/ativa após revisão; esta unidade não autoriza cutover.
