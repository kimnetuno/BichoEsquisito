const Phaser = window.Phaser;

// Se o Phaser não carregar, o menu e o Duelo precisam continuar vivos:
// a cena vira uma classe vazia e só a arena fica indisponível.
const SceneBase = Phaser?.Scene ?? class {};

const FIELD_WIDTH = 1120;
const FIELD_HEIGHT = 500;

export class BattleScene extends SceneBase {
  constructor(engine, onInspectCard = null) {
    super({ key: "forest-battle" });
    this.engine = engine;
    this.onInspectCard = onInspectCard;
    this.creatureViews = new Map();
    this.orderLines = null;
    this.loadingTextures = new Set();
    this.failedTextures = new Set();
    this.baseViews = [];
    this.baseInvokerKey = "";
  }

  create() {
    this.drawLandscape();
    this.orderLines = this.add.graphics().setDepth(5);
    this.load.on("loaderror", (file) => {
      this.loadingTextures.delete(file.key);
      this.failedTextures.add(file.key);
    });
    this.load.on("filecomplete", (key) => {
      this.loadingTextures.delete(key);
    });
    this.input.on("pointerdown", (pointer) => this.handlePointerDown(pointer));
    this.events.once("shutdown", () => {
      this.creatureViews.forEach((view) => view.container.destroy());
      this.creatureViews.clear();
    });
  }

  drawLandscape() {
    // Fundo: clareira de mata MAIS CLARA (leitura fácil), mantendo papel/gravura/cordel
    this.add.rectangle(FIELD_WIDTH / 2, FIELD_HEIGHT / 2, FIELD_WIDTH, FIELD_HEIGHT, 0x6f8a5f);

    const g = this.add.graphics();
    // manchas de terra, clareira e sombra da mata (xilogravura)
    g.fillStyle(0x8ead74, 0.82);
    g.fillEllipse(FIELD_WIDTH / 2, FIELD_HEIGHT / 2, 960, 370);
    g.fillStyle(0xaac38a, 0.52);
    g.fillEllipse(FIELD_WIDTH / 2 - 40, FIELD_HEIGHT / 2 + 18, 740, 255);
    g.fillStyle(0xd2b274, 0.22);
    g.fillEllipse(FIELD_WIDTH / 2, FIELD_HEIGHT / 2 + 30, 540, 155);
    // luz suave no centro para destacar criaturas
    g.fillStyle(0xf2e8c2, 0.16);
    g.fillEllipse(FIELD_WIDTH / 2, FIELD_HEIGHT / 2, 640, 230);

    // Trilha de terra batida atravessando a clareira
    g.fillStyle(0xc39c63, 0.30);
    g.beginPath();
    g.moveTo(70, FIELD_HEIGHT / 2 + 85);
    g.lineTo(220, FIELD_HEIGHT / 2 + 30);
    g.lineTo(410, FIELD_HEIGHT / 2 + 62);
    g.lineTo(620, FIELD_HEIGHT / 2 - 5);
    g.lineTo(830, FIELD_HEIGHT / 2 + 42);
    g.lineTo(1050, FIELD_HEIGHT / 2 - 25);
    g.lineTo(1050, FIELD_HEIGHT / 2 + 25);
    g.lineTo(830, FIELD_HEIGHT / 2 + 92);
    g.lineTo(620, FIELD_HEIGHT / 2 + 45);
    g.lineTo(410, FIELD_HEIGHT / 2 + 112);
    g.lineTo(220, FIELD_HEIGHT / 2 + 80);
    g.lineTo(70, FIELD_HEIGHT / 2 + 135);
    g.closePath();
    g.fillPath();

    // Rio sinuoso com traço de gravura
    const river = this.add.graphics();
    river.lineStyle(24, 0x6aa59a, 0.38);
    river.beginPath();
    river.moveTo(FIELD_WIDTH / 2 - 70, 20);
    river.lineTo(FIELD_WIDTH / 2 + 18, 165);
    river.lineTo(FIELD_WIDTH / 2 - 28, 330);
    river.lineTo(FIELD_WIDTH / 2 + 60, 480);
    river.strokePath();
    river.lineStyle(3, 0xe7f7f1, 0.40);
    river.beginPath();
    river.moveTo(FIELD_WIDTH / 2 - 70, 20);
    river.lineTo(FIELD_WIDTH / 2 + 18, 165);
    river.lineTo(FIELD_WIDTH / 2 - 28, 330);
    river.lineTo(FIELD_WIDTH / 2 + 60, 480);
    river.strokePath();

    // Mata fechando as bordas: copas em camadas e hachuras de cordel
    const trees = this.add.graphics();
    for (let index = 0; index < 22; index += 1) {
      const x = 36 + index * 50;
      const topY = 52 + Math.sin(index * 1.7) * 22;
      const botY = FIELD_HEIGHT - 52 - Math.cos(index * 1.3) * 20;
      trees.fillStyle(0x3f6240, 0.62);
      trees.fillEllipse(x, topY, 68, 76);
      trees.fillEllipse(x, botY, 68, 76);
      trees.fillStyle(0x6d9358, 0.48);
      trees.fillEllipse(x - 8, topY - 8, 40, 44);
      trees.fillEllipse(x - 8, botY - 8, 40, 44);
      trees.lineStyle(1, 0xd7e6ad, 0.16);
      trees.strokeEllipse(x, topY, 68, 76);
      trees.strokeEllipse(x, botY, 68, 76);
    }
    // Hachura fina de papel/xilogravura sobre a clareira
    const grain = this.add.graphics();
    grain.lineStyle(1, 0x6b5a3a, 0.06);
    for (let y = 40; y < FIELD_HEIGHT - 30; y += 18) {
      grain.beginPath();
      grain.moveTo(40, y);
      grain.lineTo(FIELD_WIDTH - 40, y + 6);
      grain.strokePath();
    }
    // Faixa geométrica marajoara discreta nas bordas superior e inferior
    const band = this.add.graphics();
    for (let x = 24; x < FIELD_WIDTH - 24; x += 24) {
      band.fillStyle(0xd8bc70, 0.36);
      band.fillRect(x, 12, 10, 6);
      band.fillStyle(0xb45e47, 0.30);
      band.fillRect(x + 12, 12, 6, 6);
      band.fillStyle(0xd8bc70, 0.30);
      band.fillRect(x, FIELD_HEIGHT - 18, 10, 6);
      band.fillStyle(0xb45e47, 0.24);
      band.fillRect(x + 12, FIELD_HEIGHT - 18, 6, 6);
    }
    // moldura de madeira gravada
    this.add.rectangle(FIELD_WIDTH / 2, FIELD_HEIGHT / 2, FIELD_WIDTH - 14, FIELD_HEIGHT - 14)
      .setStrokeStyle(2, 0xecd98a, 0.62);

    this.drawInvokers();
    this.add.text(FIELD_WIDTH / 2, 28, "CLAREIRA DA BATALHA", {
      color: "#fff5d6",
      fontFamily: "Georgia, serif",
      fontSize: "12px",
      fontStyle: "bold",
      letterSpacing: 3,
      stroke: "#3a4a28",
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(6);

    this.fireflies = [];
    for (let index = 0; index < 14; index += 1) {
      const x = 90 + ((index * 197) % (FIELD_WIDTH - 180));
      const y = 55 + ((index * 131) % (FIELD_HEIGHT - 110));
      const fly = this.add.circle(x, y, 1.8, 0xffe9a0, 0.45).setDepth(4);
      this.fireflies.push({ fly, baseX: x, baseY: y, phase: index * 0.8 });
    }
  }

  drawInvokers() {
    if (!this.engine.state) return;
    const player = this.engine.state.players.player;
    const computer = this.engine.state.players.computer;
    const key = `${player.invoker.biome}:${computer.invoker.biome}`;
    if (key === this.baseInvokerKey) return;
    this.baseInvokerKey = key;
    this.baseViews.forEach((view) => view.destroy());
    this.baseViews = [];
    this.baseViews.push(this.drawBase(
      54,
      FIELD_HEIGHT / 2,
      player.invoker.emoji,
      player.invoker.name,
      0x8eb86b
    ));
    this.baseViews.push(this.drawBase(
      FIELD_WIDTH - 54,
      FIELD_HEIGHT / 2,
      computer.invoker.emoji,
      computer.invoker.name,
      0xd98968
    ));
  }

  drawBase(x, y, emoji, label, color) {
    const glow = this.add.circle(x, y, 38, color, 0.1).setStrokeStyle(2, color, 0.75);
    glow.setDepth(1);
    const icon = this.add.text(x, y - 4, emoji, { fontSize: "34px" }).setOrigin(0.5).setDepth(1);
    const name = this.add.text(x, y + 43, label, {
      color: "#fff6d8",
      fontFamily: "Arial, sans-serif",
      fontSize: "10px",
      fontStyle: "bold",
      stroke: "#243018",
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(1);
    return this.add.container(0, 0, [glow, icon, name]);
  }

  handlePointerDown(pointer) {
    const x = pointer.worldX;
    const y = pointer.worldY;
    const state = this.engine.state;
    if (!state) return;
    const nearby = [...this.creatureViews.entries()]
      .map(([uid, view]) => ({ uid, view, distance: Phaser.Math.Distance.Between(x, y, view.container.x, view.container.y) }))
      .filter((item) => item.distance <= 30)
      .sort((left, right) => left.distance - right.distance)[0];

    if (nearby) {
      this.onInspectCard?.(nearby.view.creature);
    }
    if (state.paused || state.ended) return;
    if (state.pendingTargetCardId) {
      if (nearby) this.engine.resolveTargetedCard(nearby.uid);
      return;
    }
    if (!nearby) {
      if (state.selectedCreatureId) this.engine.commandSelectedCreatureToPoint(x, y);
      return;
    }
    const { creature } = nearby.view;
    if (state.selectedAttackerId && creature.owner === "player") {
      this.engine.assignBlocker(creature.uid);
    } else if (creature.owner === "player") {
      this.engine.selectCreatureForOrder(creature.uid);
    } else if (state.selectedCreatureId) {
      this.engine.commandSelectedCreature(creature.uid);
    } else if (state.phase === "blockers") {
      this.engine.selectAttackerToBlock(creature.uid);
    }
  }

  createCreatureView(creature) {
    const container = this.add.container(creature.x, creature.y).setDepth(creature.y + 10);
    const ring = this.add.graphics();
    const body = this.add.graphics();
    const icon = this.add.text(0, -4, creature.emoji || "🐾", {
      fontSize: "24px",
      align: "center"
    }).setOrigin(0.5);
    const accessoryBadge = this.add.text(14, -14, "🌿", {
      fontSize: "12px",
      align: "center"
    }).setOrigin(0.5).setVisible(false);
    const name = this.add.text(0, 26, creature.name, {
      color: "#fff8de",
      fontFamily: "Arial, sans-serif",
      fontSize: "10px",
      fontStyle: "bold",
      stroke: "#1a2414",
      strokeThickness: 4
    }).setOrigin(0.5);
    const stats = this.add.text(0, 38, "", {
      color: "#ffe88a",
      fontFamily: "Arial, sans-serif",
      fontSize: "10px",
      fontStyle: "bold",
      stroke: "#1a2414",
      strokeThickness: 4
    }).setOrigin(0.5);
    const tappedMarker = this.add.text(0, -39, "VIRADA", {
      color: "#fff0a8",
      fontFamily: "Arial, sans-serif",
      fontSize: "8px",
      fontStyle: "bold",
      stroke: "#1a2414",
      strokeThickness: 4
    }).setOrigin(0.5);
    const health = this.add.graphics();
    container.add([ring, body, icon, accessoryBadge, name, stats, tappedMarker, health]);
    this.creatureViews.set(creature.uid, {
      container,
      ring,
      body,
      icon,
      portrait: null,
      portraitKey: null,
      accessoryBadge,
      name,
      stats,
      tappedMarker,
      health,
      creature
    });
    return this.creatureViews.get(creature.uid);
  }

  ensureCreaturePortrait(view, creature) {
    if (!creature.image) return false;
    const key = `card-art:${creature.image}`;
    if (this.failedTextures.has(key)) return false;

    if (this.textures.exists(key)) {
      if (!view.portrait || view.portraitKey !== key) {
        if (view.portrait) view.portrait.destroy();
        view.portrait = this.add.image(0, 0, key).setDisplaySize(26, 26);
        view.container.addAt(view.portrait, 2);
        view.portraitKey = key;
      }
      view.portrait.setVisible(true);
      view.portrait.setAlpha(creature.tapped ? 0.62 : 1);
      return true;
    }

    if (!this.loadingTextures.has(key)) {
      this.loadingTextures.add(key);
      this.load.image(key, creature.image);
      if (!this.load.isLoading()) this.load.start();
    }
    return false;
  }

  drawCreature(view, creature) {
    view.creature = creature;
    const isFlying = (creature.abilities || []).some((ability) => ability.kind === "flying");
    const hasReach = (creature.abilities || []).some((ability) => ability.kind === "reach");
    const isWall = creature.type === "Muralha"
      || (creature.abilities || []).some((ability) => ability.kind === "wall");
    const accessoryBonus = (creature.accessories || [])
      .reduce((total, accessory) => total + (accessory.attackBonus || 0), 0);
    const displayedAttack = creature.attack + accessoryBonus;
    const shieldTag = creature.shield > 0 ? ` +${creature.shield}🛡` : "";
    const keywordTag = isWall ? " [M]" : isFlying ? " [V]" : hasReach ? " [A]" : "";
    const hasPortrait = this.ensureCreaturePortrait(view, creature);
    view.icon.setVisible(!hasPortrait);
    view.icon.setText(creature.emoji || "🐾");
    view.accessoryBadge.setVisible(Boolean(creature.accessories?.length));
    view.stats.setText(`${displayedAttack}/${creature.currentDefense}${shieldTag}${keywordTag}`);
    view.container.setPosition(creature.x, creature.y);
    view.container.setDepth(creature.y + 10);
    const fighting = Boolean(creature.engagedWithUid);
    view.container.setAngle(creature.tapped ? 18 : fighting ? Math.sin(this.time.now / 65) * 5 : 0);
    if (fighting) {
      view.tappedMarker.setText("LUTANDO");
      view.tappedMarker.setVisible(true);
    } else if (creature.tapped) {
      view.tappedMarker.setText("VIRADA");
      view.tappedMarker.setVisible(true);
    } else if (creature.regenerationReady) {
      view.tappedMarker.setText("REGEN");
      view.tappedMarker.setVisible(true);
    } else if (creature.holdPosition) {
      view.tappedMarker.setText("POSIÇÃO");
      view.tappedMarker.setVisible(true);
    } else {
      view.tappedMarker.setVisible(false);
    }
    view.icon.setAlpha(creature.tapped ? 0.62 : 1);
    view.ring.clear();
    const isSelectedAttacker = this.engine.state.selectedAttackerId === creature.uid;
    const isSelected = this.engine.state.selectedCreatureId === creature.uid
      || this.engine.state.selectedAttackers.includes(creature.uid)
      || this.engine.state.attackers.includes(creature.uid)
      || isSelectedAttacker;
    view.ring.lineStyle(
      isSelected ? 3 : 1,
      isSelected
        ? 0xffe08a
        : creature.owner === "player" ? 0x9acb74 : 0xd98968,
      isSelected ? 1 : 0.7
    );
    view.ring.strokeCircle(0, 0, 23);

    view.body.clear();
    view.body.fillStyle(creature.owner === "player" ? 0x6f9a57 : 0xb05a48, 0.96);
    view.body.fillCircle(0, 0, 20);
    view.body.lineStyle(2.5, creature.owner === "player" ? 0xe8f4b8 : 0xf6cdb8, 0.98);
    view.body.strokeCircle(0, 0, 20);

    view.health.clear();
    const healthRatio = Math.max(0, creature.currentDefense / creature.defense);
    view.health.fillStyle(0x1a1a12, 0.96);
    view.health.fillRoundedRect(-22, -33, 44, 7, 2);
    view.health.fillStyle(healthRatio > 0.5 ? 0xa8dc62 : 0xf08a5a, 1);
    view.health.fillRoundedRect(-21, -32, 42 * healthRatio, 5, 2);
    if (creature.shield > 0) {
      view.health.lineStyle(2, 0x9ad8dc, 0.9);
      view.health.strokeCircle(0, 0, 25);
    }
  }

  playEffect(effect, details = {}) {
    const state = this.engine.state;
    // ponto do confronto (não o centro da tela)
    let impactX = FIELD_WIDTH / 2;
    let impactY = FIELD_HEIGHT / 2;
    const clash = state?.clashes?.slice(-1)[0];
    if (clash) {
      const a = this.engine.getCreature(clash.playerUid);
      const b = this.engine.getCreature(clash.computerUid);
      if (a && b) {
        impactX = (a.x + b.x) / 2;
        impactY = (a.y + b.y) / 2;
      }
    } else if (details.targetUid) {
      const target = this.engine.getCreature(details.targetUid);
      if (target) {
        impactX = target.x;
        impactY = target.y;
      }
    }

    if (effect === "impact") {
      this.cameras?.main?.shake(140, 0.003);
      const ring = this.add.circle(impactX, impactY, 14, 0xf5d477, 0.22)
        .setStrokeStyle(2, 0xf5d477, 0.9)
        .setDepth(990);
      const damage = this.add.text(impactX, impactY - 24, "-1", {
        color: "#ff6b52",
        fontFamily: "Georgia, serif",
        fontSize: "18px",
        fontStyle: "bold",
        stroke: "#2a0906",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(1000);
      this.tweens.add({
        targets: ring,
        scale: 2.4,
        alpha: 0,
        duration: 320,
        ease: "Quad.easeOut",
        onComplete: () => ring.destroy()
      });
      this.tweens.add({
        targets: damage,
        y: impactY - 64,
        alpha: 0,
        duration: 650,
        ease: "Sine.easeOut",
        onComplete: () => damage.destroy()
      });
      return;
    }

    if (effect === "spark") {
      // criatura entra com peso e poeira
      const dust = this.add.graphics().setDepth(980);
      dust.fillStyle(0xd7c39a, 0.55);
      for (let index = 0; index < 6; index += 1) {
        dust.fillCircle(impactX + (index - 2.5) * 8, impactY + 16, 3 + (index % 3));
      }
      this.tweens.add({
        targets: dust,
        y: -10,
        alpha: 0,
        duration: 420,
        ease: "Sine.easeOut",
        onComplete: () => dust.destroy()
      });
      return;
    }

    if (effect === "leaves") {
      // energia: folhas verdes subindo
      for (let index = 0; index < 6; index += 1) {
        const leaf = this.add.circle(
          impactX + (index - 2.5) * 9,
          impactY + 8,
          3,
          index % 2 ? 0x8fd16a : 0xb9e58a,
          0.85
        ).setDepth(990);
        this.tweens.add({
          targets: leaf,
          x: leaf.x + (index - 2.5) * 6,
          y: leaf.y - 46 - (index % 3) * 12,
          alpha: 0,
          duration: 520,
          ease: "Sine.easeOut",
          onComplete: () => leaf.destroy()
        });
      }
      return;
    }

    if (effect === "victory") {
      for (let index = 0; index < 14; index += 1) {
        const x = 60 + ((index * 211) % (FIELD_WIDTH - 120));
        const y = 50 + ((index * 137) % (FIELD_HEIGHT - 100));
        const fly = this.add.circle(x, y, 2.4, 0xffe9a0, 0.95).setDepth(990);
        this.tweens.add({
          targets: fly,
          y: y - 35,
          alpha: 0,
          duration: 1200 + index * 40,
          ease: "Sine.easeOut",
          onComplete: () => fly.destroy()
        });
      }
      return;
    }

    if (effect !== "spell") return;
    const target = details.targetUid ? this.engine.getCreature(details.targetUid) : null;
    const tx = target ? target.x : impactX;
    const ty = target ? target.y : impactY;
    const sourceX = details.side === "player" ? 92 : FIELD_WIDTH - 92;
    const orb = this.add.circle(sourceX, FIELD_HEIGHT / 2, 7, 0xffdf83, 0.95).setDepth(1000);
    this.tweens.add({
      targets: orb,
      x: tx,
      y: ty,
      duration: 380,
      ease: "Sine.easeIn",
      onComplete: () => {
        orb.destroy();
        // escudo azul absorvendo ou cura verde
        const isShield = target && target.shield > 0;
        const color = isShield ? 0x7fd8f5 : 0x8ee07a;
        const label = isShield ? "ESCUDO" : "+";
        const text = this.add.text(tx, ty - 26, label, {
          color: isShield ? "#a9eaff" : "#b6f29e",
          fontFamily: "Georgia, serif",
          fontSize: "14px",
          fontStyle: "bold",
          stroke: "#0e1a12",
          strokeThickness: 3
        }).setOrigin(0.5).setDepth(1000);
        const halo = this.add.circle(tx, ty, 16, color, 0.25)
          .setStrokeStyle(2, color, 0.9).setDepth(990);
        this.tweens.add({
          targets: [text, halo],
          y: "-=32",
          alpha: 0,
          duration: 520,
          ease: "Sine.easeOut",
          onComplete: () => { text.destroy(); halo.destroy(); }
        });
      }
    });
  }

  drawOrderLines(creatures) {
    if (!this.orderLines || !this.engine.state) return;
    this.orderLines.clear();
    const { selectedCreatureId, selectedAttackerId } = this.engine.state;

    creatures.forEach((creature) => {
      if (creature.tapped || creature.engagedWithUid) return;
      const isSelected = creature.uid === selectedCreatureId || creature.uid === selectedAttackerId;
      const hasCustomOrder = Boolean(creature.combatTargetUid || creature.holdPosition);
      if (!isSelected && !hasCustomOrder) return;
      if (!Number.isFinite(creature.combatTargetX) || !Number.isFinite(creature.combatTargetY)) return;

      const color = isSelected
        ? 0xffe08a
        : creature.owner === "player" ? 0x9acb74 : 0xd98968;
      this.orderLines.lineStyle(isSelected ? 2.5 : 1.5, color, isSelected ? 0.85 : 0.45);
      this.orderLines.beginPath();
      this.orderLines.moveTo(creature.x, creature.y);
      this.orderLines.lineTo(creature.combatTargetX, creature.combatTargetY);
      this.orderLines.strokePath();
      this.orderLines.strokeCircle(creature.combatTargetX, creature.combatTargetY, isSelected ? 7 : 5);
    });
  }

  update() {
    this.engine.tick(this.game.loop.delta);
    if (!this.engine.state) return;
    this.drawInvokers();
    const creatures = Object.values(this.engine.state.players)
      .flatMap((player) => player.creatures);
    const alive = new Set(creatures.map((creature) => creature.uid));

    this.creatureViews.forEach((view, uid) => {
      if (!alive.has(uid)) {
        view.container.destroy();
        this.creatureViews.delete(uid);
      }
    });

    this.drawOrderLines(creatures);
    const reduced = typeof document !== "undefined"
      && document.body.classList.contains("reduce-effects");
    if (this.fireflies) {
      const t = this.time.now / 1000;
      this.fireflies.forEach(({ fly, baseX, baseY, phase }) => {
        fly.setVisible(!reduced);
        if (reduced) return;
        fly.x = baseX + Math.sin(t * 0.6 + phase) * 12;
        fly.y = baseY + Math.cos(t * 0.5 + phase) * 9;
        fly.setAlpha(0.25 + (Math.sin(t * 1.8 + phase) + 1) * 0.22);
      });
    }
    creatures.forEach((creature) => {
      const view = this.creatureViews.get(creature.uid) || this.createCreatureView(creature);
      this.drawCreature(view, creature);
      // vida baixa pulsando
      const low = !reduced && creature.currentDefense / creature.defense <= 0.3;
      view.ring.setAlpha(low ? 0.55 + (Math.sin(this.time.now / 160) + 1) * 0.22 : 1);
    });
  }
}
