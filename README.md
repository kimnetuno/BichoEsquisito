# Bicho Esquisito

**Jogar agora:** https://muse.ai/s/bicho-esquisito-cxs6xb8xwb7dxxw/U_5LGzxLdHSghqr3S6KmCh7zuJqoPXcjRj6zycrYP_g

Bicho Esquisito é um jogo de estratégia em navegador inspirado na fauna, nos biomas e nas lendas brasileiras, com regras e ritmo híbrido de turnos + combate em tempo real inspirados em *Magic: The Gathering* (PS1).

> **Estado atual:** protótipo jogável no navegador, com abertura integrada (vinheta da Nózis Cia + cinematic narrado com legenda), Batalha clássica, modo Duelo com montador de deck, Arquivo da Floresta com as 200 cartas ilustradas e suíte com 89/89 testes passando (`npm test`). Ver [ROADMAP.md](ROADMAP.md).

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
* **Gerar os arquivos estáticos para publicar:**
  ```bash
  npm run build:pages
  ```
  O resultado fica em `dist/` (ignorado pelo Git). O build inclui o Phaser necessário
  para a página sem versionar `node_modules/`.

## Estrutura do projeto

```text
.
├── index.html               # Tela inicial, coleção de cartas e HUD da partida
├── servidor.js              # Servidor HTTP local para desenvolvimento
├── iniciar-jogo.bat         # Atalho de inicialização no Windows
├── package.json             # Dependências e scripts (start, test)
├── package-lock.json        # Versões exatas para instalação com npm ci
├── ROADMAP.md               # Plano de fases e critérios de entrega
├── css/
│   └── style.css            # Estilos da interface, cartas na mão e coleção
├── imagens/                 # Ilustrações das cartas (.webp/.png)
├── video/                   # Vinheta da Nózis Cia e cinematic de abertura
├── js/
│   ├── main.js              # Controlador da UI DOM e integração com o Phaser
│   ├── battleScene.js       # Cena Phaser (arena, movimento, linhas de ordem, retratos)
│   ├── gameEngine.js        # Motor principal da partida (turnos + tempo real)
│   ├── energy.js            # Cálculo e gasto de Energia por bioma e genérica
│   ├── cards.js             # Catálogo normalizado, validador e baralho inicial
│   ├── deck.js              # Baralhos prontos e regras do montador de deck
│   ├── realtimeEngine.js    # Protótipo alternativo 100% em tempo real
│   └── worldMap.js          # Rascunho técnico do mapa de campanha por biomas
└── tests/
    ├── gameEngine.test.js   # Testes do motor principal, catálogo e mapa
    └── realtimeEngine.test.js
```

## Como adicionar novos bichos e cartas

1. Salve a ilustração opcional em `imagens/` (preferencialmente `.webp`).
2. Adicione uma carta ao catálogo em `js/cards.js` e identifique seus biomas. As cores
   são referências visuais dos biomas; Pampa usa uma mistura das cinco cores:
   ```js
   {
     id: "criatura-exemplo",
     name: "Criatura-exemplo",
     group: "aves-mamiferos",
     biomes: ["amazonia"],
     cost: { generic: 1, amazonia: 1 },
     type: "Criatura",
     attack: 2,
     defense: 4,
     abilities: [{ trigger: "block", kind: "bonusDefense", value: 1 }],
     description: "Exemplo: recebe +1 de defesa quando bloqueia.",
     image: "",
     emoji: "✦"
   }
   ```
3. `normalizeCard` preenche automaticamente custos zerados e padrões opcionais, e
   `validateCardCatalog` verifica na carga do módulo se não há `id` duplicado, bioma
   ou custo inválido.
4. Execute `npm test` para confirmar que o catálogo e o baralho continuam válidos.

O catálogo tem 200 cartas únicas. A referência cromática é branca para Mata Atlântica,
azul para Pantanal, preta para Caatinga, vermelha para Cerrado, verde para Amazônia e
multicor para Pampa. Ela é apenas visual; os custos de Energia continuam definidos por
bioma, e Energia Natural continua sendo o custo genérico. A coleção pode ser explorada
pela tela inicial, com busca por nome, espécie ou texto e filtros por tipo e bioma.
O baralho inicial permanece com 41 cartas. No modo Duelo há um montador de deck
com busca, filtros, limite de cópias e curva de custo, além de 7 baralhos prontos
de 40 cartas, um por invocador, salvos no navegador.

A partida inclui feedback visual e sonoro para compra, invocação, dano, bloqueio,
fenômenos e fim da batalha. O botão **Efeitos: completos** alterna o modo reduzido,
desativa as animações extras e restaura a preferência no navegador.

## Fluxo de trabalho Git

* **Branch estável:** `main`.
* **Branches de tarefa:** criar branches curtas por entrega a partir da branch estável (ex.: `feat/novos-bichos-pantanal`, `fix/ia-bloqueio`).
* **Revisão antes de integrar:** abrir pull request para `main`; a ação de CI executa `npm ci`, `npm test` e valida o build estático.
* **Releases:** marcar versões entregáveis com tags semânticas (ex.: `v0.1.0-vertical-slice`).
* **Controle de versão:** `node_modules/` não deve ser versionado (ignorado via `.gitignore`); manter `package-lock.json` atualizado para garantir `npm ci` reproduzível.

## Publicação de playtest

O workflow `.github/workflows/pages.yml` publica automaticamente a versão web no
GitHub Pages após cada atualização de `main`. O URL fica disponível na aba
**Settings → Pages** e na execução concluída do workflow **Deploy playtest to GitHub
Pages**. Pull requests e branches de tarefa são validados pelo workflow de CI, mas
não alteram a versão pública de teste.

## Política de conteúdo e dependências

* **Bibliotecas de terceiros:** manter dependências mínimas e sempre com licença permissiva compatível (ex.: MIT, Apache-2.0, BSD). Atualmente o projeto depende apenas de `phaser` (`^3.90.0`, licença MIT, com dependência transitiva `eventemitter3`, também MIT), instalado via `package-lock.json` sem copiar código de terceiros manualmente para o repositório.
* **Arte e áudio:** todo arquivo adicionado em `imagens/` ou futuro diretório de áudio deve ter **autoria própria** ou **licença explícita compatível** (como CC0, CC-BY com atribuição documentada ou autorização formal). Não incluir assets de terceiros sem procedência e licença verificáveis; registrar créditos/fontes junto aos releases.
* **Fontes tipográficas:** a interface atual utiliza apenas fontes padrão do sistema (`Georgia`, `Times New Roman`, `Arial`, `Helvetica`). Caso fontes customizadas sejam adicionadas futuramente, utilizar apenas fontes livres (ex.: SIL Open Font License) servidas localmente com atribuição registrada.
* **Dados biológicos e culturais:** nomes científicos, biomas e elementos do folclore são referências culturais/educativas; atributos de combate são ficcionais de jogo (conforme aviso exibido na interface).
