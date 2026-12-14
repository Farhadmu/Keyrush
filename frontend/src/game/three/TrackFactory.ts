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

  static createRoadTexture(isNatural: boolean, theme?: TrackTheme): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Multi-layered asphalt base
    ctx.fillStyle = isNatural ? '#252c38' : '#101726';
    ctx.fillRect(0, 0, 512, 512);

    // Rich aggregate stone grain + subtle asphalt sheen
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const c = isNatural ? Math.floor(32 + Math.random() * 28) : Math.floor(16 + Math.random() * 26);
      ctx.fillStyle = `rgb(${c},${c + 3},${c + 8})`;
      ctx.fillRect(x, y, 1.4, 1.4);
    }

    // Subtle longitudinal rubberized racing grooves
    const grooveAlpha = isNatural ? 0.16 : 0.24;
    ctx.fillStyle = `rgba(8, 12, 22, ${grooveAlpha})`;
    [54, 152, 256, 360, 458].forEach((gx) => {
      ctx.fillRect(gx - 18, 0, 36, 512);
    });

    // Crisp motorsport FIA shoulder kerbs matching biome palette
    for (let y = 0; y < 512; y += 32) {
      const even = (y / 32) % 2 === 0;
      if (theme === 'desert_dunes') {
        ctx.fillStyle = even ? '#fef3c7' : '#c2410c';
      } else if (theme === 'coastal_ocean') {
        ctx.fillStyle = even ? '#f8fafc' : '#0284c7';
      } else if (isNatural) {
        ctx.fillStyle = even ? '#f8fafc' : '#dc2626';
      } else {
        ctx.fillStyle = even ? '#38bdf8' : '#0f172a';
      }
      ctx.fillRect(0, y, 16, 28);
      if (!isNatural && even) {
        ctx.fillStyle = '#8b5cf6';
      }
      ctx.fillRect(496, y, 16, 28);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 16;
    return texture;
  }

  static createOceanTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#0ea5e9');
    grad.addColorStop(0.35, '#0284c7');
    grad.addColorStop(1, '#0369a1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle sunlit ocean wave crests
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const w = 14 + Math.random() * 34;
      ctx.fillStyle = Math.random() > 0.4 ? 'rgba(224, 242, 254, 0.16)' : 'rgba(12, 74, 110, 0.18)';
      ctx.fillRect(x, y, w, 2.2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 16;
    return tex;
  }

  static createCanyonRockTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const bands = ['#7c2d12', '#9a3412', '#c2410c', '#b45309', '#9a3412', '#d97706', '#7c2d12'];
    for (let y = 0; y < 256; y += 16) {
      ctx.fillStyle = bands[(y / 16) % bands.length];
      ctx.fillRect(0, y, 256, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, y + 13, 256, 3);
    }
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = 'rgba(254, 215, 170, 0.08)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 8, 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  static createSkyscraperTexture(accentHex: string): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#060a14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    // Architectural glass facade bays
    for (let y = 12; y < 500; y += 18) {
      const floorBandLit = Math.random() > 0.85;
      for (let x = 10; x < 246; x += 18) {
        const lit = floorBandLit || Math.random() > 0.34;
        if (lit) {
          const r = Math.random();
          ctx.fillStyle = r > 0.72 ? accentHex : r > 0.45 ? '#e0f2fe' : '#fef3c7';
        } else {
          ctx.fillStyle = '#131d31';
        }
        ctx.fillRect(x, y, 11, 10);
      }
      // Subtle floor mullion divider
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.fillRect(0, y + 12, 256, 2);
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

    const roadTexture = this.createRoadTexture(isNatural, theme);
    if (roadTexture) {
      roadTexture.repeat.set(1, totalRoadLength / 6);
      roadMat.map = roadTexture;
      root.userData.roadTexture = roadTexture;
    }

    const road = new THREE.Mesh(roadGeom, roadMat);
    road.position.set(0, 0, roadCenterZ);
    road.receiveShadow = true;
    root.add(road);

    // 4. Crisp White/Gold Edge Shoulder Markings + Reflective Cat-Eye Studs
    [-roadHalf + 0.35, roadHalf - 0.35].forEach((x) => {
      const edgeGeom = new THREE.PlaneGeometry(0.2, totalRoadLength);
      edgeGeom.rotateX(-Math.PI / 2);
      const edgeMat = new THREE.MeshBasicMaterial({ color: isNatural ? 0xfacc15 : 0x38bdf8 });
      const edge = new THREE.Mesh(edgeGeom, edgeMat);
      edge.position.set(x, 0.012, roadCenterZ);
      root.add(edge);
    });

    // Instanced emissive road cat-eye studs along shoulders & lane borders
    const studCount = Math.floor((totalRoadLength / 10) * 2);
    const studGeom = new THREE.BoxGeometry(0.14, 0.035, 0.22);
    const studMat = new THREE.MeshBasicMaterial({ color: isNatural ? 0xfef08a : 0x38bdf8 });
    const studs = new THREE.InstancedMesh(studGeom, studMat, studCount);
    const dummy = new THREE.Object3D();
    let sIdx = 0;
    const studStartZ = -gridBack + 5;
    for (let sz = studStartZ; sz < length + 50 && sIdx + 1 < studCount; sz += 10) {
      [-roadHalf + 0.55, roadHalf - 0.55].forEach((sx) => {
        dummy.position.set(sx, 0.02, sz);
        dummy.updateMatrix();
        studs.setMatrixAt(sIdx++, dummy.matrix);
      });
    }
    studs.count = sIdx;
    root.add(studs);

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

      // Expansive sparkling turquoise ocean with procedural wave texture
      const oceanGeom = new THREE.PlaneGeometry(360, totalRoadLength + 240);
      oceanGeom.rotateX(-Math.PI / 2);
      const oceanTex = this.createOceanTexture();
      if (oceanTex) oceanTex.repeat.set(6, totalRoadLength / 28);
      const ocean = new THREE.Mesh(
        oceanGeom,
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: oceanTex || undefined,
          roughness: 0.14,
          metalness: 0.52,
        }),
      );
      ocean.position.set(roadHalf + 200, -0.18, roadCenterZ);
      root.add(ocean);
    }
  }

  // --- Distance Gantry Builder (Architectural Truss + Diagonal Buttresses + LED Accents) ---
  private static buildDistanceGantry(
    root: THREE.Group,
    roadWidth: number,
    zPos: number,
    text: string,
    subText?: string,
  ) {
    const gantry = new THREE.Group();
    gantry.position.set(0, 0, zPos);
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.84 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.72 });
    const accentLed = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const gantryY = 6.5;

    [-roadWidth / 2 - 1.5, roadWidth / 2 + 1.5].forEach((x) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.9), darkMat);
      base.position.set(x, 0.27, 0);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.26, gantryY + 0.3, 12), steelMat);
      pillar.position.set(x, (gantryY + 0.3) / 2, 0);
      // Angled rear support strut
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6, 0.14), darkMat);
      strut.position.set(x + Math.sign(x) * 0.5, 1.8, 0);
      strut.rotation.z = Math.sign(x) * 0.26;
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.8, 0.08), accentLed);
      ledStrip.position.set(x - Math.sign(x) * 0.22, 3.2, -0.18);
      gantry.add(base, pillar, strut, ledStrip);
    });

    const upperTruss = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 3.6, 0.24, 0.40), steelMat);
    upperTruss.position.set(0, gantryY + 0.22, 0);
    const lowerTruss = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 3.6, 0.18, 0.34), darkMat);
    lowerTruss.position.set(0, gantryY - 0.18, 0);
    gantry.add(upperTruss, lowerTruss);

    const signTex = this.createDistanceSignTexture(text, subText);
    if (signTex) {
      const signGeom = new THREE.PlaneGeometry(Math.min(roadWidth * 0.62, 12.8), 1.95);
      const signMat = new THREE.MeshBasicMaterial({ map: signTex, side: THREE.FrontSide });

      const signFront = new THREE.Mesh(signGeom, signMat);
      signFront.position.set(0, gantryY, -0.22);
      signFront.rotateY(Math.PI);
      gantry.add(signFront);

      const signBack = new THREE.Mesh(signGeom, signMat);
      signBack.position.set(0, gantryY, 0.22);
      gantry.add(signBack);
    }

    root.add(gantry);
  }

  // --- Start Gantry Builder (Motorsport Overhead Bridge + Signal Housings) ---
  private static buildStartGantry(root: THREE.Group, roadWidth: number) {
    const gantry = new THREE.Group();
    gantry.position.set(0, 0, 0);

    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.30, metalness: 0.85 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.78 });
    const cyanLed = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const gantryY = 6.3;

    [-roadWidth / 2 - 1.5, roadWidth / 2 + 1.5].forEach((x) => {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 1.0), darkMat);
      plinth.position.set(x, 0.3, 0);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, gantryY + 0.4, 14), steelMat);
      pillar.position.set(x, (gantryY + 0.4) / 2, 0);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.8, 0.16), darkMat);
      brace.position.set(x + Math.sign(x) * 0.52, 1.85, 0);
      brace.rotation.z = Math.sign(x) * 0.25;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.2, 0.08), cyanLed);
      strip.position.set(x - Math.sign(x) * 0.24, 3.2, -0.18);
      gantry.add(plinth, pillar, brace, strip);
    });

    // Multi-rail Motorsport Steel Truss
    const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 3.8, 0.28, 0.44), steelMat);
    upperBeam.position.set(0, gantryY + 0.22, 0);
    const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 3.8, 0.22, 0.36), darkMat);
    lowerBeam.position.set(0, gantryY - 0.16, 0);
    const headerStrip = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 3.2, 0.07, 0.46), cyanLed);
    headerStrip.position.set(0, gantryY + 0.38, 0);
    gantry.add(upperBeam, lowerBeam, headerStrip);

    const startLights: THREE.Mesh[] = [];
    [-2.0, 0, 2.0].forEach((xOffset, idx) => {
      const lightBox = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.36), darkMat);
      lightBox.position.set(xOffset, gantryY - 0.58, 0);
      gantry.add(lightBox);

      const colors = [0xef4444, 0xf59e0b, 0x22c55e];
      const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 14, 14),
        new THREE.MeshBasicMaterial({ color: colors[idx] }),
      );
      lens.position.set(xOffset, gantryY - 0.58, -0.19);
      gantry.add(lens);
      startLights.push(lens);
    });

    root.userData.startLights = startLights;

    const lineGeom = new THREE.PlaneGeometry(roadWidth, 0.9);
    lineGeom.rotateX(-Math.PI / 2);
    const line = new THREE.Mesh(lineGeom, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    line.position.set(0, 0.02, 0);
    gantry.add(line);

    root.add(gantry);
  }

  // --- Finish Line Arch Builder (Grand Prix Monumental Pylon Portal) ---
  private static buildFinishArch(root: THREE.Group, roadWidth: number, length: number) {
    const arch = new THREE.Group();
    arch.position.set(0, 0, length);

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.28, metalness: 0.88 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.7 });
    const towerH = 8.4;

    [-roadWidth / 2 - 1.8, roadWidth / 2 + 1.8].forEach((x, idx) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.8, 1.25), darkMat);
      base.position.set(x, 0.4, 0);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.50, towerH, 16), metalMat);
      pillar.position.set(x, towerH / 2, 0);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.38, 0.55, 16), darkMat);
      crown.position.set(x, towerH + 0.15, 0);
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 14, 14),
        new THREE.MeshBasicMaterial({ color: idx === 0 ? 0x22c55e : 0x38bdf8 }),
      );
      beacon.position.set(x, towerH + 0.65, 0);
      const pylonLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, towerH - 1.2, 0.12),
        new THREE.MeshBasicMaterial({ color: idx === 0 ? 0x22c55e : 0x38bdf8 }),
      );
      pylonLed.position.set(x - Math.sign(x) * 0.42, towerH / 2, -0.2);
      arch.add(base, pillar, crown, beacon, pylonLed);
    });

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 4.6, 1.25, 0.92), metalMat);
    bridge.position.set(0, 6.7, 0);
    arch.add(bridge);

    const finishTex = this.createFinishSignTexture();
    if (finishTex) {
      const boardWidth = Math.min(roadWidth * 0.82, 16.5);
      const boardGeom = new THREE.PlaneGeometry(boardWidth, 2.5);
      const boardMat = new THREE.MeshBasicMaterial({ map: finishTex, side: THREE.FrontSide });

      const boardFront = new THREE.Mesh(boardGeom, boardMat);
      boardFront.position.set(0, 6.7, -0.49);
      boardFront.rotateY(Math.PI);
      arch.add(boardFront);

      const boardBack = new THREE.Mesh(boardGeom, boardMat);
      boardBack.position.set(0, 6.7, 0.49);
      arch.add(boardBack);
    }

    const checkeredTex = this.createCheckeredFinishTexture();
    const checkeredGeom = new THREE.PlaneGeometry(roadWidth, 4.8);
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
      new THREE.SphereGeometry(13, 28, 24),
      new THREE.MeshBasicMaterial({ color: sunColor, fog: false }),
    );
    sunCore.position.set(36, sunY, length + 195);
    root.add(sunCore);

    const sunHalo = new THREE.Mesh(
      new THREE.SphereGeometry(24, 24, 20),
      new THREE.MeshBasicMaterial({ color: sunColor, transparent: true, opacity: 0.25, fog: false }),
    );
    sunHalo.position.copy(sunCore.position);
    root.add(sunHalo);

    const sunOuterGlow = new THREE.Mesh(
      new THREE.SphereGeometry(38, 20, 16),
      new THREE.MeshBasicMaterial({ color: sunColor, transparent: true, opacity: 0.09, fog: false }),
    );
    sunOuterGlow.position.copy(sunCore.position);
    root.add(sunOuterGlow);

    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
      fog: false,
    });
    for (let z = -60; z < length + 170; z += 40) {
      const cx = (z % 80 === 0 ? -1 : 1) * (26 + Math.abs(Math.sin(z * 0.7) * 46));
      const cy = 36 + Math.abs(Math.cos(z * 0.35) * 14);
      const puffGroup = new THREE.Group();
      puffGroup.position.set(cx, cy, z);
      [-4.6, -1.2, 1.8, 4.8].forEach((ox, idx) => {
        const s = idx === 1 || idx === 2 ? 5.0 : 3.4;
        const p = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), cloudMat);
        p.scale.set(1.65, 0.68, 1.15);
        p.position.set(ox, idx === 1 ? 1.4 : idx === 2 ? 0.9 : 0, 0);
        puffGroup.add(p);
      });
      root.add(puffGroup);
    }
  }

  private static addScenicVergeFence(
    root: THREE.Group,
    roadHalf: number,
    startZ: number,
    endZ: number,
    fenceOffset: number,
    postColor: number,
    railColor: number,
  ) {
    const postMat = new THREE.MeshStandardMaterial({ color: postColor, roughness: 0.85 });
    const railMat = new THREE.MeshStandardMaterial({ color: railColor, roughness: 0.78 });
    const step = 6;
    const postCount = Math.ceil((endZ - startZ) / step) * 2 + 4;
    const postGeom = new THREE.BoxGeometry(0.14, 0.95, 0.14);
    const posts = new THREE.InstancedMesh(postGeom, postMat, postCount);
    const dummy = new THREE.Object3D();
    let idx = 0;

    for (let z = startZ; z <= endZ && idx + 1 < postCount; z += step) {
      [-roadHalf - fenceOffset, roadHalf + fenceOffset].forEach((fx) => {
        dummy.position.set(fx, 0.45, z);
        dummy.updateMatrix();
        posts.setMatrixAt(idx++, dummy.matrix);
      });
    }
    posts.count = idx;
    root.add(posts);

    const len = endZ - startZ;
    const centerZ = (startZ + endZ) / 2;
    [-roadHalf - fenceOffset, roadHalf + fenceOffset].forEach((fx) => {
      [0.42, 0.76].forEach((ry) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, len), railMat);
        rail.position.set(fx, ry, centerZ);
        root.add(rail);
      });
    });
  }

  private static addPineTree(root: THREE.Group, x: number, y: number, z: number, scale: number = 1) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * scale, 0.30 * scale, 2.4 * scale, 7),
      new THREE.MeshStandardMaterial({ color: 0x4a2e16, roughness: 0.92 }),
    );
    trunk.position.set(x, y + 1.2 * scale, z);
    root.add(trunk);

    const greens = [0x064e3b, 0x065f46, 0x047857, 0x10b981];
    [
      { r: 1.9, h: 2.8, dy: 3.0 },
      { r: 1.48, h: 2.4, dy: 4.5 },
      { r: 1.05, h: 2.0, dy: 5.8 },
      { r: 0.62, h: 1.5, dy: 6.9 },
    ].forEach((tier, i) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(tier.r * scale, tier.h * scale, 8),
        new THREE.MeshStandardMaterial({ color: greens[i], roughness: 0.84 }),
      );
      cone.position.set(x, y + tier.dy * scale, z);
      root.add(cone);
    });
  }

  // 1. Alpine Mountain Pass (Towering Snow-Capped Alpine Peaks, Timber Fence, Boulders & Pine Forests)
  private static buildMountainEnvironment(
    root: THREE.Group,
    length: number,
    roadHalf: number,
    gridBack: number = 75,
  ) {
    this.addSunAndClouds(root, length, 0xfef08a, 58);

    const startZ = -gridBack - 10;
    const endZ = length + 75;
    const treeMinX = roadHalf + 6.4;

    this.addScenicVergeFence(root, roadHalf, startZ, endZ, 3.8, 0x5c3a21, 0x7c4d2b);

    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92, flatShading: true });
    const graniteMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.90, flatShading: true });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65, flatShading: true });

    for (let z = startZ; z < endZ; z += 10) {
      [-1, 1].forEach((side, idx) => {
        // Dense foreground pine forest anchored cleanly on mountain slope
        const tx = side * (treeMinX + ((Math.abs(z * 13 + idx * 5) % 8)));
        const ty = this.sampleTerrainHeight('mountain_peak', Math.abs(tx), z, roadHalf);
        const s = 0.85 + ((Math.abs(z * 7 + idx) % 6) * 0.14);
        this.addPineTree(root, tx, ty, z + idx * 3, s);

        if (Math.abs(z) % 20 < 10) {
          const tx2 = side * (treeMinX + 10 + ((Math.abs(z * 3 + idx) % 12)));
          const ty2 = this.sampleTerrainHeight('mountain_peak', Math.abs(tx2), z + 3, roadHalf);
          this.addPineTree(root, tx2, ty2, z + 3, s * 1.18);
        }

        // Scattered alpine boulders on outer edge
        if (Math.abs(z) % 30 < 10) {
          const bx = side * (roadHalf + 5.9 + (idx * 1.4));
          const by = this.sampleTerrainHeight('mountain_peak', Math.abs(bx), z, roadHalf);
          const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85 + idx * 0.3, 0), rockMat);
          boulder.scale.set(1.3, 0.75, 1.1);
          boulder.position.set(bx, by + 0.35, z + 2);
          boulder.rotation.y = z * 0.4;
          root.add(boulder);
        }
      });

      // Dramatic Towering Snow-Capped Alpine Hero Peaks flanking valley
      if (Math.abs(z) % 50 < 10) {
        [-1, 1].forEach((side, idx) => {
          const mx = side * (roadHalf + 78 + ((Math.abs(z * 5 + idx) % 24)));
          const baseH = 38 + Math.abs(Math.sin(z * 0.17 + idx) * 26);
          const baseR = 26 + Math.abs(Math.cos(z * 0.23) * 10);

          const rockPeak = new THREE.Mesh(new THREE.ConeGeometry(baseR, baseH, 7), graniteMat);
          rockPeak.position.set(mx, baseH * 0.42, z);
          rockPeak.rotation.y = z * 0.15;

          const snowCapH = baseH * 0.44;
          const snowCap = new THREE.Mesh(new THREE.ConeGeometry(baseR * 0.45, snowCapH, 7), snowMat);
          snowCap.position.set(mx, baseH * 0.72, z);
          snowCap.rotation.y = rockPeak.rotation.y;

          root.add(rockPeak, snowCap);
        });
      }
    }
  }

  // 2. Pacific Coastal Ocean Drive (Curved Coconut Palms, Beach Boardwalk, Lighthouse & Sea Stacks)
  private static buildCoastalOceanEnvironment(
    root: THREE.Group,
    length: number,
    roadHalf: number,
    gridBack: number = 75,
  ) {
    this.addSunAndClouds(root, length, 0xfde047, 52);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.68 });
    const darkFrondMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 });
    const stackMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9, flatShading: true });
    const islandMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 });

    const startZ = -gridBack - 10;
    const endZ = length + 70;

    // Scenic timber ocean boardwalk fence along coastal shoulder
    this.addScenicVergeFence(root, roadHalf, startZ, endZ, 3.6, 0x92400e, 0xd97706);

    for (let z = startZ; z < endZ; z += 13) {
      // Multi-segment gracefully curved coconut palms on left cliffs & right beach edge
      [-roadHalf - 4.7, roadHalf + 5.0].forEach((px, sideIdx) => {
        const lean = sideIdx === 0 ? 0.16 : -0.18;
        const trunkSeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.8, 8), trunkMat);
        trunkSeg1.position.set(px, 1.35, z);
        trunkSeg1.rotation.z = lean * 0.5;
        const trunkSeg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 3.0, 8), trunkMat);
        const topX = px - lean * 1.45;
        trunkSeg2.position.set(px - lean * 0.85, 4.05, z);
        trunkSeg2.rotation.z = lean * 1.25;
        root.add(trunkSeg1, trunkSeg2);

        const crownGroup = new THREE.Group();
        crownGroup.position.set(topX, 5.45, z);
        for (let a = 0; a < 8; a++) {
          const arm = new THREE.Group();
          arm.rotation.y = (a * Math.PI * 2) / 8 + z * 0.12;
          const innerLeaf = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, 0.07, 0.38),
            a % 2 === 0 ? frondMat : darkFrondMat,
          );
          innerLeaf.position.set(0.75, 0.12, 0);
          innerLeaf.rotation.z = 0.12;
          const outerLeaf = new THREE.Mesh(
            new THREE.BoxGeometry(1.4, 0.06, 0.30),
            a % 2 === 0 ? frondMat : darkFrondMat,
          );
          outerLeaf.position.set(1.95, -0.25, 0);
          outerLeaf.rotation.z = -0.45;
          arm.add(innerLeaf, outerLeaf);
          crownGroup.add(arm);
        }
        root.add(crownGroup);
      });

      // Colorful beach parasols along sunny sand shoreline
      if (Math.abs(z) % 39 < 13) {
        const umbX = roadHalf + 11 + (Math.abs(z) % 5);
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc }),
        );
        pole.position.set(umbX, 1.0, z + 3);
        const canopyColor = Math.abs(Math.floor(z / 13)) % 2 === 0 ? 0xef4444 : 0x06b6d4;
        const canopy = new THREE.Mesh(
          new THREE.ConeGeometry(1.5, 0.6, 8),
          new THREE.MeshStandardMaterial({ color: canopyColor, roughness: 0.7 }),
        );
        canopy.position.set(umbX, 2.15, z + 3);
        root.add(pole, canopy);
      }
    }

    // Offshore Sea Stacks, Scenic Lush Islands & Red/White Coastal Lighthouse
    for (let z = 0; z < endZ; z += 70) {
      const h = 11 + Math.abs(Math.sin(z) * 10);
      const island = new THREE.Mesh(new THREE.ConeGeometry(18, h, 8), islandMat);
      island.scale.set(1.7, 1.0, 2.3);
      island.position.set(roadHalf + 88 + Math.abs(Math.cos(z) * 24), h / 2 - 0.5, z);
      root.add(island);

      const seaStack = new THREE.Mesh(new THREE.DodecahedronGeometry(4.5, 0), stackMat);
      seaStack.scale.set(1.1, 2.2, 1.2);
      seaStack.position.set(roadHalf + 38 + Math.abs(Math.sin(z * 2) * 12), 2.5, z + 28);
      root.add(seaStack);
    }

    // Iconic Coastal Lighthouse near finish stretch
    const lhX = roadHalf + 42;
    const lhZ = Math.max(80, length - 45);
    const lhRock = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7.5, 2.5, 8), stackMat);
    lhRock.position.set(lhX, 0.8, lhZ);
    const lhWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const lhRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
    [0, 1, 2, 3].forEach((tier) => {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(1.8 - tier * 0.2, 2.0 - tier * 0.2, 3.0, 14),
        tier % 2 === 0 ? lhWhiteMat : lhRedMat,
      );
      seg.position.set(lhX, 3.4 + tier * 3.0, lhZ);
      root.add(seg);
    });
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(1.2, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    lantern.position.set(lhX, 14.8, lhZ);
    root.add(lhRock, lantern);
  }

  // 3. Golden Sunset Canyon (Stratified Red-Rock Mesas, Monumental Canyon Arches & Multi-Arm Cacti)
  private static buildDesertEnvironment(
    root: THREE.Group,
    length: number,
    roadHalf: number,
    gridBack: number = 75,
  ) {
    this.addSunAndClouds(root, length, 0xfef08a, 34);

    const rockTex = this.createCanyonRockTexture();
    const mesaMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: rockTex || undefined,
      roughness: 0.88,
      flatShading: true,
    });
    const mesaCapMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9, flatShading: true });
    const boulderMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.92, flatShading: true });
    const cactusMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });

    const startZ = -gridBack - 10;
    const endZ = length + 70;

    for (let z = startZ; z < endZ; z += 16) {
      [-1, 1].forEach((side, idx) => {
        // Multi-arm Saguaro Cacti anchored cleanly outside roadHalf + 6.8m
        const cx = side * (roadHalf + 6.8 + (Math.abs(z * 7 + idx) % 7));
        const cy = this.sampleTerrainHeight('desert_dunes', Math.abs(cx), z, roadHalf);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.25, 3.6, 8), cactusMat);
        trunk.position.set(cx, cy + 1.8, z);
        const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 1.3, 8), cactusMat);
        armL.position.set(cx + 0.44, cy + 2.25, z);
        const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 1.0, 8), cactusMat);
        armR.position.set(cx - 0.40, cy + 1.85, z);
        root.add(trunk, armL, armR);

        // Sandstone rock cluster on sandy verge
        if (Math.abs(z) % 32 < 16) {
          const rx = side * (roadHalf + 5.8);
          const ry = this.sampleTerrainHeight('desert_dunes', Math.abs(rx), z + 5, roadHalf);
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), boulderMat);
          rock.scale.set(1.5, 0.7, 1.2);
          rock.position.set(rx, ry + 0.35, z + 5);
          root.add(rock);
        }
      });

      // Towering Stratified Canyon Mesas & Buttes
      if (Math.abs(z) % 32 < 16) {
        [-1, 1].forEach((side, idx) => {
          const mx = side * (roadHalf + 44 + (Math.abs(z) % 18));
          const my = this.sampleTerrainHeight('desert_dunes', Math.abs(mx), z, roadHalf);
          const h = 20 + Math.abs(Math.sin(z + idx) * 18);
          const mesaLower = new THREE.Mesh(new THREE.CylinderGeometry(12, 19, h * 0.62, 8), mesaMat);
          mesaLower.position.set(mx, my + h * 0.3, z);
          const mesaMid = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 12, h * 0.26, 8), mesaMat);
          mesaMid.position.set(mx, my + h * 0.72, z);
          const mesaTop = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 9.5, h * 0.16, 8), mesaCapMat);
          mesaTop.position.set(mx, my + h * 0.90, z);
          root.add(mesaLower, mesaMid, mesaTop);
        });
      }

      // Dramatic Monumental Red-Rock Natural Arch spanning outer canyon dunes
      if (Math.abs(z) % 96 < 16) {
        const side = Math.floor(z / 96) % 2 === 0 ? -1 : 1;
        const ax = side * (roadHalf + 34);
        const ay = this.sampleTerrainHeight('desert_dunes', Math.abs(ax), z, roadHalf);
        const stoneArch = new THREE.Mesh(new THREE.TorusGeometry(14, 2.6, 7, 14, Math.PI), mesaMat);
        stoneArch.position.set(ax, ay + 2, z + 8);
        stoneArch.rotation.y = Math.PI / 2 + side * 0.25;
        root.add(stoneArch);
      }
    }
  }

  // 4. Autumn Forest Valley (Crimson Maples + White-Bark Birch Trees, Rustic Stone/Timber Fence & Foliage)
  private static buildAutumnForestEnvironment(
    root: THREE.Group,
    length: number,
    roadHalf: number,
    gridBack: number = 75,
  ) {
    this.addSunAndClouds(root, length, 0xfef3c7, 54);

    const startZ = -gridBack - 10;
    const endZ = length + 70;

    this.addScenicVergeFence(root, roadHalf, startZ, endZ, 3.8, 0x64748b, 0x92400e);

    const darkTrunkMat = new THREE.MeshStandardMaterial({ color: 0x573b26, roughness: 0.92 });
    const birchTrunkMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 });
    const leafColors = [0xdc2626, 0xea580c, 0xd97706, 0xf59e0b, 0xb91c1c, 0x65a30d];
    const boulderMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9, flatShading: true });

    for (let z = startZ; z < endZ; z += 10) {
      [-1, 1].forEach((side, idx) => {
        const tx = side * (roadHalf + 6.4 + (Math.abs(z * 11 + idx * 3) % 10));
        const ty = this.sampleTerrainHeight('autumn_forest', Math.abs(tx), z, roadHalf);
        const h = 3.4 + Math.abs(Math.sin(z + idx)) * 1.6;
        const isBirch = Math.abs(Math.floor(z / 10) + idx) % 3 === 0;

        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.17, 0.27, h, 8),
          isBirch ? birchTrunkMat : darkTrunkMat,
        );
        trunk.position.set(tx, ty + h / 2, z);
        root.add(trunk);

        const color = isBirch
          ? 0xfacc15
          : leafColors[Math.abs(Math.floor(z / 10) + idx) % leafColors.length];
        const canopyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.84 });
        const mainCrown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.35, 1), canopyMat);
        mainCrown.scale.set(1.18, 0.95, 1.18);
        mainCrown.position.set(tx, ty + h + 1.25, z);
        const sideCrown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 1), canopyMat);
        sideCrown.position.set(tx + side * 0.95, ty + h + 0.65, z + 0.6);
        const topCrown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), canopyMat);
        topCrown.position.set(tx - side * 0.4, ty + h + 2.2, z - 0.3);
        root.add(mainCrown, sideCrown, topCrown);

        // Second deep forest tier & mossy boulder outcrops
        if (Math.abs(z) % 20 < 10) {
          const tx2 = side * (roadHalf + 18 + (Math.abs(z * 3 + idx) % 10));
          const ty2 = this.sampleTerrainHeight('autumn_forest', Math.abs(tx2), z + 4, roadHalf);
          const deepTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 4.2, 7), darkTrunkMat);
          deepTrunk.position.set(tx2, ty2 + 2.1, z + 4);
          const deepCrown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.7, 1), canopyMat);
          deepCrown.position.set(tx2, ty2 + 5.1, z + 4);
          root.add(deepTrunk, deepCrown);
        }

        if (Math.abs(z) % 30 < 10) {
          const bx = side * (roadHalf + 5.8);
          const by = this.sampleTerrainHeight('autumn_forest', Math.abs(bx), z + 5, roadHalf);
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), boulderMat);
          rock.scale.set(1.4, 0.7, 1.1);
          rock.position.set(bx, by + 0.32, z + 5);
          root.add(rock);
        }
      });
    }
  }

  // 5. Twilight Ocean Skyway (Soaring Cable-Stayed Bridge Pylons, Fanned Stay Cables & Distant Harbor Skyline)
  private static buildCyberHighwayEnvironment(
    root: THREE.Group,
    length: number,
    roadWidth: number,
    gridBack: number = 75,
  ) {
    const startZ = -gridBack;
    const endZ = length + 50;
    const roadHalf = roadWidth / 2;
    const pierMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.58 });
    const pylonMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.36, metalness: 0.72 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.9 });
    const deckUnderMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const beaconRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    // Thick elevated viaduct girder under-deck + under-deck cyan accent rails
    const totalLen = length + gridBack + 60;
    const centerZ = (length - gridBack + 60) / 2;
    const deckGeom = new THREE.BoxGeometry(roadWidth + 2.2, 1.5, totalLen);
    const deck = new THREE.Mesh(deckGeom, pierMat);
    deck.position.set(0, -0.82, centerZ);
    root.add(deck);

    [-roadHalf - 0.9, roadHalf + 0.9].forEach((gx) => {
      const glowRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, totalLen), deckUnderMat);
      glowRail.position.set(gx, -0.25, centerZ);
      root.add(glowRail);
    });

    // Concrete harbor support piers
    for (let z = startZ; z < endZ; z += 24) {
      [-roadWidth / 3, roadWidth / 3].forEach((px) => {
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.15, 6.2, 12), pierMat);
        pier.position.set(px, -3.6, z);
        root.add(pier);
      });
    }

    // Iconic Cable-Stayed A-Frame Bridge Pylons every ~96m with diagonal fanned stay cables
    const towerH = 26;
    for (let z = 30; z < length + 20; z += 96) {
      const pylonGroup = new THREE.Group();
      pylonGroup.position.set(0, 0, z);

      [-roadHalf - 1.6, roadHalf + 1.6].forEach((px, sideIdx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.1, towerH + 6, 1.5), pylonMat);
        leg.position.set(px, (towerH - 6) / 2, 0);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), beaconRed);
        beacon.position.set(px, towerH + 0.4, 0);
        pylonGroup.add(leg, beacon);

        // Diagonal tensioned steel stay cables fanning forward and backward to bridge deck edge
        const anchorTop = new THREE.Vector3(px, towerH - 2.2, 0);
        [-34, -22, -12, 12, 22, 34].forEach((dz) => {
          const anchorDeck = new THREE.Vector3(px - (sideIdx === 0 ? -0.4 : 0.4), 0.35, dz);
          const dir = new THREE.Vector3().subVectors(anchorDeck, anchorTop);
          const dist = dir.length();
          const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, dist, 6), cableMat);
          cable.position.copy(anchorTop).addScaledVector(dir, 0.5);
          cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
          pylonGroup.add(cable);
        });
      });

      const upperCross = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 4.4, 1.2, 1.3), pylonMat);
      upperCross.position.set(0, towerH - 1.8, 0);
      const midCross = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 3.8, 0.9, 1.1), pylonMat);
      midCross.position.set(0, 11.5, 0);
      pylonGroup.add(upperCross, midCross);

      root.add(pylonGroup);
    }

    // Distant illuminated twilight harbor city skyline silhouettes across the water
    const cityMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    for (let z = startZ; z < endZ + 80; z += 26) {
      [-1, 1].forEach((side, idx) => {
        const cx = side * (roadHalf + 85 + (Math.abs(z * 3 + idx) % 30));
        const h = 18 + Math.abs(Math.sin(z * 0.4 + idx) * 28);
        const tower = new THREE.Mesh(new THREE.BoxGeometry(10, h, 12), cityMat);
        tower.position.set(cx, h / 2 - 6.5, z);
        const roofBand = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.5, 12.2), winGlowMat);
        roofBand.position.set(cx, h - 7.5, z);
        root.add(tower, roofBand);
      });
    }
  }

  // 6. Night City Circuit (Multi-Tier Stepped Cyberpunk Skyscrapers, Skybridges & Illuminated Towers)
  private static buildNeonCityEnvironment(
    root: THREE.Group,
    length: number,
    roadHalf: number,
    gridBack: number = 75,
  ) {
    const accents = ['#38bdf8', '#8b5cf6', '#f59e0b', '#10b981'];
    const accentHexNums = [0x38bdf8, 0x8b5cf6, 0xf59e0b, 0x10b981];
    const offset = roadHalf + 6.5;
    const startZ = -gridBack - 10;
    const endZ = length + 70;
    const crownSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.8 });

    for (let z = startZ; z < endZ; z += 20) {
      const idx = Math.abs(Math.floor(z / 20)) % accents.length;
      const winTex = this.createSkyscraperTexture(accents[idx]);
      const bMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: winTex || undefined,
        roughness: 0.36,
        metalness: 0.68,
      });
      const neonMat = new THREE.MeshBasicMaterial({ color: accentHexNums[idx] });

      // Stepped Left & Right Towers with Podium, Setback Crown, Neon Trim & Spire Antenna
      [-1, 1].forEach((side, sideIdx) => {
        const hMain = (sideIdx === 0 ? 22 : 24) + Math.abs(Math.sin(z + sideIdx) * 26);
        const wMain = 9 + Math.abs(Math.cos(z * (sideIdx + 1) * 0.7) * 4);
        const bx = side * (offset + wMain / 2);

        const mainTower = new THREE.Mesh(new THREE.BoxGeometry(wMain, hMain, 14), bMat);
        mainTower.position.set(bx, hMain / 2, z);

        const setbackH = 5.5 + (Math.abs(Math.cos(z)) * 4);
        const setback = new THREE.Mesh(new THREE.BoxGeometry(wMain * 0.7, setbackH, 10), crownSteelMat);
        setback.position.set(bx, hMain + setbackH / 2, z);

        const crownLight = new THREE.Mesh(new THREE.BoxGeometry(wMain * 0.74, 0.35, 10.4), neonMat);
        crownLight.position.set(bx, hMain + 0.15, z);

        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 5.5, 6), crownSteelMat);
        spire.position.set(bx, hMain + setbackH + 2.7, z);
        const spireTip = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), neonMat);
        spireTip.position.set(bx, hMain + setbackH + 5.5, z);

        root.add(mainTower, setback, crownLight, spire, spireTip);

        // Background high-rise skyline row behind boulevard towers
        if (Math.abs(z) % 40 < 20) {
          const bgH = 38 + Math.abs(Math.sin(z * 1.3 + sideIdx) * 32);
          const bgTower = new THREE.Mesh(new THREE.BoxGeometry(14, bgH, 18), bMat);
          bgTower.position.set(side * (offset + 24), bgH / 2, z + 10);
          root.add(bgTower);
        }
      });

      // Architectural Neon Plaza Totems flanking sidewalk verge
      if (Math.abs(z) % 40 < 20) {
        [-roadHalf - 4.4, roadHalf + 4.4].forEach((tx, tIdx) => {
          const totem = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 0.45), crownSteelMat);
          totem.position.set(tx, 2.6, z + 10);
          const totemLight = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 4.4, 0.50),
            new THREE.MeshBasicMaterial({ color: accentHexNums[(idx + tIdx) % accents.length] }),
          );
          totemLight.position.set(tx, 2.7, z + 10);
          root.add(totem, totemLight);
        });
      }
    }
  }
}
