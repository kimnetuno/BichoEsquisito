# Protetores da Floresta

Jogo de estratégia em navegador inspirado na fauna, nos biomas e nas lendas brasileiras, com regras e ritmo híbrido de turnos + combate em tempo real inspirados em *Magic: The Gathering* (PS1).

> **Estado atual:** protótipo jogável local em desenvolvimento (ver [ROADMAP.md](ROADMAP.md)).

## Requisitos

* **Node.js** (com `npm` e suporte ao runner `node --test`; validado em Node v26.13.0 / npm 11.20.0).
* **Navegador moderno** com suporte a ES Modules e Canvas/WebGL (para o Phaser).

## Instalação e comandos

Após clonar o repositório:

```bash
npm ci
```

* **Iniciar o jogo localmente:**
  ```bash
  npm start
  ```
  O servidor sobe em `http://127.0.0.1:8000/` (é possível alterar a porta via variável de ambiente `PORT`). No Windows, também é possível abrir diretamente pelo script [iniciar-jogo.bat](iniciar-jogo.bat).
* **Executar a suíte de testes:**
  ```bash
  npm test
  ```

## Estrutura do projeto

```text
.
├── index.html               # Tela inicial, HUD da partida, mão e histórico
├── servidor.js              # Servidor HTTP local para desenvolvimento
├── iniciar-jogo.bat         # Atalho de inicialização no Windows
├── package.json             # Dependências e scripts (start, test)
├── package-lock.json        # Versões exatas para instalação com npm ci
├── ROADMAP.md               # Plano de fases e critérios de entrega
├── css/
│   └── style.css            # Estilos da interface e das cartas na mão
├── imagens/                 # Ilustrações das cartas (.webp/.png)
├── js/
│   ├── main.js              # Controlador da UI DOM e integração com o Phaser
│   ├── battleScene.js       # Cena Phaser (arena, movimento, linhas de ordem, retratos)
│   ├── gameEngine.js        # Motor principal da partida (turnos + tempo real)
│   ├── energy.js            # Cálculo e gasto de Energia por bioma e genérica
│   ├── cards.js             # Catálogo normalizado, validador e baralho inicial
│   ├── realtimeEngine.js    # Protótipo alternativo 100% em tempo real
│   └── worldMap.js          # Rascunho técnico do mapa de campanha por biomas
└── tests/
    ├── gameEngine.test.js   # Testes do motor principal, catálogo e mapa
    └── realtimeEngine.test.js
```

## Como adicionar novos bichos e cartas

1. Salve a ilustração opcional em `imagens/` (preferencialmente `.webp`).
2. Adicione o registro no array `RAW_CARD_DATA` em `js/cards.js`:
   ```js
   {
     id: "capivara",
     name: "Capivara",
     scientificName: "Hydrochoerus hydrochaeris",
     group: "aves-mamiferos",
     guide: "caipora",
     visualScale: "Visível a olho nu",
     biomes: ["pantanal", "cerrado"],
     cost: { generic: 1, pantanal: 1 },
     type: "Criatura",
     attack: 2,
     defense: 4,
     abilities: [{ trigger: "block", kind: "bonusDefense", value: 1 }],
     description: "Calma nas águas: recebe +1 de defesa quando bloqueia.",
     image: "imagens/capivara.webp",
     emoji: "🦫"
   }
   ```
3. `normalizeCard` preenche automaticamente custos zerados e padrões opcionais, e `validateCardCatalog` verifica na carga do módulo se não há `id` duplicado, bioma inválido ou custo incompatível.
4. Execute `npm test` para confirmar que o catálogo e o baralho continuam válidos.

## Fluxo de trabalho Git

* **Branch estável:** `main` (atualmente `master` neste repositório até a renomeação/migração pós-estabilização; o histórico legado está preservado em `recovery/history-before-2026-12-01`).
* **Branches de tarefa:** criar branches curtas por entrega a partir da branch estável (ex.: `feat/novos-bichos-pantanal`, `fix/ia-bloqueio`).
* **Revisão antes de integrar:** rodar `npm test` e validar a partida no navegador antes de fazer merge para a branch estável.
* **Releases:** marcar versões entregáveis com tags semânticas (ex.: `v0.1.0-vertical-slice`).
* **Controle de versão:** `node_modules/` não deve ser versionado (ignorado via `.gitignore`); manter `package-lock.json` atualizado para garantir `npm ci` reproduzível.

## Política de conteúdo e dependências

* **Bibliotecas de terceiros:** manter dependências mínimas e sempre com licença permissiva compatível (ex.: MIT, Apache-2.0, BSD). Atualmente o projeto depende apenas de `phaser` (`^3.90.0`, licença MIT, com dependência transitiva `eventemitter3`, também MIT), instalado via `package-lock.json` sem copiar código de terceiros manualmente para o repositório.
* **Arte e áudio:** todo arquivo adicionado em `imagens/` ou futuro diretório de áudio deve ter **autoria própria** ou **licença explícita compatível** (como CC0, CC-BY com atribuição documentada ou autorização formal). Não incluir assets de terceiros sem procedência e licença verificáveis; registrar créditos/fontes junto aos releases.
* **Fontes tipográficas:** a interface atual utiliza apenas fontes padrão do sistema (`Georgia`, `Times New Roman`, `Arial`, `Helvetica`). Caso fontes customizadas sejam adicionadas futuramente, utilizar apenas fontes livres (ex.: SIL Open Font License) servidas localmente com atribuição registrada.
* **Dados biológicos e culturais:** nomes científicos, biomas e elementos do folclore são referências culturais/educativas; atributos de combate são ficcionais de jogo (conforme aviso exibido na interface).
