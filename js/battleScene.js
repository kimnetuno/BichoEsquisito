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
    this.add.rectangle(FIELD_WIDTH / 2, FIELD_HEIGHT / 2, FIELD_WIDTH, FIELD_HEIGHT, 0x182b20);
    this.add.rectangle(FIELD_WIDTH / 2, FIELD_HEIGHT / 2, FIELD_WIDTH - 26, FIELD_HEIGHT - 26)
      .setStrokeStyle(2, 0xcbb46f, 0.65);

    const scenery = this.add.graphics();
    scenery.fillStyle(0x243b2a, 0.9);
    for (let index = 0; index < 17; index += 1) {
      const x = 70 + index * 62;
      const y = index % 2 === 0 ? 72 : FIELD_HEIGHT - 72;
      scenery.fillEllipse(x, y, 34, 20);
      scenery.fillCircle(x - 9, y + 3, 10);
      scenery.fillCircle(x + 10, y - 3, 9);
    }

    scenery.lineStyle(2, 0x64784d, 0.35);
    scenery.beginPath();
    scenery.moveTo(60, FIELD_HEIGHT / 2 + 95);
    scenery.lineTo(220, FIELD_HEIGHT / 2 + 45);
    scenery.lineTo(400, FIELD_HEIGHT / 2 + 70);
    scenery.lineTo(620, FIELD_HEIGHT / 2 + 15);
    scenery.lineTo(810, FIELD_HEIGHT / 2 + 55);
    scenery.lineTo(1060, FIELD_HEIGHT / 2 + 5);
    scenery.strokePath();

    const river = this.add.graphics();
    river.lineStyle(20, 0x355d50, 0.42);
    river.beginPath();
    river.moveTo(FIELD_WIDTH / 2 - 60, 35);
    river.lineTo(FIELD_WIDTH / 2 + 18, 170);
    river.lineTo(FIELD_WIDTH / 2 - 28, 330);
    river.lineTo(FIELD_WIDTH / 2 + 55, 465);
    river.strokePath();
    river.lineStyle(3, 0x8db0a0, 0.25);
    river.beginPath();
    river.moveTo(FIELD_WIDTH / 2 - 60, 35);
    river.lineTo(FIELD_WIDTH / 2 + 18, 170);
    river.lineTo(FIELD_WIDTH / 2 - 28, 330);
    river.lineTo(FIELD_WIDTH / 2 + 55, 465);
    river.strokePath();

    this.drawInvokers();
    this.add.text(FIELD_WIDTH / 2, 28, "CAMPO DA FLORESTA", {
      color: "#d9c982",
      fontFamily: "Arial, sans-serif",
      fontSize: "13px",
      fontStyle: "bold",
      letterSpacing: 2
    }).setOrigin(0.5);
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
      color: "#e7dfc3",
      fontFamily: "Arial, sans-serif",
      fontSize: "9px",
      fontStyle: "bold"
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
      color: "#f4edcf",
      fontFamily: "Arial, sans-serif",
      fontSize: "9px",
      fontStyle: "bold",
      stroke: "#101810",
      strokeThickness: 3
    }).setOrigin(0.5);
    const stats = this.add.text(0, 37, "", {
      color: "#d9c982",
      fontFamily: "Arial, sans-serif",
      fontSize: "9px",
      fontStyle: "bold",
      stroke: "#101810",
      strokeThickness: 3
    }).setOrigin(0.5);
    const tappedMarker = this.add.text(0, -39, "VIRADA", {
      color: "#f1d98f",
      fontFamily: "Arial, sans-serif",
      fontSize: "8px",
      fontStyle: "bold",
      stroke: "#101810",
      strokeThickness: 3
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
    view.body.fillStyle(creature.owner === "player" ? 0x6a9d55 : 0xa45543, 0.92);
    view.body.fillCircle(0, 0, 20);
    view.body.lineStyle(2, creature.owner === "player" ? 0xc7e097 : 0xf0b39b, 0.9);
    view.body.strokeCircle(0, 0, 20);

    view.health.clear();
    const healthRatio = Math.max(0, creature.currentDefense / creature.defense);
    view.health.fillStyle(0x111811, 0.9);
    view.health.fillRoundedRect(-21, -32, 42, 5, 2);
    view.health.fillStyle(healthRatio > 0.5 ? 0x9fca68 : 0xe08b5f, 1);
    view.health.fillRoundedRect(-20, -31, 40 * healthRatio, 3, 1);
    if (creature.shield > 0) {
      view.health.lineStyle(2, 0x9ad8dc, 0.9);
      view.health.strokeCircle(0, 0, 25);
    }
  }

  playEffect(effect, details = {}) {
    if (effect === "impact") {
      this.cameras?.main?.shake(180, 0.004);
      const ring = this.add.circle(FIELD_WIDTH / 2, FIELD_HEIGHT / 2, 16, 0xf5d477, 0.25)
        .setStrokeStyle(2, 0xf5d477, 0.9)
        .setDepth(990);
      this.tweens.add({
        targets: ring,
        scale: 3.2,
        alpha: 0,
        duration: 360,
        ease: "Quad.easeOut",
        onComplete: () => ring.destroy()
      });
      return;
    }

    if (effect === "spark" || effect === "leaves") {
      const color = effect === "spark" ? 0xf5d477 : 0x91b869;
      for (let index = 0; index < 8; index += 1) {
        const angle = (Math.PI * 2 * index) / 8;
        const particle = this.add.circle(FIELD_WIDTH / 2, FIELD_HEIGHT / 2, 4, color, 0.9).setDepth(990);
        this.tweens.add({
          targets: particle,
          x: FIELD_WIDTH / 2 + Math.cos(angle) * 55,
          y: FIELD_HEIGHT / 2 + Math.sin(angle) * 35,
          alpha: 0,
          duration: 380,
          ease: "Sine.easeOut",
          onComplete: () => particle.destroy()
        });
      }
      return;
    }

    if (effect !== "spell" || !details.targetUid) return;
    const target = this.engine.getCreature(details.targetUid);
    if (!target) return;

    const sourceX = details.side === "player" ? 92 : FIELD_WIDTH - 92;
    const orb = this.add.circle(sourceX, FIELD_HEIGHT / 2, 8, 0xffdf83, 1).setDepth(1000);
    this.tweens.add({
      targets: orb,
      x: target.x,
      y: target.y,
      duration: 450,
      ease: "Sine.easeIn",
      onComplete: () => orb.destroy()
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
    creatures.forEach((creature) => {
      const view = this.creatureViews.get(creature.uid) || this.createCreatureView(creature);
      this.drawCreature(view, creature);
    });
  }
}
