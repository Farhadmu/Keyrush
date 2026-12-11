import * as THREE from 'three';
import type { TrackTheme, CameraMode } from './TrackCatalog';

export type { TrackTheme, CameraMode };

export interface TrackConfig {
  theme?: TrackTheme;
  trackLength?: number; // total units along Z
  numLanes?: number; // 4 to 10 lanes
  numRacers?: number; // 1 to 100 racers
}

export interface ThemeSceneSettings {
  skyHex: string;
  skyTopHex: string;
  skyHorizonHex: string;
  fogHex: string;
  fogDensity: number;
  ambientHex: number;
  ambientIntensity: number;
  sunHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  isNatural: boolean;
}

export class TrackFactory {
  // 2.8m per lane keeps all vehicles well inside lane boundaries
  static readonly LANE_WIDTH = 2.8;

  static getThemeSceneSettings(theme: TrackTheme = 'mountain_peak'): ThemeSceneSettings {
    switch (theme) {
      case 'mountain_peak':
        return {
          skyHex: '#60A5FA',
          skyTopHex: '#1D4ED8',
          skyHorizonHex: '#E0F2FE',
          fogHex: '#DBEAFE',
          fogDensity: 0.0024,
          ambientHex: 0xffffff,
          ambientIntensity: 0.85,
          sunHex: 0xfffbeb,
          sunIntensity: 2.1,
          hemiSkyHex: 0xbae6fd,
          hemiGroundHex: 0x166534,
          hemiIntensity: 1.05,
          isNatural: true,
        };
      case 'coastal_ocean':
        return {
          skyHex: '#38BDF8',
          skyTopHex: '#0284C7',
          skyHorizonHex: '#FEF9C3',
          fogHex: '#BAE6FD',
          fogDensity: 0.0022,
          ambientHex: 0xffffff,
          ambientIntensity: 0.9,
          sunHex: 0xfef9c3,
          sunIntensity: 2.2,
          hemiSkyHex: 0xe0f2fe,
          hemiGroundHex: 0x0369a1,
          hemiIntensity: 1.1,
          isNatural: true,
        };
      case 'desert_dunes':
        return {
          skyHex: '#EA580C',
          skyTopHex: '#7C2D12',
          skyHorizonHex: '#FDE68A',
          fogHex: '#FDBA74',
          fogDensity: 0.0028,
          ambientHex: 0xfff7ed,
          ambientIntensity: 0.85,
          sunHex: 0xfdba74,
          sunIntensity: 2.05,
          hemiSkyHex: 0xfed7aa,
          hemiGroundHex: 0x7c2d12,
          hemiIntensity: 0.95,
          isNatural: true,
        };
      case 'autumn_forest':
        return {
          skyHex: '#60A5FA',
          skyTopHex: '#1E40AF',
          skyHorizonHex: '#FEF3C7',
          fogHex: '#DBEAFE',
          fogDensity: 0.0026,
          ambientHex: 0xffffff,
          ambientIntensity: 0.88,
          sunHex: 0xfef3c7,
          sunIntensity: 2.05,
          hemiSkyHex: 0xe0f2fe,
          hemiGroundHex: 0x713f12,
          hemiIntensity: 1.0,
          isNatural: true,
        };
      case 'cyber_highway':
        return {
          skyHex: '#0F172A',
          skyTopHex: '#020617',
          skyHorizonHex: '#312E81',
          fogHex: '#1E293B',
          fogDensity: 0.0034,
          ambientHex: 0xf8fafc,
          ambientIntensity: 0.85,
          sunHex: 0xe2e8f0,
          sunIntensity: 1.75,
          hemiSkyHex: 0x38bdf8,
          hemiGroundHex: 0x0f172a,
          hemiIntensity: 0.7,
          isNatural: false,
        };
      case 'neon_city':
      default:
        return {
          skyHex: '#090E1C',
          skyTopHex: '#020617',
          skyHorizonHex: '#1E1B4B',
          fogHex: '#0F172A',
          fogDensity: 0.0038,
          ambientHex: 0xffffff,
          ambientIntensity: 0.9,
          sunHex: 0xffffff,
          sunIntensity: 1.85,
          hemiSkyHex: 0x64748b,
          hemiGroundHex: 0x0f172a,
          hemiIntensity: 0.7,
          isNatural: false,
        };
    }
  }

  static getLaneX(laneIndex: number, numLanes: number = 10): number {
    const totalWidth = numLanes * this.LANE_WIDTH;
    const startX = -totalWidth / 2 + this.LANE_WIDTH / 2;
    return startX + laneIndex * this.LANE_WIDTH;
  }

  static getZFromProgress(progressPercent: number, trackLength: number = 250): number {
    const clamped = Math.max(0, Math.min(100, progressPercent));
    return (clamped / 100) * trackLength;
  }

  static getGridPosition(
    index: number,
    numRacers: number,
    trackLength: number = 250,
    progressPercent: number = 0,
  ): { x: number; z: number; laneIndex: number; rowIndex: number } {
    const numLanes = Math.min(10, Math.max(4, numRacers <= 10 ? numRacers : 10));
    const laneIndex = index % numLanes;
    const rowIndex = Math.floor(index / numLanes);
    const laneX = this.getLaneX(laneIndex, numLanes);

    const startZ = -2.0 - rowIndex * 4.5;
    const totalDistance = trackLength - startZ;
    const clampedProgress = Math.max(0, Math.min(100, progressPercent)) / 100;
    const currentZ = startZ + clampedProgress * totalDistance;

    return { x: laneX, z: currentZ, laneIndex, rowIndex };
  }

  /**
   * Computes exact height of sculpted terrain outside the clear highway corridor.
   * Always returns -0.05 inside |x| <= roadHalf + 5.2m so terrain NEVER clips onto the road or pillars.
   */
  private static sampleTerrainHeight(
    theme: TrackTheme,
    absX: number,
    z: number,
    roadHalf: number,
  ): number {
    const flatVergeEnd = roadHalf + 5.4;
    if (absX <= flatVergeEnd) return -0.05;

    const d = absX - flatVergeEnd;
    const envelope = Math.min(1, Math.pow(d / 24, 1.35));

    if (theme === 'mountain_peak') {
      const rolling =
        Math.sin(z * 0.032 + absX * 0.045) * 0.5 +
        Math.cos(z * 0.071 - absX * 0.08) * 0.35 +
        0.85;
      const ridgeBoost = Math.max(0, (d - 16) * 0.48);
      return -0.05 + envelope * (rolling * 7.5 + ridgeBoost);
    }

    if (theme === 'desert_dunes') {
      const dune =
        Math.sin(z * 0.038 + absX * 0.06) * 0.55 +
        Math.cos(z * 0.022 - absX * 0.035) * 0.45 +
        0.75;
      const mesaMask = d > 36 ? Math.min(1, (d - 36) / 14) * 14 : 0;
      return -0.05 + envelope * (dune * 4.5 + mesaMask);
    }

    if (theme === 'autumn_forest') {
      const hills =
        Math.sin(z * 0.04 + absX * 0.05) * 0.5 +
        Math.cos(z * 0.065 + absX * 0.04) * 0.35 +
        0.75;
      return -0.05 + envelope * (hills * 6.5 + Math.max(0, d - 28) * 0.2);
    }

    if (theme === 'coastal_ocean') {
      // Left side cliffs rise smoothly; right side gently dips into sandy beach + sea
      const waves =
        Math.sin(z * 0.035 + absX * 0.05) * 0.5 +
        Math.cos(z * 0.06 - absX * 0.07) * 0.4 +
        0.75;
      return -0.05 + envelope * (waves * 6.0 + Math.max(0, d - 20) * 0.32);
    }

    return -0.05;
  }

  static createRoadTexture(isNatural: boolean): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Realistic highway asphalt
    ctx.fillStyle = isNatural ? '#272e3a' : '#141b29';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle aggregate grit
    for (let i = 0; i < 4500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const c = isNatural ? Math.floor(36 + Math.random() * 24) : Math.floor(20 + Math.random() * 22);
      ctx.fillStyle = `rgb(${c},${c + 2},${c + 6})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }

    // Subtle longitudinal tire-polish wear bands
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(60, 0, 48, 512);
    ctx.fillRect(164, 0, 48, 512);
    ctx.fillRect(298, 0, 48, 512);
    ctx.fillRect(402, 0, 48, 512);

    // Crisp shoulder rumble kerbs
    for (let y = 0; y < 512; y += 32) {
      if (isNatural) {
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#f1f5f9' : '#b91c1c';
        ctx.fillRect(0, y, 14, 28);
        ctx.fillRect(498, y, 14, 28);
      } else {
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#38bdf8' : '#0f172a';
        ctx.fillRect(0, y, 16, 28);
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#818cf8' : '#0f172a';
        ctx.fillRect(496, y, 16, 28);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 16;
    return texture;
  }

  static createSkyscraperTexture(accentHex: string): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, 128, 256);

    for (let y = 8; y < 248; y += 14) {
      for (let x = 8; x < 120; x += 16) {
        const lit = Math.random() > 0.38;
        ctx.fillStyle = lit
          ? Math.random() > 0.78
            ? accentHex
            : '#e2e8f0'
          : '#162033';
        ctx.fillRect(x, y, 10, 8);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }

  static createFinishSignTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#022c22');
    grad.addColorStop(0.5, '#064e3b');
    grad.addColorStop(1, '#022c22');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 256);

    const sqSize = 16;
    for (let x = 0; x < 1024; x += sqSize) {
      for (let y = 0; y < 32; y += sqSize) {
        ctx.fillStyle = (x / sqSize + y / sqSize) % 2 === 0 ? '#ffffff' : '#000000';
        ctx.fillRect(x, y, sqSize, sqSize);
        ctx.fillRect(x, 256 - 32 + y, sqSize, sqSize);
      }
    }

    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 32, 1016, 192);

    ctx.font = '900 68px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#22c55e';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('FINISH LINE', 512, 102);

    ctx.font = '800 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('KEYRUSH GLOBAL ESPORTS', 512, 174);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 16;
    return tex;
  }

  static createCheckeredFinishTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const cols = 16;
    const rows = 8;
    const cellW = 512 / cols;
    const cellH = 256 / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0a0f1d';
        ctx.fillRect(c * cellW, r * cellH, cellW, cellH);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 16;
    return tex;
  }

  static createDistanceSignTexture(text: string, subtitle?: string): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 506, 154);

    ctx.font = '900 44px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, 256, 64);

    if (subtitle) {
      ctx.font = '800 20px monospace';
      ctx.shadowBlur = 5;
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText(subtitle, 256, 120);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 16;
    return tex;
  }

  static createTrack(config: TrackConfig = {}): THREE.Group {
    const root = new THREE.Group();
    root.name = 'track_environment';

    const theme = config.theme || 'mountain_peak';
    const settings = this.getThemeSceneSettings(theme);
    const isNatural = settings.isNatural;
    const length = config.trackLength || 250;
    const numRacers = config.numRacers || 100;

    const numLanes = Math.min(10, Math.max(4, numRacers <= 10 ? numRacers : 10));
    const roadWidth = numLanes * this.LANE_WIDTH + 4.0;
    const roadHalf = roadWidth / 2;

    const totalRows = Math.ceil(numRacers / numLanes);
    const gridBack = Math.max(75, totalRows * 4.5 + 35);
    const totalRoadLength = length + gridBack + 60;
    const roadCenterZ = (length - gridBack + 60) / 2;

    // 0. Atmospheric Gradient Sky Dome (encompasses entire track cleanly)
    this.buildSkyDome(root, settings, roadCenterZ, Math.max(480, totalRoadLength + 220));

    // 1. Clean Roadside Verge Shoulders (guaranteed flat & zero overlap around guardrails/gantries)
    const vergeColorMap: Record<TrackTheme, number> = {
      mountain_peak: 0x3f6212,
      coastal_ocean: 0xe7c888,
      desert_dunes: 0xd99b52,
      autumn_forest: 0x65a30d,
      cyber_highway: 0x0c4a6e,
      neon_city: 0x0f172a,
    };

    if (theme !== 'cyber_highway') {
      [-roadHalf - 2.9, roadHalf + 2.9].forEach((vx, idx) => {
        const vergeGeom = new THREE.PlaneGeometry(5.8, totalRoadLength + 80);
        vergeGeom.rotateX(-Math.PI / 2);
        const vergeMat = new THREE.MeshStandardMaterial({
          color: theme === 'coastal_ocean' && idx === 1 ? 0xf3d896 : vergeColorMap[theme],
          roughness: 0.92,
        });
        const verge = new THREE.Mesh(vergeGeom, vergeMat);
        verge.position.set(vx, -0.04, roadCenterZ);
        root.add(verge);
      });
    }

    // 2. Sculpted Continuous Displaced Terrain Ribbons (Natural Biomes) OR Water/Urban Deck
    if (isNatural) {
      this.buildNaturalTerrainRibbons(root, theme, roadHalf, totalRoadLength, roadCenterZ);
    } else if (theme === 'cyber_highway') {
      // Expansive twilight ocean water underneath viaduct bridge
      const seaGeom = new THREE.PlaneGeometry(600, totalRoadLength + 240);
      seaGeom.rotateX(-Math.PI / 2);
      const seaMat = new THREE.MeshStandardMaterial({
        color: 0x082f49,
        roughness: 0.14,
        metalness: 0.55,
      });
      const sea = new THREE.Mesh(seaGeom, seaMat);
      sea.position.set(0, -6.5, roadCenterZ);
      root.add(sea);
    } else {
      const groundGeom = new THREE.PlaneGeometry(340, totalRoadLength + 180);
      groundGeom.rotateX(-Math.PI / 2);
      const groundMat = new THREE.MeshStandardMaterial({ color: 0x090e1c, roughness: 0.9 });
      const ground = new THREE.Mesh(groundGeom, groundMat);
      ground.position.set(0, -0.06, roadCenterZ);
      root.add(ground);
    }

    // 3. Asphalt Road Surface
    const roadGeom = new THREE.PlaneGeometry(roadWidth, totalRoadLength, 1, 32);
    roadGeom.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshStandardMaterial({
      color: isNatural ? 0xffffff : 0x1e293b,
      roughness: 0.78,
      metalness: 0.08,
    });

    const roadTexture = this.createRoadTexture(isNatural);
    if (roadTexture) {
      roadTexture.repeat.set(1, totalRoadLength / 6);
      roadMat.map = roadTexture;
      root.userData.roadTexture = roadTexture;
    }

    const road = new THREE.Mesh(roadGeom, roadMat);
    road.position.set(0, 0, roadCenterZ);
    road.receiveShadow = true;
    root.add(road);

    // 4. Crisp White/Gold Edge Shoulder Markings
    [-roadHalf + 0.35, roadHalf - 0.35].forEach((x) => {
      const edgeGeom = new THREE.PlaneGeometry(0.2, totalRoadLength);
      edgeGeom.rotateX(-Math.PI / 2);
      const edgeMat = new THREE.MeshBasicMaterial({ color: isNatural ? 0xfacc15 : 0x38bdf8 });
      const edge = new THREE.Mesh(edgeGeom, edgeMat);
      edge.position.set(x, 0.012, roadCenterZ);
      root.add(edge);
    });

    // 5. Dashed Lane Dividers + Subtle Reflective Road Studs
    const dashGeom = new THREE.PlaneGeometry(0.14, 2.5);
    dashGeom.rotateX(-Math.PI / 2);
    const dashMat = new THREE.MeshBasicMaterial({ color: isNatural ? 0xf8fafc : 0x94a3b8 });
    for (let lane = 1; lane < numLanes; lane++) {
      const x = -roadHalf + 2.0 + lane * this.LANE_WIDTH;
      const startD = -Math.floor(gridBack / 5);
      const endD = Math.floor((length + 50) / 5);
      for (let d = startD; d < endD; d++) {
        const dash = new THREE.Mesh(dashGeom, dashMat);
        dash.position.set(x, 0.012, d * 5);
        root.add(dash);
      }
    }

    // 6. Clean Starting Grid Markings
    for (let row = 0; row < totalRows; row++) {
      const rowZ = -2.0 - row * 4.5;
      for (let lane = 0; lane < numLanes; lane++) {
        const slot = row * numLanes + lane + 1;
        if (slot > numRacers) break;

        const laneX = this.getLaneX(lane, numLanes);
        const boxGeom = new THREE.PlaneGeometry(1.9, 3.5);
        boxGeom.rotateX(-Math.PI / 2);
        const box = new THREE.Mesh(
          boxGeom,
          new THREE.MeshBasicMaterial({
            color: isNatural ? 0xf8fafc : 0x38bdf8,
            wireframe: true,
            transparent: true,
            opacity: 0.5,
          }),
        );
        box.position.set(laneX, 0.014, rowZ);
        root.add(box);

        const markGeom = new THREE.PlaneGeometry(1.9, 0.16);
        markGeom.rotateX(-Math.PI / 2);
        const mark = new THREE.Mesh(
          markGeom,
          new THREE.MeshBasicMaterial({ color: isNatural ? 0xfacc15 : 0x00f0ff }),
        );
        mark.position.set(laneX, 0.017, rowZ + 1.75);
        root.add(mark);
      }
    }

    // 7. Pro Galvanized Steel Highway Guardrails + Concrete Posts
    const railMat = new THREE.MeshStandardMaterial({
      color: isNatural ? 0xcbd5e1 : 0x334155,
      roughness: 0.35,
      metalness: 0.78,
    });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.6 });

    [-roadHalf - 0.35, roadHalf + 0.35].forEach((xPos, idx) => {
      // Upper steel W-beam rail
      const upperRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, totalRoadLength), railMat);
      upperRail.position.set(xPos, 0.52, roadCenterZ);
      root.add(upperRail);

      // Lower concrete plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, totalRoadLength), postMat);
      plinth.position.set(xPos, 0.12, roadCenterZ);
      root.add(plinth);

      if (!isNatural) {
        const stripColor = idx === 0 ? 0x38bdf8 : 0x8b5cf6;
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.07, totalRoadLength),
          new THREE.MeshBasicMaterial({ color: stripColor }),
        );
        strip.position.set(xPos + (idx === 0 ? 0.11 : -0.11), 0.68, roadCenterZ);
        root.add(strip);
      }
    });

    // Guardrail upright stanchions every 10m
    const pillarStartZ = -gridBack - 10;
    const pillarEndZ = length + 40;
    for (let pz = pillarStartZ; pz < pillarEndZ; pz += 10) {
      [-roadHalf - 0.45, roadHalf + 0.45].forEach((xPos) => {
        const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.14), postMat);
        stanchion.position.set(xPos, 0.34, pz);
        root.add(stanchion);
      });
    }

    // 8. Architectural Steel Start Gantry, Finish Arch & Distance Banners
    this.buildStartGantry(root, roadWidth);
    this.buildFinishArch(root, roadWidth, length);

    const milestones = [
      { dist: 150, text: '150M TO FINISH', sub: 'MAINTAIN SPEED' },
      { dist: 100, text: '100M TO FINISH', sub: 'MAXIMUM ACCEL' },
      { dist: 50, text: '50M TO FINISH', sub: 'FINAL SPRINT' },
      { dist: 25, text: '25M FINAL STRETCH', sub: 'FULL THROTTLE' },
    ];
    milestones.forEach((m) => {
      const signZ = length - m.dist;
      if (signZ > 24) {
        this.buildDistanceGantry(root, roadWidth, signZ, m.text, m.sub);
      }
    });

    // 9. Modern Highway Street Lamps on Verge (placed strictly outside guardrails)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.8 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: isNatural ? 0xfef9c3 : 0x38bdf8 });
    for (let pz = pillarStartZ; pz < pillarEndZ; pz += 24) {
      [-roadHalf - 1.35, roadHalf + 1.35].forEach((xPos, idx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.8, 8), poleMat);
        post.position.set(xPos, 2.4, pz);
        root.add(post);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.1), poleMat);
        arm.position.set(xPos + (idx === 0 ? 0.4 : -0.4), 4.75, pz);
        root.add(arm);

        const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.2), lampGlowMat);
        head.position.set(xPos + (idx === 0 ? 0.72 : -0.72), 4.7, pz);
        root.add(head);
      });
    }

    // 10. Biome-Specific Pro Scenery & Landmarks (Always safely outside roadHalf + 5.4m!)
    switch (theme) {
      case 'mountain_peak':
        this.buildMountainEnvironment(root, length, roadHalf, gridBack);
        break;
      case 'coastal_ocean':
        this.buildCoastalOceanEnvironment(root, length, roadHalf, gridBack);
        break;
      case 'desert_dunes':
        this.buildDesertEnvironment(root, length, roadHalf, gridBack);
        break;
      case 'autumn_forest':
        this.buildAutumnForestEnvironment(root, length, roadHalf, gridBack);
        break;
      case 'cyber_highway':
        this.buildCyberHighwayEnvironment(root, length, roadWidth, gridBack);
        break;
      case 'neon_city':
      default:
        this.buildNeonCityEnvironment(root, length, roadHalf, gridBack);
        break;
    }

    return root;
  }

  /**
   * Builds a smooth atmospheric vertex-colored sky dome + glowing solar/lunar disc + volumetric cloud puffs.
   */
  private static buildSkyDome(
    root: THREE.Group,
    settings: ThemeSceneSettings,
    centerZ: number,
    radius: number,
  ) {
    const geom = new THREE.SphereGeometry(radius, 32, 20);
    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const topCol = new THREE.Color(settings.skyTopHex);
    const midCol = new THREE.Color(settings.skyHex);
    const botCol = new THREE.Color(settings.skyHorizonHex);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const yNorm = THREE.MathUtils.clamp(pos.getY(i) / radius, 0, 1);
      if (yNorm > 0.32) {
        c.copy(midCol).lerp(topCol, (yNorm - 0.32) / 0.68);
      } else {
        c.copy(botCol).lerp(midCol, yNorm / 0.32);
      }
      colors[i * 3 + 0] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const dome = new THREE.Mesh(
      geom,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }),
    );
    dome.position.set(0, 0, centerZ);
    root.add(dome);
  }

  /**
   * Builds continuous vertex-displaced multi-octave terrain strips along left/right sides
   * with vertex color elevation gradients and strict highway verge clearance.
   */
  private static buildNaturalTerrainRibbons(
    root: THREE.Group,
    theme: TrackTheme,
    roadHalf: number,
    totalRoadLength: number,
    roadCenterZ: number,
  ) {
    const stripWidth = 148;
    const stripStartOffset = roadHalf + 5.4;
    const segW = 28;
    const segL = 96;

    const paletteByTheme = {
      mountain_peak: [new THREE.Color(0x2e7d32), new THREE.Color(0x1b5e20), new THREE.Color(0x64748b), new THREE.Color(0xf8fafc)],
      coastal_ocean: [new THREE.Color(0xd97706), new THREE.Color(0x3f6212), new THREE.Color(0x65a30d), new THREE.Color(0x475569)],
      desert_dunes: [new THREE.Color(0xd99b52), new THREE.Color(0xd97706), new THREE.Color(0xb45309), new THREE.Color(0x9a3412)],
      autumn_forest: [new THREE.Color(0x65a30d), new THREE.Color(0x84cc16), new THREE.Color(0xa16207), new THREE.Color(0x713f12)],
    };
    const pal = paletteByTheme[theme as keyof typeof paletteByTheme] || paletteByTheme.mountain_peak;

    // For Coastal Ocean, right side becomes golden beach + sparkling open ocean instead of high cliffs!
    const sides = theme === 'coastal_ocean' ? [-1] : [-1, 1];

    sides.forEach((sideSign) => {
      const geom = new THREE.PlaneGeometry(stripWidth, totalRoadLength + 140, segW, segL);
      geom.rotateX(-Math.PI / 2);

      const pos = geom.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const centerOffset = sideSign * (stripStartOffset + stripWidth / 2);
      const c = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const localX = pos.getX(i);
        const localZ = pos.getZ(i);
        const worldX = localX + centerOffset;
        const worldZ = localZ + roadCenterZ;
        const absX = Math.abs(worldX);

        const h = this.sampleTerrainHeight(theme, absX, worldZ, roadHalf);
        pos.setY(i, h);

        if (theme === 'mountain_peak') {
          if (h > 19) c.copy(pal[3]);
          else if (h > 10) c.copy(pal[2]).lerp(pal[3], (h - 10) / 9 * 0.45);
          else if (h > 3.5) c.copy(pal[1]).lerp(pal[2], (h - 3.5) / 6.5 * 0.4);
          else c.copy(pal[0]);
        } else if (theme === 'desert_dunes') {
          if (h > 9) c.copy(pal[3]);
          else if (h > 4) c.copy(pal[1]).lerp(pal[2], (h - 4) / 5);
          else c.copy(pal[0]).lerp(pal[1], Math.min(1, h / 4));
        } else {
          const blend = THREE.MathUtils.clamp(h / 12, 0, 1);
          c.copy(pal[0]).lerp(pal[2], blend);
        }

        colors[i * 3 + 0] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geom.computeVertexNormals();

      const mesh = new THREE.Mesh(
        geom,
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.9,
          metalness: 0.04,
          flatShading: theme === 'mountain_peak' || theme === 'desert_dunes',
        }),
      );
      mesh.position.set(centerOffset, 0, roadCenterZ);
      root.add(mesh);
    });

    if (theme === 'coastal_ocean') {
      // Gently sloped wide golden sandy beach + shimmering deep blue sea on the right
      const beachGeom = new THREE.PlaneGeometry(18, totalRoadLength + 160);
      beachGeom.rotateX(-Math.PI / 2);
      const beach = new THREE.Mesh(
        beachGeom,
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.88 }),
      );
      beach.position.set(roadHalf + 11.5, -0.08, roadCenterZ);
      root.add(beach);

      // Foamy surf line along shoreline
      const surfGeom = new THREE.PlaneGeometry(2.6, totalRoadLength + 160);
      surfGeom.rotateX(-Math.PI / 2);
      const surf = new THREE.Mesh(
        surfGeom,
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.7 }),
      );
      surf.position.set(roadHalf + 20.5, -0.12, roadCenterZ);
      root.add(surf);

      // Expansive sparkling turquoise ocean
      const oceanGeom = new THREE.PlaneGeometry(360, totalRoadLength + 240);
      oceanGeom.rotateX(-Math.PI / 2);
      const ocean = new THREE.Mesh(
        oceanGeom,
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.14, metalness: 0.55 }),
      );
      ocean.position.set(roadHalf + 200, -0.18, roadCenterZ);
      root.add(ocean);
    }
  }

  // --- Distance Gantry Builder ---
  private static buildDistanceGantry(
    root: THREE.Group,
    roadWidth: number,
    zPos: number,
    text: string,
    subText?: string,
  ) {
    const gantry = new THREE.Group();
    gantry.position.set(0, 0, zPos);
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.82 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 });
    const gantryY = 6.4;

    [-roadWidth / 2 - 1.5, roadWidth / 2 + 1.5].forEach((x) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.5, 0.75), darkMat);
      base.position.set(x, 0.25, 0);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, gantryY + 0.2, 12), steelMat);
      pillar.position.set(x, (gantryY + 0.2) / 2, 0);
      gantry.add(base, pillar);
    });

    const truss = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 3.4, 0.34, 0.36), steelMat);
    truss.position.set(0, gantryY, 0);
    gantry.add(truss);

    const signTex = this.createDistanceSignTexture(text, subText);
    if (signTex) {
      const signGeom = new THREE.PlaneGeometry(Math.min(roadWidth * 0.62, 12.5), 1.9);
      const signMat = new THREE.MeshBasicMaterial({ map: signTex, side: THREE.FrontSide });

      const signFront = new THREE.Mesh(signGeom, signMat);
      signFront.position.set(0, gantryY, -0.2);
      signFront.rotateY(Math.PI);
      gantry.add(signFront);

      const signBack = new THREE.Mesh(signGeom, signMat);
      signBack.position.set(0, gantryY, 0.2);
      gantry.add(signBack);
    }

    root.add(gantry);
  }

  // --- Start Gantry Builder (Brushed Steel Truss with Signal Housings) ---
  private static buildStartGantry(root: THREE.Group, roadWidth: number) {
    const gantry = new THREE.Group();
    gantry.position.set(0, 0, 0);

    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.8 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.75 });
    const gantryY = 6.2;

    [-roadWidth / 2 - 1.5, roadWidth / 2 + 1.5].forEach((x) => {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.85), darkMat);
      plinth.position.set(x, 0.27, 0);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, gantryY + 0.2, 12), steelMat);
      pillar.position.set(x, (gantryY + 0.2) / 2, 0);
      gantry.add(plinth, pillar);
    });

    // Dual-rail sleek steel overhead arch truss
    const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 3.4, 0.22, 0.38), steelMat);
    upperBeam.position.set(0, gantryY + 0.18, 0);
    const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 3.4, 0.18, 0.32), darkMat);
    lowerBeam.position.set(0, gantryY - 0.14, 0);
    gantry.add(upperBeam, lowerBeam);

    const startLights: THREE.Mesh[] = [];
    [-2.0, 0, 2.0].forEach((xOffset, idx) => {
      const lightBox = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 0.32), darkMat);
      lightBox.position.set(xOffset, gantryY - 0.55, 0);
      gantry.add(lightBox);

      const colors = [0xef4444, 0xf59e0b, 0x22c55e];
      const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 14, 14),
        new THREE.MeshBasicMaterial({ color: colors[idx] }),
      );
      lens.position.set(xOffset, gantryY - 0.55, -0.17);
      gantry.add(lens);
      startLights.push(lens);
    });

    root.userData.startLights = startLights;

    const lineGeom = new THREE.PlaneGeometry(roadWidth, 0.85);
    lineGeom.rotateX(-Math.PI / 2);
    const line = new THREE.Mesh(lineGeom, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    line.position.set(0, 0.02, 0);
    gantry.add(line);

    root.add(gantry);
  }

  // --- Finish Line Arch Builder ---
  private static buildFinishArch(root: THREE.Group, roadWidth: number, length: number) {
    const arch = new THREE.Group();
    arch.position.set(0, 0, length);

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.85 });
    const towerH = 7.8;

    [-roadWidth / 2 - 1.8, roadWidth / 2 + 1.8].forEach((x, idx) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, towerH, 16), metalMat);
      pillar.position.set(x, towerH / 2, 0);
      arch.add(pillar);

      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 12, 12),
        new THREE.MeshBasicMaterial({ color: idx === 0 ? 0x22c55e : 0x38bdf8 }),
      );
      beacon.position.set(x, towerH + 0.3, 0);
      arch.add(beacon);
    });

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 4.4, 1.15, 0.85), metalMat);
    bridge.position.set(0, 6.5, 0);
    arch.add(bridge);

    const finishTex = this.createFinishSignTexture();
    if (finishTex) {
      const boardWidth = Math.min(roadWidth * 0.82, 16);
      const boardGeom = new THREE.PlaneGeometry(boardWidth, 2.4);
      const boardMat = new THREE.MeshBasicMaterial({ map: finishTex, side: THREE.FrontSide });

      const boardFront = new THREE.Mesh(boardGeom, boardMat);
      boardFront.position.set(0, 6.5, -0.45);
      boardFront.rotateY(Math.PI);
      arch.add(boardFront);

      const boardBack = new THREE.Mesh(boardGeom, boardMat);
      boardBack.position.set(0, 6.5, 0.45);
      arch.add(boardBack);
    }

    const checkeredTex = this.createCheckeredFinishTexture();
    const checkeredGeom = new THREE.PlaneGeometry(roadWidth, 4.5);
    checkeredGeom.rotateX(-Math.PI / 2);
    const checkered = new THREE.Mesh(
      checkeredGeom,
      new THREE.MeshBasicMaterial({ map: checkeredTex || undefined, color: checkeredTex ? 0xffffff : 0x22c55e }),
    );
    checkered.position.set(0, 0.025, 0);
    arch.add(checkered);

    root.add(arch);
  }

  private static addSunAndClouds(root: THREE.Group, length: number, sunColor: number, sunY: number) {
    const sunCore = new THREE.Mesh(
      new THREE.SphereGeometry(11, 24, 24),
      new THREE.MeshBasicMaterial({ color: sunColor, fog: false }),
    );
    sunCore.position.set(36, sunY, length + 190);
    root.add(sunCore);

    const sunHalo = new THREE.Mesh(
      new THREE.SphereGeometry(20, 20, 20),
      new THREE.MeshBasicMaterial({ color: sunColor, transparent: true, opacity: 0.24, fog: false }),
    );
    sunHalo.position.copy(sunCore.position);
    root.add(sunHalo);

    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      fog: false,
    });
    for (let z = -60; z < length + 160; z += 44) {
      const cx = (z % 88 === 0 ? -1 : 1) * (28 + Math.abs(Math.sin(z) * 42));
      const cy = 36 + Math.abs(Math.cos(z * 0.3) * 14);
      const puffGroup = new THREE.Group();
      puffGroup.position.set(cx, cy, z);
      [-4.2, 0, 4.4].forEach((ox, idx) => {
        const s = idx === 1 ? 5.2 : 3.6;
        const p = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), cloudMat);
        p.scale.set(1.6, 0.7, 1.15);
        p.position.set(ox, idx === 1 ? 1.2 : 0, 0);
        puffGroup.add(p);
      });
      root.add(puffGroup);
    }
  }

  private static addPineTree(root: THREE.Group, x: number, y: number, z: number, scale: number = 1) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.2 * scale, 7),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 }),
    );
    trunk.position.set(x, y + 1.1 * scale, z);
    root.add(trunk);

    const greens = [0x064e3b, 0x065f46, 0x047857];
    [
      { r: 1.75, h: 2.8, dy: 2.9 },
      { r: 1.32, h: 2.4, dy: 4.4 },
      { r: 0.85, h: 2.0, dy: 5.7 },
    ].forEach((tier, i) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(tier.r * scale, tier.h * scale, 8),
        new THREE.MeshStandardMaterial({ color: greens[i], roughness: 0.86 }),
      );
      cone.position.set(x, y + tier.dy * scale, z);
      root.add(cone);
    });
  }

  // 1. Alpine Mountain Pass (Dense Forests + Textured Ridges + Clean Highway)
  private static buildMountainEnvironment(
    root: THREE.Group,
    length: number,
    roadHalf: number,
    gridBack: number = 75,
  ) {
    this.addSunAndClouds(root, length, 0xfef08a, 58);

    const startZ = -gridBack - 10;
    const endZ = length + 70;
    const treeMinX = roadHalf + 6.4;

    for (let z = startZ; z < endZ; z += 11) {
      [-1, 1].forEach((side, idx) => {
        // Near tree row cleanly anchored on grassy slope
        const tx = side * (treeMinX + ((Math.abs(z * 13 + idx * 5) % 8)));
        const ty = this.sampleTerrainHeight('mountain_peak', Math.abs(tx), z, roadHalf);
        const s = 0.85 + ((Math.abs(z * 7 + idx) % 6) * 0.12);
        this.addPineTree(root, tx, ty, z + (idx * 4), s);

        // Second deeper forest tier
        if (Math.abs(z) % 22 < 11) {
          const tx2 = side * (treeMinX + 10 + ((Math.abs(z * 3 + idx) % 10)));
          const ty2 = this.sampleTerrainHeight('mountain_peak', Math.abs(tx2), z + 3, roadHalf);
          this.addPineTree(root, tx2, ty2, z + 3, s * 1.15);
        }
      });
    }
  }

  // 2. Pacific Coastal Ocean Drive (Sunlit Palms + Cliffs + Distant Sea Islands)
  private static buildCoastalOceanEnvironment(
    root: THREE.Group,
    length: number,
    roadHalf: number,
    gridBack: number = 75,
  ) {
    this.addSunAndClouds(root, length, 0xfde047, 52);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 });
    const islandMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 });

    const startZ = -gridBack - 10;
    const endZ = length + 60;

    for (let z = startZ; z < endZ; z += 14) {
      // Coastal palm trees along left verge & right beach edge (cleanly outside roadHalf + 4.4m)
      [-roadHalf - 4.4, roadHalf + 4.6].forEach((px, sideIdx) => {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 5.4, 8), trunkMat);
        trunk.position.set(px, 2.65, z);
        trunk.rotation.z = sideIdx === 0 ? -0.1 : 0.12;
        root.add(trunk);

        for (let a = 0; a < 6; a++) {
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.42), frondMat);
          leaf.position.set(px + (sideIdx === 0 ? 0.26 : -0.32), 5.3, z);
          leaf.rotation.y = (a * Math.PI * 2) / 6 + (z * 0.1);
          leaf.rotation.z = 0.28;
          root.add(leaf);
        }
      });
    }

    // Scenic offshore islands far out across the water
    for (let z = 0; z < endZ; z += 75) {
      const h = 9 + Math.abs(Math.sin(z) * 8);
      const island = new THREE.Mesh(new THREE.ConeGeometry(16, h, 8), islandMat);
      island.scale.set(1.6, 1.0, 2.2);
      island.position.set(roadHalf + 85 + Math.abs(Math.cos(z) * 20), h / 2 - 0.5, z);
      root.add(island);
    }
  }

  // 3. Golden Sunset Canyon (Dunes, Terraced Red Rock Mesas, Desert Cacti — Zero Road Clipping!)
  private static buildDesertEnvironment(
    root: THREE.Group,
    length: number,
    roadHalf: number,
    gridBack: number = 75,
  ) {
    this.addSunAndClouds(root, length, 0xfef08a, 34);

    const mesaRockMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9, flatShading: true });
    const mesaBandMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.9, flatShading: true });
    const cactusMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 });

    const startZ = -gridBack - 10;
    const endZ = length + 60;

    for (let z = startZ; z < endZ; z += 18) {
      [-1, 1].forEach((side, idx) => {
        // Saguaro cacti safely on desert verge/dunes
        const cx = side * (roadHalf + 6.8 + (Math.abs(z * 7 + idx) % 6));
        const cy = this.sampleTerrainHeight('desert_dunes', Math.abs(cx), z, roadHalf);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 3.3, 8), cactusMat);
        trunk.position.set(cx, cy + 1.65, z);
        const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 1.1, 8), cactusMat);
        armL.position.set(cx + 0.42, cy + 2.1, z);
        root.add(trunk, armL);
      });

      // Towering stepped sandstone canyon mesas far off both sides
      if (Math.abs(z) % 36 < 18) {
        [-1, 1].forEach((side, idx) => {
          const mx = side * (roadHalf + 42 + (Math.abs(z) % 14));
          const my = this.sampleTerrainHeight('desert_dunes', Math.abs(mx), z, roadHalf);
          const h = 16 + Math.abs(Math.sin(z + idx) * 14);
          const mesaLower = new THREE.Mesh(new THREE.CylinderGeometry(10, 16, h * 0.65, 7), mesaRockMat);
          mesaLower.position.set(mx, my + h * 0.3, z);
          const mesaTop = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 10, h * 0.4, 7), mesaBandMat);
          mesaTop.position.set(mx, my + h * 0.78, z);
          root.add(mesaLower, mesaTop);
        });
      }
    }
  }

  // 4. Autumn Forest Valley (Lush Rolling Meadows + Rich Autumn Foliage)
  private static buildAutumnForestEnvironment(
    root: THREE.Group,
    length: number,
    roadHalf: number,
    gridBack: number = 75,
  ) {
    this.addSunAndClouds(root, length, 0xfef3c7, 54);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x573b26, roughness: 0.92 });
    const leafColors = [0xdc2626, 0xea580c, 0xd97706, 0xf59e0b, 0x65a30d];

    const startZ = -gridBack - 10;
    const endZ = length + 60;

    for (let z = startZ; z < endZ; z += 11) {
      [-1, 1].forEach((side, idx) => {
        const tx = side * (roadHalf + 6.4 + (Math.abs(z * 11 + idx * 3) % 9));
        const ty = this.sampleTerrainHeight('autumn_forest', Math.abs(tx), z, roadHalf);
        const h = 3.2 + (Math.abs(Math.sin(z + idx)) * 1.4);

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, h, 8), trunkMat);
        trunk.position.set(tx, ty + h / 2, z);
        root.add(trunk);

        const color = leafColors[Math.abs(Math.floor(z / 11) + idx) % leafColors.length];
        const canopyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
        const mainCrown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), canopyMat);
        mainCrown.scale.set(1.15, 0.95, 1.15);
        mainCrown.position.set(tx, ty + h + 1.2, z);
        const sideCrown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), canopyMat);
        sideCrown.position.set(tx + side * 0.9, ty + h + 0.6, z + 0.6);
        root.add(mainCrown, sideCrown);
      });
    }
  }

  // 5. Twilight Ocean Skyway (Elevated Viaduct Piers Over Harbor)
  private static buildCyberHighwayEnvironment(
    root: THREE.Group,
    length: number,
    roadWidth: number,
    gridBack: number = 75,
  ) {
    const startZ = -gridBack;
    const endZ = length + 40;
    const pierMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.5 });

    // Thick elevated viaduct roadbed under-deck
    const deckGeom = new THREE.BoxGeometry(roadWidth + 1.8, 1.4, length + gridBack + 60);
    const deck = new THREE.Mesh(deckGeom, pierMat);
    deck.position.set(0, -0.78, (length - gridBack + 60) / 2);
    root.add(deck);

    for (let z = startZ; z < endZ; z += 24) {
      [-roadWidth / 3, roadWidth / 3].forEach((px) => {
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.1, 6.2, 12), pierMat);
        pier.position.set(px, -3.6, z);
        root.add(pier);
      });
    }
  }

  // 6. Night City Circuit (Textured Lit Skyscrapers)
  private static buildNeonCityEnvironment(
    root: THREE.Group,
    length: number,
    roadHalf: number,
    gridBack: number = 75,
  ) {
    const accents = ['#38bdf8', '#8b5cf6', '#f59e0b', '#10b981'];
    const offset = roadHalf + 6.5;
    const startZ = -gridBack - 10;
    const endZ = length + 60;

    for (let z = startZ; z < endZ; z += 20) {
      const idx = Math.abs(Math.floor(z / 20)) % accents.length;
      const winTex = this.createSkyscraperTexture(accents[idx]);
      const bMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: winTex || undefined,
        roughness: 0.4,
        metalness: 0.65,
      });

      const hL = 20 + Math.abs(Math.sin(z) * 26);
      const wL = 8 + Math.abs(Math.cos(z) * 4);
      const bL = new THREE.Mesh(new THREE.BoxGeometry(wL, hL, 14), bMat);
      bL.position.set(-offset - wL / 2, hL / 2, z);
      root.add(bL);

      const hR = 22 + Math.abs(Math.cos(z * 0.7) * 24);
      const wR = 8 + Math.abs(Math.sin(z * 0.7) * 4);
      const bR = new THREE.Mesh(new THREE.BoxGeometry(wR, hR, 14), bMat);
      bR.position.set(offset + wR / 2, hR / 2, z);
      root.add(bR);
    }
  }
}
