# Catálogo visual de referência — P1-01

A fonte é a main `6e5a593af4a261255d79e1c88db2d4745a4dda9b`, congelada e separada da staging. O manifesto baseline-revisao.json identifica os 22 arquivos visuais com hashes. As 36 alterações desde a main inicial também estão classificadas arquivo a arquivo, sem atribuí-las a esta implementação.

## Fontes e decisões por espaço

| Espaço | Tipografia e identidade | Componentes de referência | Navegação, escala e estados |
|---|---|---|---|
| Kids | Baloo2 para títulos, Nunito para corpo, GeistMono para código. Paleta do perfil deriva do registro canônico; Padrão e Pink são paletas, não tema escuro | AppSidebar, MobileTopbar/MobileTabbar, MainContainer, KidsBand, KidsPageHeader; logo Kids; componentes compartilhados do UI | Menu desktop268px, itens46px/raio12px; faixa ocupa a coluna disponível, conteúdo com régua própria; cartões/superfícies, botões e foco herdados. Criar/retomar/ajuda precedem métricas |
| Responsáveis `/pais` | Mesmo universo de marca do Kids, em linguagem adulta mais calma; títulos Baloo e corpo Nunito | ParentShell, ParentPageTitle, ParentSection, StatusChip, PRIMARY_ACTION/SECONDARY_ACTION; ChildCard e AddChildCard reais da main no mostruário | Menu próprio, família/filho explícitos; CTA44px; cartões24px. Sem área de aluno adulto fictícia; não remover os responsáveis na fase2. Loading/erro/pendência pertencem ao fluxo real de cada etapa |
| Community | AtkinsonHyperlegibleNext no corpo, BricolageGrotesque nos títulos, Silkscreen só em rótulos; GeistMono em código. Âncora escura Estúdio à noite, corpo18px | CommunityFrame, CommunitySidebar/Tabs/TopBar, PageBand/PageBody e marca compartilhada | Shell atual é referência para a transformação institucional de fase2, sem alegar portal pronto. Conteúdo, densidade e papel mudam conscientemente, preservando identidade interna |
| Ferramentas | Tokens semânticos e tool-chrome compartilhados; cada ferramenta mantém sua identidade | tool-chrome.css, skins do member-shell, cadeias de import Studio/Pinta/Molda/Pensa | O embedded precisa receber tokens e classes Tailwind efetivos. Não apagar skins adultas usadas pelo portal ou componentes compartilhados ao retirar aluno adulto |

Cores, sombras, superfícies e raios são lidos das receitas/tokens e CSS de cada espaço, sem criar outra lista de valores neste documento. Alterar fonte canônica exige revisar seus consumidores. Fontes e ícones precisam estar carregados na evidência, sem aceitar fallback final como prova.

## Capturas reprodutíveis

Workflow `.github/workflows/phase1-baseline.yml`: checkout fixo da main em diretório separado, dependências congeladas, compilação dos componentes reais e CSS real no GitHub. Fixtures usam dados sintéticos e somente GET; qualquer escrita é recusada. O mostruário não simula autorização produtiva nem comprova fluxos de negócio. Não usa políticas, UI nova de consentimentos ou bibliotecas da staging como referência antiga.

Kids, pais e community foram capturados em 1440, 1024, 768, 390 e 320 px. O workflow [46383907252](https://github.com/informach/sistema-zero/actions/runs/46383907252) passou, conferindo SHA de cada fonte, carregamento das famílias tipográficas, ícones, imagens, overflow e erros de página. As 15 capturas foram inspecionadas nesta sessão; a revisão independente conferiu adicionalmente Kids1440, pais390 e community768, sem ressalva material. O [manifesto](evidencias/baseline-main/manifest.json) e o [registro de inspeção/hashes](evidencias/baseline-main/revisao.json) estão versionados com as imagens, sem depender da retenção temporária do CI.

| Espaço | Capturas da main |
|---|---|
| Kids | [1440](evidencias/baseline-main/kids-1440.png) · [1024](evidencias/baseline-main/kids-1024.png) · [768](evidencias/baseline-main/kids-768.png) · [390](evidencias/baseline-main/kids-390.png) · [320](evidencias/baseline-main/kids-320.png) |
| Responsáveis | [1440](evidencias/baseline-main/parents-1440.png) · [1024](evidencias/baseline-main/parents-1024.png) · [768](evidencias/baseline-main/parents-768.png) · [390](evidencias/baseline-main/parents-390.png) · [320](evidencias/baseline-main/parents-320.png) |
| Community | [1440](evidencias/baseline-main/community-1440.png) · [1024](evidencias/baseline-main/community-1024.png) · [768](evidencias/baseline-main/community-768.png) · [390](evidencias/baseline-main/community-390.png) · [320](evidencias/baseline-main/community-320.png) |

## Aplicação de V01–V12

| Critério | Entrega desta etapa | Aceite nas telas novas |
|---|---|---|
| V01/V02 | Fontes canônicas, hashes, catálogo dos componentes e capturas da main | Comparação lado a lado em cada etapa que muda UI; não substituir referência para ocultar regressão |
| V03/V11 | Navegação, pessoa/contexto e hierarquia identificados nos shells de referência | Conferir origem, criança, instituição e próxima ação nos fluxos entregues |
| V04/V10 | Mapear componentes/estados de leitura, erro, pendência e retomada; o mostruário não aprova operação financeira | Provar loading, salvo/falha/conflito e recuperação com efeitos reais de cada etapa |
| V05 | Requisito tablet físico e cenários de rede/suspensão preservados | Qualificação do player presencial e gateF1; capturas com viewport não aprovam iPad/Android físico |
| V06/V07 | Capturas de referência em cinco larguras; inventário de foco, labels, redução de movimento e semântica | Teclado, zoom, contraste, touch e recuperação testados no fluxo real |
| V08 | Separação dos espaços e materiais por contexto/ator documentada | Provar interface coerente com os dados efetivamente autorizados, sem compartilhar financeiro ou outra origem |
| V09 | Inspeção das capturas, fontes/ícones, superfícies e acabamento | Revisão visual dos estados reais, sem apenas confiar em build verde |
| V12 | Identificar responsável e pacote de evidência; nenhum aceite humano presumido | Aceite de produto/direção antes da ativaçãoF1/F2/F3. P1-01 não libera oferta nem qualifica antecipadamente telas futuras |

## Referência fornecida pela direção

`C:/Users/tocha/Downloads/Sistema Zero Famílias e Escolas (1).html` foi analisado na elaboração dos planos. Diretrizes-visuais.md registra41telas e inspeção deA1/B5/C2/D2/E2. Nesta retomada o arquivo original não foi encontrado nesse caminho; não se declara nova inspeção dele nem hash recuperado. O registro anterior orienta organização; os arquivos reais da main definem a identidade. Regras antigas dos exemplos não voltam ao produto: sem encontro75min obrigatório, limite de seis atividades, vínculo único, biblioteca na base institucional ou promessa de habilidade adquirida.
