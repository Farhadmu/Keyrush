import * as THREE from 'three';

interface SmokeParticle {
  sprite: THREE.Sprite;
  active: boolean;
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
  vz: number;
  startScale: number;
  endScale: number;
  startOpacity: number;
  rotSpeed: number;
  baseColor: THREE.Color;
}

/**
 * Generates a bright, soft-studio cube/PMREM environment map procedurally so metallic/clearcoat
 * supercars, tinted glass canopies, and chrome/silver rims have realistic crisp highlights.
 */
export function createStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture | null {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#182235');

    // Overhead main studio softbox strip
    const topStripMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const topStrip = new THREE.Mesh(new THREE.PlaneGeometry(18, 28), topStripMat);
    topStrip.position.set(0, 10, 0);
    topStrip.rotation.x = Math.PI / 2;
    envScene.add(topStrip);

    // Side softbox bounce strips for crisp shoulder reflections
    const leftStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 5),
      new THREE.MeshBasicMaterial({ color: 0xdbeafe }),
    );
    leftStrip.position.set(-12, 4, 0);
    leftStrip.rotation.y = Math.PI / 2;
    envScene.add(leftStrip);

    const rightStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 5),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }),
    );
    rightStrip.position.set(12, 4, 0);
    rightStrip.rotation.y = -Math.PI / 2;
    envScene.add(rightStrip);

    // Subtle warm horizon fill
    const groundFill = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 32),
      new THREE.MeshBasicMaterial({ color: 0x1e293b }),
    );
    groundFill.position.set(0, -6, 0);
    groundFill.rotation.x = -Math.PI / 2;
    envScene.add(groundFill);

    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    topStrip.geometry.dispose();
    topStripMat.dispose();
    leftStrip.geometry.dispose();
    (leftStrip.material as THREE.Material).dispose();
    rightStrip.geometry.dispose();
    (rightStrip.material as THREE.Material).dispose();
    groundFill.geometry.dispose();
    (groundFill.material as THREE.Material).dispose();

    return rt.texture;
  } catch {
    return null;
  }
}

/**
 * Creates a soft wispy radial smoke puff texture without external image dependencies.
 */
function createSmokeTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    return new THREE.Texture();
  }
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, size, size);

  // Soft overlapping organic cloud lobes
  const blobs = [
    { x: 64, y: 64, r: 54, a: 0.48 },
    { x: 52, y: 58, r: 36, a: 0.36 },
    { x: 76, y: 58, r: 34, a: 0.34 },
    { x: 64, y: 74, r: 38, a: 0.32 },
  ];

  blobs.forEach((b) => {
    const grad = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${b.a})`);
    grad.addColorStop(0.45, `rgba(241, 245, 249, ${b.a * 0.65})`);
    grad.addColorStop(0.8, `rgba(203, 213, 225, ${b.a * 0.2})`);
    grad.addColorStop(1, 'rgba(203, 213, 225, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Pooled volumetric exhaust smoke system for realistic sports-car tailpipe smoke ("dhuya").
 */
export class ExhaustSmokeSystem {
  public readonly group: THREE.Group;
  private readonly texture: THREE.Texture;
  private readonly pool: SmokeParticle[] = [];
  private cursor = 0;
  private readonly emitAccumulators = new Map<string, number>();
  private readonly tmpVec = new THREE.Vector3();
  private readonly tmpBackDir = new THREE.Vector3();
  private readonly tmpQuat = new THREE.Quaternion();

  constructor(maxParticles: number = 280) {
    this.group = new THREE.Group();
    this.group.name = 'exhaust_smoke_pool';
    this.texture = createSmokeTexture();

    for (let i = 0; i < maxParticles; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.texture,
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.group.add(sprite);

      this.pool.push({
        sprite,
        active: false,
        age: 0,
        maxAge: 0.75,
        vx: 0,
        vy: 0,
        vz: 0,
        startScale: 0.2,
        endScale: 1.0,
        startOpacity: 0.45,
        rotSpeed: 0,
        baseColor: new THREE.Color(0xe2e8f0),
      });
    }
  }

  /**
   * Emits exhaust smoke puffs behind a moving vehicle proportional to its current speed & nitro state.
   */
  emitFromVehicle(
    vehicleId: string,
    carGroup: THREE.Group,
    speedKmh: number,
    nitroActive: boolean,
    delta: number,
  ) {
    if (speedKmh <= 1.2) {
      this.emitAccumulators.set(vehicleId, 0);
      return;
    }

    // Smooth emission rate scaling: ~10 puffs/sec per pipe at cruising, faster at top velocity / nitro
    const speedFactor = THREE.MathUtils.clamp(speedKmh / 110, 0.2, 2.0);
    const spawnRate = (nitroActive ? 34 : 18) * speedFactor;
    const prevAccum = this.emitAccumulators.get(vehicleId) || 0;
    const nextAccum = prevAccum + spawnRate * delta;
    const spawnCount = Math.min(4, Math.floor(nextAccum));
    this.emitAccumulators.set(vehicleId, nextAccum - spawnCount);

    if (spawnCount <= 0) return;

    carGroup.updateMatrixWorld(true);
    carGroup.getWorldQuaternion(this.tmpQuat);
    this.tmpBackDir.set(0, 0, -1).applyQuaternion(this.tmpQuat).normalize();

    const offsets: Array<{ x: number; y: number; z: number }> =
      carGroup.userData?.exhaustOffsets || [
        { x: -0.34, y: 0.28, z: -2.02 },
        { x: 0.34, y: 0.28, z: -2.02 },
      ];

    for (let s = 0; s < spawnCount; s++) {
      const pipe = offsets[s % offsets.length];
      this.tmpVec.set(pipe.x, pipe.y, pipe.z).applyMatrix4(carGroup.matrixWorld);

      const particle = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % this.pool.length;

      const ejectSpeed = (nitroActive ? 6.2 : 3.2) + speedFactor * 2.4 + Math.random() * 1.4;
      const spreadX = (Math.random() - 0.5) * (nitroActive ? 0.9 : 0.55) + Math.sign(pipe.x) * 0.22;
      const liftY = 0.42 + Math.random() * 0.65;

      particle.active = true;
      particle.age = 0;
      particle.maxAge = (nitroActive ? 0.85 : 0.68) + Math.random() * 0.32;
      particle.vx = this.tmpBackDir.x * ejectSpeed + spreadX;
      particle.vy = liftY;
      particle.vz = this.tmpBackDir.z * ejectSpeed;
      particle.startScale = nitroActive ? 0.26 : 0.19;
      particle.endScale = (nitroActive ? 1.38 : 0.95) + speedFactor * 0.28 + Math.random() * 0.25;
      particle.startOpacity = nitroActive ? 0.62 : 0.44 + Math.min(0.18, speedFactor * 0.1);
      particle.rotSpeed = (Math.random() - 0.5) * 2.8;

      if (nitroActive && Math.random() > 0.45) {
        particle.baseColor.setHex(0xcffafe);
      } else {
        particle.baseColor.setHex(Math.random() > 0.4 ? 0xf1f5f9 : 0xcbd5e1);
      }

      particle.sprite.position.copy(this.tmpVec);
      particle.sprite.scale.set(particle.startScale, particle.startScale, 1);
      particle.sprite.material.color.copy(particle.baseColor);
      particle.sprite.material.opacity = particle.startOpacity;
      particle.sprite.material.rotation = Math.random() * Math.PI * 2;
      particle.sprite.visible = true;
    }
  }

  /**
   * Advances all active exhaust smoke puffs in world space.
   */
  update(delta: number) {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.age += delta;
      const t = p.age / p.maxAge;
      if (t >= 1) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }

      // Air drag slows backward velocity while smoke floats upward and disperses
      const drag = Math.max(0.15, 1 - t * 0.72);
      p.sprite.position.x += p.vx * drag * delta;
      p.sprite.position.y += (p.vy + t * 0.45) * delta;
      p.sprite.position.z += p.vz * drag * delta;

      const scale = THREE.MathUtils.lerp(p.startScale, p.endScale, Math.pow(t, 0.72));
      p.sprite.scale.set(scale, scale, 1);
      p.sprite.material.rotation += p.rotSpeed * delta;
      p.sprite.material.opacity = p.startOpacity * Math.pow(1 - t, 1.35);
    }
  }

  clear() {
    this.emitAccumulators.clear();
    for (const p of this.pool) {
      p.active = false;
      p.sprite.visible = false;
    }
  }

  dispose() {
    this.clear();
    this.texture.dispose();
    for (const p of this.pool) {
      p.sprite.material.dispose();
    }
  }
}
