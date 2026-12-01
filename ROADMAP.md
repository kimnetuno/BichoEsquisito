# Roadmap — Protetores da Floresta

**Revisado em:** 1º de dezembro de 2026  
**Estado do produto:** protótipo jogável local; ainda não pronto para lançamento.

## Visão do produto

Um jogo de estratégia em navegador inspirado nos biomas brasileiros: o jogador monta
uma estratégia com cartas de criaturas, fontes de energia e efeitos, e protege o
Equilíbrio em batalhas contra um rival controlado pelo computador.

### Escopo recomendado para a primeira versão

Priorizar uma experiência single-player completa e confiável: aprender as regras,
começar uma partida, jogar até a vitória ou derrota e iniciar outra. Tratar campanha
de mapa, progressão persistente e recursos online como etapas posteriores, sujeitas a
validação de escopo.

## O que já foi feito

### Produto e jogabilidade

- Protótipo de duelo acessível por navegador, com tela inicial, regras e campo de
  batalha.
- Ciclo de turnos com compra, energia, fases principais, combate e encerramento.
- Baralhos iniciais, mão limitada, compra após jogar cartas, descarte quando a mão
  está cheia e derrota por esgotar o baralho.
- Seis biomas brasileiros como fontes de energia e custos específicos ou genéricos.
- Cartas de criatura, energia, acessório, efeito e fenômeno.
- Movimento de criaturas durante a partida, ordens do jogador e ações do computador.
- Regras de combate implementadas para bloqueio, voo/alcance, muralhas, regeneração,
  iniciativa e atropelar.
- Efeitos temporários, pausa, diário da batalha e estado de vitória/derrota.

### Tecnologia e qualidade

- Interface em HTML/CSS/JavaScript, com Phaser para a apresentação do campo.
- Servidor local para executar o jogo durante o desenvolvimento.
- Suíte automatizada cobrindo o motor de regras e o motor em tempo real:
  **50 testes passaram** na última execução.
- Recuperação do Git concluída: `master` está ativo no checkpoint correspondente aos
  arquivos atuais; o histórico anterior está preservado em
  `recovery/history-before-2026-12-01`.

### O que este status não significa

As regras cobertas por testes têm uma boa base automatizada, mas isso não substitui
testes de usabilidade, equilíbrio, navegadores/dispositivos e acessibilidade. O
protótipo ainda não deve ser considerado conteúdo ou build de lançamento.

## Roadmap de produção

Estimativas abaixo são indicativas, em sprints de 1–2 semanas, e dependem da
disponibilidade da equipe. A ordem é mais confiável que as datas.

| Fase | Prioridade | Estado | Objetivo |
|---|---|---|---|
| 0. Estabilização do projeto | P0 | A fazer | Tornar o repositório reproduzível e seguro para colaboração |
| 1. Vertical slice do duelo | P0 | Em andamento | Fechar um duelo completo, compreensível e divertido |
| 2. Alpha: conteúdo e apresentação | P1 | A fazer | Melhorar variedade, identidade visual e experiência |
| 3. Campanha de biomas | P1 / decisão de escopo | Rascunho técnico | Transformar o mapa isolado em progressão jogável |
| 4. Beta e preparação de lançamento | P0 antes do release | A fazer | Validar qualidade, compatibilidade e distribuição |
| 5. Lançamento e operação | Pós-beta | Não iniciado | Publicar, observar feedback e atualizar com segurança |

### Fase 0 — Estabilização do projeto

**Prioridade:** P0 · **Estimativa:** 1 sprint

- [ ] Criar `.gitignore` na raiz e deixar de versionar `node_modules`; manter
  `package-lock.json` como fonte de instalação reproduzível.
- [ ] Validar instalação limpa com `npm ci` e partida com `npm start`.
- [ ] Documentar requisitos, comandos de desenvolvimento, testes e estrutura do jogo.
- [ ] Adotar fluxo de branches simples: `main` estável, branches curtas por tarefa,
  revisão antes de integrar e releases identificadas por tag.
- [ ] Definir política para conteúdo e dependências: autoria/licença de arte, áudio,
  fontes e bibliotecas.

**Critério de saída:** um clone limpo instala e inicia sem depender de arquivos locais
não versionados; testes passam; mudanças podem ser integradas sem alterar diretamente
a branch estável.

### Fase 1 — Vertical slice do duelo

**Prioridade:** P0 · **Estimativa:** 1–2 sprints

- [ ] Fazer o primeiro minuto de jogo ensinar o essencial: objetivo, energia,
  invocação e como vencer.
- [ ] Revisar transições de turno/fase, seleção de alvo, bloqueio, pausa, reinício e
  vitória/derrota usando sessões completas de jogo, não só testes unitários.
- [ ] Revisar as decisões do computador e evitar comportamentos que pareçam aleatórios
  ou injustos; manter partidas reproduzíveis nos testes com RNG controlável.
- [ ] Fazer playtests curtos, registrar onde jogadores ficam confusos e ajustar regras
  e interface antes de adicionar sistemas novos.
- [ ] Conferir que cartas, custos, habilidades e textos exibidos estão consistentes.

**Critério de saída:** uma pessoa que não conhece o projeto consegue iniciar e concluir
uma partida sem ajuda externa; não há bloqueadores conhecidos no fluxo principal;
regras essenciais têm testes e os problemas de balanceamento identificados têm
decisão registrada.

### Fase 2 — Alpha: conteúdo e apresentação

**Prioridade:** P1 · **Estimativa:** 2–3 sprints

- [ ] Completar a direção visual das cartas e criaturas; substituir gradualmente
  placeholders por arte original ou licenciada.
- [ ] Garantir legibilidade das cartas, recursos e estados de combate em telas menores.
- [ ] Adicionar feedback visual/sonoro para compra, invocação, dano, bloqueio,
  fenômenos e fim de partida, com opção para reduzir ou silenciar efeitos.
- [ ] Fazer revisão de equilíbrio por custo, bioma, raridade/complexidade e taxa de
  vitória; documentar alterações de regras.
- [ ] Incluir opções básicas de acessibilidade: controles claros, foco de teclado,
  contraste, mensagens que não dependam apenas de cor e respeito a movimento reduzido.
- [ ] Definir e testar uma lista de navegadores e tamanhos de tela suportados.

**Critério de saída:** conteúdo e interface são coerentes entre si; os principais
estados podem ser percebidos sem depender só de animação ou cor; os playtests não
revelam uma estratégia dominante óbvia sem uma decisão de balanceamento.

### Fase 3 — Campanha de biomas (decisão de escopo)

**Prioridade:** P1, somente após validar o duelo · **Estimativa:** 2–4 sprints para
uma primeira fatia vertical

Há um módulo inicial de mapa em `js/worldMap.js`, mas ele ainda não faz parte do fluxo
principal da aplicação. Tratar como protótipo, não como funcionalidade entregue.

- [ ] Decidir se a campanha entra na primeira versão ou em uma atualização posterior.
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

### Fase 4 — Beta e preparação de lançamento

**Prioridade:** P0 antes de publicar · **Estimativa:** 1–2 sprints

- [ ] Fazer rodada de QA manual e automatizada em navegadores/dispositivos definidos.
- [ ] Corrigir crashes, bloqueios de partida, perdas de save e problemas visuais
  impeditivos; congelar novas funcionalidades durante a estabilização.
- [ ] Verificar carregamento, desempenho, consumo de memória e comportamento em
  resoluções suportadas.
- [ ] Validar caminhos de assets e erros de rede/arquivo; preparar hospedagem apropriada
  para a versão web, sem depender do servidor local de desenvolvimento.
- [ ] Revisar acessibilidade, privacidade, créditos e licenças de todo o conteúdo.
- [ ] Preparar versão candidata, notas de versão, instruções de suporte e plano de
  rollback.

**Critério de saída:** nenhuma falha P0/P1 aberta; build candidata testada; instalação
ou acesso à versão publicada documentado; rollback e responsáveis definidos.

### Fase 5 — Lançamento e operação

**Prioridade:** depois do beta

- [ ] Publicar uma versão identificada e acompanhar feedback e problemas reportados.
- [ ] Priorizar correções com base em impacto e frequência, comunicando mudanças de
  regras e conteúdo.
- [ ] Planejar atualizações pequenas de equilíbrio/conteúdo com regressão automatizada.
- [ ] Só adicionar métricas de uso se houver necessidade, transparência e política de
  privacidade apropriada.

## Fora do escopo confirmado

Não há evidência de backend, contas, matchmaking ou PvP online no estado atual. Não
assumir esses recursos como parte do primeiro lançamento. Avaliar multiplayer,
monetização, publicação mobile e serviços online somente após decisão explícita de
produto, orçamento e requisitos de operação.

## Métricas e rotina de produção recomendadas

- A cada sprint: demo jogável, revisão de bugs e atualização deste roadmap.
- A cada milestone: validar os critérios de saída antes de iniciar a próxima fase.
- Em playtests: acompanhar conclusão de partida, tempo até a primeira ação válida,
  desistências e regras mal compreendidas; não usar métricas isoladas para substituir
  feedback qualitativo.
- Manter uma lista priorizada de bugs por severidade e impacto, separada do backlog de
  funcionalidades.
- Alterar escopo ou datas somente após revisar dependências, capacidade e riscos.
