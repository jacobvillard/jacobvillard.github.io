/** A material contribution used to derive the cauldron's liquid colour and fill. */
export interface LiquidMix {
  Water?: number;
  Milk?: number;
  Honey?: number;
}

/** Optional display preferences for a liquid renderer. */
export interface LiquidRendererOptions {
  reducedMotion?: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  age: number;
  lifetime: number;
  radius: number;
}

interface Colour {
  red: number;
  green: number;
  blue: number;
}

const WATER: Colour = { red: 0.255 * 255, green: 0.412 * 255, blue: 0.882 * 255 };
const MILK: Colour = { red: 0.557 * 255, green: 0.557 * 255, blue: 0.557 * 255 };
const HONEY: Colour = { red: 255, green: 0.113 * 255, blue: 0 };
const EMPTY_COLOUR: Colour = { red: 93, green: 242, blue: 162 };
const FIXED_STEP = 1 / 120;
const MAX_FRAME_TIME = 1 / 20;
const WAVE_COLUMNS = 48;
const MAX_WOBBLE = 0.03;
const WOBBLE_LIMIT = 0.05;
const WOBBLE_SPEED = 1;
const WOBBLE_RECOVERY = 1;

/**
 * Renders a restrained, animated cauldron cross-section onto a canvas.
 *
 * Wobble values mirror Wobble.cs: MaxWobble = 0.03, WobbleSpeed = 1 and
 * Recovery = 1; its decaying impulse is displayed through a sine wave.
 * Fill mirrors the cauldron shader: _Fill = lerp(0.525, 0.585, clamp01(total)).
 */
export class LiquidRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D | null;
  private readonly reducedMotion: boolean;
  private readonly waveHeights = new Float32Array(WAVE_COLUMNS);
  private readonly waveVelocities = new Float32Array(WAVE_COLUMNS);
  private readonly leftDeltas = new Float32Array(WAVE_COLUMNS);
  private readonly rightDeltas = new Float32Array(WAVE_COLUMNS);
  private readonly bubbles = LiquidRenderer.createParticles(64);
  private readonly droplets = LiquidRenderer.createParticles(32);
  private readonly steamPuffs = LiquidRenderer.createParticles(24);
  private width = 0;
  private height = 0;
  private pixelRatio = 1;
  private currentFill = 0;
  private targetFill = 0;
  private currentColour: Colour = { ...EMPTY_COLOUR };
  private mixColour: Colour = { ...EMPTY_COLOUR };
  private potionColour: Colour | null = null;
  private boiling = false;
  private running = false;
  private animationFrame = 0;
  private previousTime = 0;
  private accumulator = 0;
  private elapsedTime = 0;
  private wobbleImpulse = 0;
  private bubbleTimer = 0;
  private steamTimer = 0;

  /** Creates a renderer for the supplied canvas. */
  public constructor(canvas: HTMLCanvasElement, options: LiquidRendererOptions = {}) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.reducedMotion = options.reducedMotion === true;
    this.resize();
  }

  /** Updates the target liquid level and amount-weighted material colour. */
  public setMix(mix: LiquidMix): void {
    const water = LiquidRenderer.validAmount(mix.Water);
    const milk = LiquidRenderer.validAmount(mix.Milk);
    const honey = LiquidRenderer.validAmount(mix.Honey);
    const total = water + milk + honey;
    this.targetFill = LiquidRenderer.clamp01(total);
    if (total > 0) {
      this.mixColour = {
        red: (WATER.red * water + MILK.red * milk + HONEY.red * honey) / total,
        green: (WATER.green * water + MILK.green * milk + HONEY.green * honey) / total,
        blue: (WATER.blue * water + MILK.blue * milk + HONEY.blue * honey) / total,
      };
    }
    if (this.reducedMotion) {
      this.currentFill = this.targetFill;
      this.currentColour = this.targetColour();
      this.draw();
    }
  }

  /** Enables or disables boiling particles and the small fire below the pot. */
  public setBoiling(boiling: boolean): void {
    this.boiling = boiling;
    if (this.reducedMotion) {
      this.draw();
    }
  }

  /** Adds a local wave impulse and a few gravity-driven splash droplets. */
  public splash(x01: number, strength = 1): void {
    if (this.targetFill <= 0) {
      return;
    }
    const clampedX = LiquidRenderer.clamp01(x01);
    const clampedStrength = Math.max(0, Math.min(2, strength));
    const center = Math.round(clampedX * (WAVE_COLUMNS - 1));
    const impulse = -0.9 * clampedStrength;
    for (let index = -3; index <= 3; index += 1) {
      const column = center + index;
      if (column >= 0 && column < WAVE_COLUMNS) {
        this.waveVelocities[column] += impulse * (1 - Math.abs(index) / 4);
      }
    }
    // Wobble.cs limits a single contribution to MaxWobble, then clamps total to ±0.05.
    const addition = Math.min(MAX_WOBBLE, clampedStrength * 0.018) * (clampedX - 0.5) * 2;
    this.wobbleImpulse = Math.max(-WOBBLE_LIMIT, Math.min(WOBBLE_LIMIT, this.wobbleImpulse + addition));
    if (!this.reducedMotion) {
      this.spawnDroplets(clampedX, clampedStrength);
    }
    this.draw();
  }

  /** Applies a brewed-potion tint, or returns to the current material mixture. */
  public setPotionColour(rgb: [number, number, number] | null): void {
    this.potionColour =
      rgb === null
        ? null
        : {
            red: LiquidRenderer.clampChannel(rgb[0]),
            green: LiquidRenderer.clampChannel(rgb[1]),
            blue: LiquidRenderer.clampChannel(rgb[2]),
          };
    if (this.reducedMotion) {
      this.currentColour = this.targetColour();
      this.draw();
    }
  }

  /** Synchronizes the canvas backing store with its CSS dimensions and redraws. */
  public resize(): void {
    const bounds = this.canvas.getBoundingClientRect();
    this.width = Math.max(0, bounds.width);
    this.height = Math.max(0, bounds.height);
    this.pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    const backingWidth = Math.round(this.width * this.pixelRatio);
    const backingHeight = Math.round(this.height * this.pixelRatio);
    if (this.canvas.width !== backingWidth || this.canvas.height !== backingHeight) {
      this.canvas.width = backingWidth;
      this.canvas.height = backingHeight;
    }
    this.draw();
  }

  /** Starts or stops the requestAnimationFrame loop. */
  public setRunning(running: boolean): void {
    if (this.reducedMotion) {
      this.running = false;
      this.draw();
      return;
    }
    if (running === this.running) {
      return;
    }
    this.running = running;
    if (running) {
      this.previousTime = performance.now();
      this.animationFrame = requestAnimationFrame(this.frame);
      return;
    }
    cancelAnimationFrame(this.animationFrame);
    this.animationFrame = 0;
  }

  /** Stops rendering and releases all retained particle activity. */
  public destroy(): void {
    this.setRunning(false);
    this.clearParticles(this.bubbles);
    this.clearParticles(this.droplets);
    this.clearParticles(this.steamPuffs);
  }

  private readonly frame = (time: number): void => {
    if (!this.running) {
      return;
    }
    const deltaTime = Math.min(MAX_FRAME_TIME, Math.max(0, (time - this.previousTime) / 1000));
    this.previousTime = time;
    this.update(deltaTime);
    this.draw();
    this.animationFrame = requestAnimationFrame(this.frame);
  };

  private update(deltaTime: number): void {
    this.elapsedTime += deltaTime;
    this.accumulator += deltaTime;
    const ease = 1 - Math.exp(-deltaTime / 0.4);
    this.currentFill += (this.targetFill - this.currentFill) * ease;
    const targetColour = this.targetColour();
    this.currentColour.red += (targetColour.red - this.currentColour.red) * ease;
    this.currentColour.green += (targetColour.green - this.currentColour.green) * ease;
    this.currentColour.blue += (targetColour.blue - this.currentColour.blue) * ease;
    this.wobbleImpulse += (0 - this.wobbleImpulse) * Math.min(1, deltaTime * WOBBLE_RECOVERY);
    while (this.accumulator >= FIXED_STEP) {
      this.stepWaves();
      this.accumulator -= FIXED_STEP;
    }
    this.updateParticles(this.droplets, deltaTime, 260);
    if (this.boiling && this.currentFill > 0.01) {
      this.spawnBoilingParticles(deltaTime);
      this.updateParticles(this.bubbles, deltaTime, 0);
      this.updateParticles(this.steamPuffs, deltaTime, -12);
    }
  }

  private stepWaves(): void {
    for (let index = 0; index < WAVE_COLUMNS; index += 1) {
      const acceleration = -0.02 * this.waveHeights[index] - 0.025 * this.waveVelocities[index];
      this.waveVelocities[index] += acceleration;
      this.waveHeights[index] += this.waveVelocities[index];
    }
    for (let pass = 0; pass < 4; pass += 1) {
      for (let index = 0; index < WAVE_COLUMNS; index += 1) {
        this.leftDeltas[index] = index > 0 ? 0.25 * (this.waveHeights[index] - this.waveHeights[index - 1]) : 0;
        this.rightDeltas[index] = index < WAVE_COLUMNS - 1 ? 0.25 * (this.waveHeights[index] - this.waveHeights[index + 1]) : 0;
      }
      for (let index = 0; index < WAVE_COLUMNS; index += 1) {
        if (index > 0) {
          this.waveVelocities[index - 1] += this.leftDeltas[index];
        }
        if (index < WAVE_COLUMNS - 1) {
          this.waveVelocities[index + 1] += this.rightDeltas[index];
        }
      }
    }
  }

  private draw(): void {
    const context = this.context;
    if (context === null || this.width <= 0 || this.height <= 0) {
      return;
    }
    context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    context.clearRect(0, 0, this.width, this.height);
    context.fillStyle = "rgb(10, 11, 10)";
    context.fillRect(0, 0, this.width, this.height);
    const bowl = this.bowlGeometry();
    this.drawLegs(context, bowl);
    if (this.boiling && this.currentFill > 0.01) {
      this.drawFlames(context, bowl);
    }
    this.drawBowl(context, bowl);
    if (this.currentFill > 0.01) {
      this.drawLiquid(context, bowl);
      this.drawDroplets(context, bowl);
      if (this.boiling) {
        this.drawBubbles(context, bowl);
        this.drawSteam(context, bowl);
      }
    }
  }

  private bowlGeometry(): { left: number; right: number; rim: number; bottom: number; center: number; width: number } {
    const width = Math.min(this.width * 0.72, this.height * 1.08);
    const center = this.width / 2;
    const rim = this.height * 0.27;
    const bottom = Math.min(this.height * 0.8, rim + width * 0.58);
    return { left: center - width / 2, right: center + width / 2, rim, bottom, center, width };
  }

  private drawBowl(
    context: CanvasRenderingContext2D,
    bowl: { left: number; right: number; rim: number; bottom: number; center: number; width: number },
  ): void {
    this.traceBowl(context, bowl);
    context.fillStyle = "rgb(17, 19, 17)";
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = "rgba(233, 235, 230, 0.25)";
    context.stroke();
  }

  private drawLiquid(
    context: CanvasRenderingContext2D,
    bowl: { left: number; right: number; rim: number; bottom: number; center: number; width: number },
  ): void {
    const interiorHeight = bowl.bottom - bowl.rim;
    const surfaceY = bowl.bottom - interiorHeight * (0.2 + this.currentFill * 0.48);
    const wobble = this.wobbleImpulse * Math.sin(2 * Math.PI * WOBBLE_SPEED * this.elapsedTime) * bowl.width * 0.2;
    context.save();
    this.traceBowl(context, bowl);
    context.clip();
    context.beginPath();
    context.moveTo(bowl.left, surfaceY + wobble);
    for (let index = 0; index < WAVE_COLUMNS; index += 1) {
      const progress = index / (WAVE_COLUMNS - 1);
      const x = bowl.left + progress * bowl.width;
      const y = surfaceY + this.waveHeights[index] + wobble * (progress * 2 - 1);
      context.lineTo(x, y);
    }
    context.lineTo(bowl.right, bowl.bottom + 2);
    context.lineTo(bowl.left, bowl.bottom + 2);
    context.closePath();
    context.fillStyle = LiquidRenderer.colourString(this.currentColour, 1);
    context.fill();
    context.beginPath();
    for (let index = 0; index < WAVE_COLUMNS; index += 1) {
      const progress = index / (WAVE_COLUMNS - 1);
      const x = bowl.left + progress * bowl.width;
      const y = surfaceY + this.waveHeights[index] + wobble * (progress * 2 - 1);
      if (index === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.strokeStyle = LiquidRenderer.colourString(this.lightenedColour(0.2), 0.82);
    context.lineWidth = 1;
    context.stroke();
    context.restore();
  }

  private drawLegs(
    context: CanvasRenderingContext2D,
    bowl: { left: number; right: number; rim: number; bottom: number; center: number; width: number },
  ): void {
    const legY = bowl.bottom + Math.min(28, bowl.width * 0.1);
    context.beginPath();
    context.moveTo(bowl.left + bowl.width * 0.2, bowl.bottom - 2);
    context.lineTo(bowl.left + bowl.width * 0.13, legY);
    context.moveTo(bowl.right - bowl.width * 0.2, bowl.bottom - 2);
    context.lineTo(bowl.right - bowl.width * 0.13, legY);
    context.moveTo(bowl.center, bowl.bottom);
    context.lineTo(bowl.center, legY + 2);
    context.lineWidth = 2;
    context.strokeStyle = "rgba(233, 235, 230, 0.25)";
    context.stroke();
  }

  private drawFlames(
    context: CanvasRenderingContext2D,
    bowl: { left: number; right: number; rim: number; bottom: number; center: number; width: number },
  ): void {
    const baseY = bowl.bottom + Math.min(18, bowl.width * 0.07);
    for (let index = -1; index <= 1; index += 1) {
      const flicker = this.reducedMotion ? 0 : Math.sin(this.elapsedTime * 8 + index * 2) * 3;
      const x = bowl.center + index * bowl.width * 0.12;
      context.beginPath();
      context.moveTo(x - 5, baseY);
      context.lineTo(x + 5, baseY);
      context.lineTo(x, baseY - 10 - flicker);
      context.closePath();
      context.fillStyle = "rgba(242, 184, 75, 0.78)";
      context.fill();
    }
  }

  private drawDroplets(
    context: CanvasRenderingContext2D,
    bowl: { left: number; right: number; rim: number; bottom: number; center: number; width: number },
  ): void {
    context.fillStyle = LiquidRenderer.colourString(this.currentColour, 0.9);
    for (const droplet of this.droplets) {
      if (droplet.active) {
        context.beginPath();
        context.arc(droplet.x, droplet.y, droplet.radius, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  private drawBubbles(
    context: CanvasRenderingContext2D,
    bowl: { left: number; right: number; rim: number; bottom: number; center: number; width: number },
  ): void {
    if (this.reducedMotion) {
      for (let index = 0; index < 3; index += 1) {
        context.beginPath();
        context.arc(bowl.center + (index - 1) * 14, bowl.bottom - 18 - index * 8, 2 + index * 0.5, 0, Math.PI * 2);
        context.strokeStyle = LiquidRenderer.colourString(this.lightenedColour(0.28), 0.72);
        context.lineWidth = 1;
        context.stroke();
      }
      return;
    }
    context.strokeStyle = LiquidRenderer.colourString(this.lightenedColour(0.28), 0.72);
    context.lineWidth = 1;
    for (const bubble of this.bubbles) {
      if (bubble.active) {
        context.beginPath();
        context.arc(bubble.x, bubble.y, bubble.radius, 0, Math.PI * 2);
        context.stroke();
      }
    }
  }

  private drawSteam(
    context: CanvasRenderingContext2D,
    bowl: { left: number; right: number; rim: number; bottom: number; center: number; width: number },
  ): void {
    for (const puff of this.steamPuffs) {
      if (puff.active) {
        const alpha = (1 - puff.age / puff.lifetime) * 0.16;
        context.fillStyle = LiquidRenderer.colourString(this.lightenedColour(0.35), alpha);
        context.beginPath();
        context.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  private traceBowl(
    context: CanvasRenderingContext2D,
    bowl: { left: number; right: number; rim: number; bottom: number; center: number; width: number },
  ): void {
    const shoulder = bowl.width * 0.09;
    context.beginPath();
    context.moveTo(bowl.left, bowl.rim);
    context.bezierCurveTo(bowl.left + shoulder, bowl.rim + 6, bowl.left + shoulder, bowl.bottom - 5, bowl.center, bowl.bottom);
    context.bezierCurveTo(bowl.right - shoulder, bowl.bottom - 5, bowl.right - shoulder, bowl.rim + 6, bowl.right, bowl.rim);
    context.lineTo(bowl.left, bowl.rim);
    context.closePath();
  }

  private spawnDroplets(x01: number, strength: number): void {
    const bowl = this.bowlGeometry();
    const surfaceY = bowl.bottom - (bowl.bottom - bowl.rim) * (0.2 + this.currentFill * 0.48);
    const count = Math.min(6, Math.max(2, Math.round(2 + strength * 2)));
    for (let index = 0; index < count; index += 1) {
      const droplet = this.findInactive(this.droplets);
      if (droplet === null) {
        return;
      }
      const offset = index / Math.max(1, count - 1) - 0.5;
      droplet.active = true;
      droplet.x = bowl.left + bowl.width * x01 + offset * 10;
      droplet.y = surfaceY;
      droplet.velocityX = offset * 70;
      droplet.velocityY = -85 - strength * 45 - index * 8;
      droplet.age = 0;
      droplet.lifetime = 0.7;
      droplet.radius = 1.5 + (index % 3) * 0.45;
    }
  }

  private spawnBoilingParticles(deltaTime: number): void {
    this.bubbleTimer += deltaTime;
    this.steamTimer += deltaTime;
    const bowl = this.bowlGeometry();
    if (this.bubbleTimer > 0.14) {
      this.bubbleTimer = 0;
      const bubble = this.findInactive(this.bubbles);
      if (bubble !== null) {
        const phase = Math.sin(this.elapsedTime * 17) * 0.5 + 0.5;
        bubble.active = true;
        bubble.x = bowl.left + bowl.width * (0.2 + phase * 0.6);
        bubble.y = bowl.bottom - 12;
        bubble.velocityX = Math.cos(this.elapsedTime * 13) * 6;
        bubble.velocityY = -18 - phase * 16;
        bubble.age = 0;
        bubble.lifetime = 1.1;
        bubble.radius = 1.5 + phase * 2.5;
      }
    }
    if (this.steamTimer > 0.23) {
      this.steamTimer = 0;
      const puff = this.findInactive(this.steamPuffs);
      if (puff !== null) {
        const phase = Math.sin(this.elapsedTime * 9 + 1) * 0.5 + 0.5;
        puff.active = true;
        puff.x = bowl.center + (phase - 0.5) * bowl.width * 0.45;
        puff.y = bowl.rim - 3;
        puff.velocityX = (phase - 0.5) * 12;
        puff.velocityY = -16;
        puff.age = 0;
        puff.lifetime = 1.6;
        puff.radius = 5 + phase * 4;
      }
    }
  }

  private updateParticles(particles: Particle[], deltaTime: number, gravity: number): void {
    for (const particle of particles) {
      if (!particle.active) {
        continue;
      }
      particle.age += deltaTime;
      if (particle.age >= particle.lifetime) {
        particle.active = false;
        continue;
      }
      particle.velocityY += gravity * deltaTime;
      particle.x += particle.velocityX * deltaTime;
      particle.y += particle.velocityY * deltaTime;
      if (particles === this.bubbles && particle.y < this.bowlGeometry().rim) {
        particle.active = false;
      }
    }
  }

  private targetColour(): Colour {
    return this.potionColour ?? this.mixColour;
  }

  private lightenedColour(amount: number): Colour {
    return {
      red: this.currentColour.red + (255 - this.currentColour.red) * amount,
      green: this.currentColour.green + (255 - this.currentColour.green) * amount,
      blue: this.currentColour.blue + (255 - this.currentColour.blue) * amount,
    };
  }

  private findInactive(particles: Particle[]): Particle | null {
    for (const particle of particles) {
      if (!particle.active) {
        return particle;
      }
    }
    return null;
  }

  private clearParticles(particles: Particle[]): void {
    for (const particle of particles) {
      particle.active = false;
    }
  }

  private static createParticles(count: number): Particle[] {
    const particles: Particle[] = [];
    for (let index = 0; index < count; index += 1) {
      particles.push({ active: false, x: 0, y: 0, velocityX: 0, velocityY: 0, age: 0, lifetime: 0, radius: 0 });
    }
    return particles;
  }

  private static validAmount(amount: number | undefined): number {
    return typeof amount === "number" && Number.isFinite(amount) ? Math.max(0, amount) : 0;
  }

  private static clamp01(value: number): number {
    return Math.max(0, Math.min(1, value));
  }

  private static clampChannel(value: number): number {
    return Math.max(0, Math.min(255, value));
  }

  private static colourString(colour: Colour, alpha: number): string {
    return `rgba(${Math.round(colour.red)}, ${Math.round(colour.green)}, ${Math.round(colour.blue)}, ${alpha})`;
  }
}
