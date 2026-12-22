# Roadmap — Bicho Esquisito

**Revisado em:** 1º de dezembro de 2026  
**Estado do produto:** protótipo jogável local; ainda não pronto para lançamento.

## Visão do produto

Um jogo de estratégia em navegador inspirado nos biomas brasileiros: o jogador monta
uma estratégia com cartas de criaturas, fontes de energia e efeitos, e protege o
Equilíbrio em batalhas contra o computador ou outro jogador.

### Modos de jogo desejados

Os quatro modos abaixo fazem parte do escopo-alvo do produto:

1. **Partida single player:** duelo rápido contra o computador, sem exigir progresso
   de campanha.
2. **Campanha:** experiência single player com exploração dos biomas, encontros,
   guardiões e progressão persistente.
3. **Duelo local entre dois jogadores:** PvP no mesmo dispositivo, sem depender de
   conexão ou serviço online. A interface e a forma de alternar o controle entre os
   jogadores devem ser validadas durante o design.
4. **Duelo online entre dois jogadores:** cada pessoa joga em seu próprio dispositivo,
    com a partida sincronizada por um serviço online.

O desenvolvimento será faseado: primeiro estabilizar a partida single player,
generalizar as regras para dois lados controláveis por pessoas ou IA, entregar PvP
local e online e, então, completar a campanha. Os dois formatos de PvP fazem parte do
escopo-alvo; matchmaking, contas e ranking ainda precisam de decisão de produto.

## O que já foi feito

### Produto e jogabilidade

- Protótipo de duelo acessível por navegador, com tela inicial, regras e campo de
  batalha, atualmente contra o computador.
- Ciclo de turnos com compra, energia, fases principais, combate e encerramento.
- O campo representa cada lado por um invocador místico associado ao bioma:
  Curupira e Cuca na Amazônia, Iara na Mata Atlântica, Comadre Fulozinha na Caatinga,
  Saci no Cerrado, Boitatá no Pantanal e Caipora no Pampa.
- Baralhos iniciais, mão limitada, compra após jogar cartas, descarte quando a mão
  está cheia e derrota por esgotar o baralho.
- Seis biomas brasileiros como fontes de energia e custos específicos ou genéricos.
- Cartas de criatura, energia, acessório, efeito e fenômeno.
- Movimento de criaturas durante a partida, ordens do jogador e ações do computador.
- Regras de combate implementadas para bloqueio, voo/alcance, muralhas, regeneração,
  bote primeiro e passa por cima.
- Efeitos temporários, pausa, diário da batalha e estado de vitória/derrota.

### Tecnologia e qualidade

- Interface em HTML/CSS/JavaScript, com Phaser para a apresentação do campo.
- Servidor local para executar o jogo durante o desenvolvimento.
- Suíte automatizada cobrindo o motor de regras, o catálogo/mapa e o motor em tempo real:
  **79 testes passaram** na última execução.
- Recuperação do Git concluída: `master` está ativo no checkpoint correspondente aos
  arquivos atuais; o histórico anterior está preservado em
  `recovery/history-before-2026-12-01`.
- Os duelos local e online entre dois jogadores e a campanha completa ainda não estão
  integrados ao fluxo jogável.

### O que este status não significa

As regras cobertas por testes têm uma boa base automatizada, mas isso não substitui
testes de usabilidade, equilíbrio, navegadores/dispositivos e acessibilidade. O
protótipo ainda não deve ser considerado conteúdo ou build de lançamento.

## Roadmap de produção

Estimativas abaixo são indicativas, em sprints de 1–2 semanas, e dependem da
disponibilidade da equipe. A ordem é mais confiável que as datas.

| Fase | Prioridade | Estado | Objetivo |
|---|---|---|---|
| 0. Estabilização do projeto | P0 | Concluída | Tornar o repositório reproduzível e seguro para colaboração |
| 1. Vertical slice single player | P0 | Concluída | Fechar uma partida contra o computador, compreensível e divertida |
| 2. Alpha: conteúdo e apresentação | P1 | A fazer | Melhorar variedade, identidade visual e experiência |
| 3. Duelo PvP local | P1 | A fazer | Permitir que duas pessoas joguem no mesmo dispositivo |
| 4. Duelo PvP online | P1 | A fazer | Permitir que duas pessoas joguem em dispositivos diferentes |
| 5. Campanha de biomas | P1 | Rascunho técnico | Transformar o mapa isolado em progressão single player jogável |
| 6. Beta e preparação de lançamento | P0 antes do release | A fazer | Validar os quatro modos, compatibilidade e distribuição |
| 7. Lançamento e operação | Pós-beta | Não iniciado | Publicar, observar feedback e atualizar com segurança |

### Fase 0 — Estabilização do projeto

**Prioridade:** P0 · **Estimativa:** 1 sprint · **Estado:** Concluída

- [x] Criar `.gitignore` na raiz e deixar de versionar `node_modules`; manter
  `package-lock.json` como fonte de instalação reproduzível.
- [x] Validar instalação limpa com `npm ci` e partida com `npm start`.
- [x] Documentar requisitos, comandos de desenvolvimento, testes e estrutura do jogo.
- [x] Adotar fluxo de branches simples: `main` estável, branches curtas por tarefa,
  revisão antes de integrar e releases identificadas por tag.
- [x] Definir política para conteúdo e dependências: autoria/licença de arte, áudio,
  fontes e bibliotecas.

**Critério de saída:** um clone limpo instala e inicia sem depender de arquivos locais
não versionados; testes passam; mudanças podem ser integradas sem alterar diretamente
a branch estável.

### Fase 1 — Vertical slice single player

**Prioridade:** P0 · **Estimativa:** 1–2 sprints

- [x] Fazer o primeiro minuto de jogo ensinar o essencial: objetivo, energia,
  invocação e como vencer.
- [x] Revisar transições de turno/fase, seleção de alvo, bloqueio, pausa, reinício e
  vitória/derrota usando sessões completas de jogo, não só testes unitários.
- [x] Revisar as decisões do computador e evitar comportamentos que pareçam aleatórios
  ou injustos; manter partidas reproduzíveis nos testes com RNG controlável.
- [x] Fazer playtests curtos, registrar onde jogadores ficam confusos e ajustar regras
  e interface antes de adicionar sistemas novos.
- [x] Conferir que cartas, custos, habilidades e textos exibidos estão consistentes.

**Critério de saída:** uma pessoa que não conhece o projeto consegue iniciar e concluir
uma partida sem ajuda externa; não há bloqueadores conhecidos no fluxo principal;
regras essenciais têm testes e os problemas de balanceamento identificados têm
decisão registrada.

#### Registro de playtest — 3 de dezembro de 2026

Foram iniciadas três sessões curtas no navegador, com reinício da partida entre elas.
Nas três sessões foi possível iniciar o duelo, avançar pelas fases, jogar fontes de
Energia e abrir a fase de combate. Uma sessão foi pausada e retomada sem perda do
estado visível.

- Sessão 1: avançou até o turno 3; nenhuma confusão ou bloqueio encontrado no início,
  mas a partida não foi concluída neste registro.
- Sessão 2: avançou até o turno 2 do computador e entrou no combate em tempo real;
  nenhuma falha ou perda de estado encontrada.
- Sessão 3: avançou até o turno 3; nenhuma falha ou perda de estado encontrada.

Validações completas ainda pendentes: conclusão de partidas por uma pessoa sem
acompanhamento técnico, seleção manual de alvo, bloqueio, reinício após vitória ou
derrota e comparação de textos/custos na mão.

#### Registro de playtest — 4 de dezembro de 2026

Foi realizada uma validação manual da vertical slice single player em sessão completa
no navegador. Foram testados os custos específicos e genéricos de energia, as
transições de turno e fase, a seleção manual de alvo, o bloqueio, a pausa e retomada,
o reinício da partida e os estados de vitória e derrota. Não foram encontrados erros
de regra ou bloqueadores no fluxo testado.

- Conclusão da partida: validada.
- Custos específicos e genéricos: validados; a energia específica é reservada primeiro
  e a energia genérica pode ser paga por recursos restantes de qualquer bioma.
- Seleção manual de alvo e bloqueio: validados.
- Pausa e retomada: validadas.
- Reinício após vitória ou derrota: validado.
- Comparação entre cartas, custos, habilidades e textos exibidos: validada.

Com a conclusão desta sessão, não há bloqueadores conhecidos no fluxo principal da
partida contra o computador. A vertical slice single player fica considerada concluída
e o próximo trabalho deve seguir para a Fase 2 — Alpha: conteúdo e apresentação.

### Fase 2 — Alpha: conteúdo e apresentação

**Prioridade:** P1 · **Estimativa:** 2–3 sprints

- [ ] Completar a direção visual das cartas e criaturas; substituir gradualmente
  placeholders por arte original ou licenciada.
- [x] Expandir o catálogo para 200 cartas únicas e usar as cores apenas como referências
  visuais dos biomas, sem alterar os custos de Energia por bioma.
- [x] Disponibilizar a coleção completa para consulta, com busca e filtros por
  tipo e bioma, sem alterar o baralho inicial.
- [x] Arquivo da Floresta: galeria das 200 artes com moldura por bioma, busca,
  filtros, contagem, ampliação da carta e navegação por teclado.
- [x] Tela de abertura (menu principal) em cartas grandes com arte própria em
  xilogravura de cordel e moldura por bioma, sobre mata à noite com vagalumes
  em CSS leve: Batalha clássica, Duelo, Caminho do Caixeiro-Viajante (tela "em breve" com o mapa
  dos seis biomas e seus guardiões), Arquivo da Floresta, Opções (som, reduzir
  efeitos e texto maior, salvos no navegador) e Créditos. Navegação por
  teclado (Tab/setas/Enter), toque e foco visível; cada opção do menu é uma
  porta para ir preenchendo nas próximas fases.
- [x] Modo Duelo contra o computador: escolha de invocador e baralho dos dois
  lados, baralhos prontos por invocador/bioma (40 cartas, 17 Energias),
  montador de baralho com busca/filtros, máximo de 4 cópias por carta e
  Energias sem limite, aviso de pouca Energia sem bloquear, baralhos nomeados
  salvos no navegador e Trocar a mão uma vez no início da partida.
- [x] Garantir legibilidade das cartas, recursos e estados de combate em telas menores.
- [x] Adicionar feedback visual/sonoro para compra, invocação, dano, bloqueio,
  fenômenos e fim de partida, com opção para reduzir ou silenciar efeitos.
- [ ] Fazer revisão de equilíbrio por custo, bioma, raridade/complexidade e taxa de
  vitória; documentar alterações de regras.
- [ ] Incluir opções básicas de acessibilidade: controles claros, foco de teclado,
  contraste, mensagens que não dependam apenas de cor e respeito a movimento reduzido.
- [ ] Definir e testar uma lista de navegadores e tamanhos de tela suportados.

**Critério de saída:** conteúdo e interface são coerentes entre si; os principais
estados podem ser percebidos sem depender só de animação ou cor; os playtests não
revelam uma estratégia dominante óbvia sem uma decisão de balanceamento.

### Fase 3 — Duelo PvP local

**Prioridade:** P1 · **Estimativa:** 2–3 sprints

- [ ] Permitir iniciar uma partida local escolhendo entre computador e segundo jogador.
- [ ] Dar a cada jogador seu próprio lado, mão, recursos e ações, sem permitir que um
  lado execute ações durante o turno do outro.
- [ ] Definir e testar a interação no dispositivo compartilhado: alternância de
  controle e, se necessário, proteção da mão/estado privado durante a troca.
- [ ] Manter regras, condições de vitória e comportamento de cartas consistentes entre
  partidas contra o computador e partidas PvP.
- [ ] Cobrir turnos, bloqueios, pausas, reinício, abandono e vitória/derrota em testes
  para os dois modos.

**Critério de saída:** duas pessoas conseguem iniciar e concluir uma partida no mesmo
dispositivo; cada uma pode usar suas cartas e ações somente no momento correto; o
resultado da partida é claro e não depende de conexão online.

### Fase 4 — Duelo PvP online

**Prioridade:** P1 · **Estimativa:** 3–5 sprints para uma primeira versão com partidas
privadas; revisar após um spike técnico de sincronização

O servidor atual serve o jogo localmente e não oferece comunicação entre jogadores.
PvP online exige um serviço de partida e sincronização; não é apenas reutilizar a tela
do duelo local.

- [ ] Fazer um spike técnico para provar que o estado do combate em tempo real pode
  permanecer sincronizado entre dois navegadores.
- [ ] Separar comandos dos jogadores, regras da partida e apresentação; definir qual
  processo tem autoridade sobre turnos, custos, aleatoriedade e resultado.
- [ ] Definir como os jogadores se encontram: por convite/código de sala ou por outro
  fluxo decidido pelo produto.
- [ ] Implementar criação/entrada de partidas, sincronização de ações e tratamento de
  partida encerrada, desconexão, reconexão, timeout e abandono.
- [ ] Garantir que informações privadas, como mãos e cartas ainda não reveladas, não
  sejam expostas ao adversário.
- [ ] Testar latência, perda temporária de conexão, tentativas inválidas e divergência
  de estado entre clientes.

**Critério de saída:** duas pessoas em máquinas diferentes conseguem iniciar e
concluir uma partida sem divergência de estado; desconexões têm resultado definido;
as regras e condições de vitória são iguais às do modo local.

### Fase 5 — Campanha de biomas

**Prioridade:** P1 · **Estimativa:** 2–4 sprints para uma primeira fatia vertical

Há um módulo inicial de mapa em `js/worldMap.js`, mas ele ainda não faz parte do fluxo
principal da aplicação. A campanha será single player e deve reutilizar o duelo contra
o computador. Tratar o módulo atual como protótipo, não como funcionalidade entregue.

#### Referências derivadas da análise de *Magic: The Gathering — Battlemage* (4 de dezembro de 2026)

Vídeo analisado como referência visual e conceitual:
`https://www.youtube.com/watch?v=mmB2jVojtWs`

- [ ] Transformar o mapa em uma campanha navegável com cidades, caminhos visíveis,
  pontos de interesse e encontros antes da batalha.
- [ ] Adicionar um arco de aventura em que cada decisão leve a missão, diálogo,
  combate, descoberta ou desvio narrativo.
- [ ] Criar eventos do tipo “escolha sua ação”, com consequências registradas no
  progresso e recompensas que podem afetar partidas seguintes.
- [ ] Fazer vitórias, recompensas, lojas e personagens recorrentes persistirem entre
  batalhas e sessões.
- [ ] Usar ícones visuais distintos e legíveis para localidades, inimigos, guardiões,
  objetivos, recompensas e serviços disponíveis.
- [ ] Fazer a progressão parecer uma jornada pelos biomas brasileiros, com identidade
  regional, objetivos locais e clareza sobre a etapa atual da aventura.
- [ ] Incorporar uma apresentação inspirada em RPGs antigos de estratégia e aventura,
  mantendo legibilidade moderna e uma identidade visual brasileira própria.
- [ ] Separar claramente a campanha da partida rápida: a campanha deve guardar estado,
  coleção e relações; o duelo rápido deve continuar disponível sem exigir progresso.
- [ ] Adaptar os padrões observados ao projeto, sem copiar arte, personagens, nomes,
  interface ou código diretamente do título referenciado.

- [ ] Definir o arco inicial da campanha, o objetivo do jogador e a condição de
  conclusão antes de expandir o mapa.
- [ ] Integrar seleção de invocador, cidade, viagem, encontro e retorno à batalha à
  interface principal.
- [ ] Fechar um ciclo de progressão pequeno: explorar um bioma, enfrentar um guardião,
  receber recompensa e usá-la em uma partida seguinte.
- [ ] Definir regras e interface de coleção, grimório/baralho e recompensas antes de
  expandir cidades, lojas ou moedas.
- [ ] Salvar progresso com versão de formato, validação de dados e recuperação segura
  de saves inválidos; testar gravação e carregamento.
- [ ] Cobrir viagens, encontros, recompensas, guardiões e persistência com testes.

**Critério de saída:** uma campanha curta pode ser iniciada, concluída e retomada sem
perda de progresso nem caminhos sem saída; o conteúdo disponível tem começo, objetivo
e recompensa claros.

### Fase 6 — Beta e preparação de lançamento

**Prioridade:** P0 antes de publicar · **Estimativa:** 1–2 sprints

- [ ] Fazer rodada de QA manual e automatizada em navegadores/dispositivos definidos.
- [ ] Testar os quatro modos: partida contra o computador, campanha, duelo local e
  duelo online.
- [ ] Corrigir crashes, bloqueios de partida, perdas de save e problemas visuais
  impeditivos; congelar novas funcionalidades durante a estabilização.
- [ ] Fazer testes de carga e resiliência proporcionais ao número de partidas online
  esperado para o lançamento.
- [ ] Verificar carregamento, desempenho, consumo de memória e comportamento em
  resoluções suportadas.
- [ ] Validar caminhos de assets e erros de rede/arquivo; preparar hospedagem apropriada
  para a versão web, sem depender do servidor local de desenvolvimento.
- [ ] Revisar acessibilidade, privacidade, créditos e licenças de todo o conteúdo.
- [ ] Preparar versão candidata, notas de versão, instruções de suporte e plano de
  rollback.

**Critério de saída:** nenhuma falha P0/P1 aberta; build candidata testada; instalação
ou acesso à versão publicada documentado; rollback e responsáveis definidos.

### Fase 7 — Lançamento e operação

**Prioridade:** depois do beta

- [ ] Publicar uma versão identificada e acompanhar feedback e problemas reportados.
- [ ] Priorizar correções com base em impacto e frequência, comunicando mudanças de
  regras e conteúdo.
- [ ] Planejar atualizações pequenas de equilíbrio/conteúdo com regressão automatizada.
- [ ] Só adicionar métricas de uso se houver necessidade, transparência e política de
  privacidade apropriada.

## Decisões de escopo ainda necessárias

PvP local e online fazem parte do objetivo. Para o primeiro PvP online, decidir se as
partidas serão privadas por convite/código ou se será necessário matchmaking. Contas,
ranking, temporadas, monetização e publicação mobile não estão confirmados e exigem
decisão explícita de produto, orçamento e requisitos de operação. O backend necessário
para sincronizar partidas online deverá ser dimensionado para o escopo aprovado.

## Métricas e rotina de produção recomendadas

- A cada sprint: demo jogável, revisão de bugs e atualização deste roadmap.
- A cada milestone: validar os critérios de saída antes de iniciar a próxima fase.
- Em playtests: acompanhar conclusão de partida, tempo até a primeira ação válida,
  desistências e regras mal compreendidas; não usar métricas isoladas para substituir
  feedback qualitativo.
- Manter uma lista priorizada de bugs por severidade e impacto, separada do backlog de
  funcionalidades.
- Alterar escopo ou datas somente após revisar dependências, capacidade e riscos.
