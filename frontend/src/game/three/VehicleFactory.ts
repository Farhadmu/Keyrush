import * as THREE from 'three';

export interface VehicleCustomizationConfig {
  paintColor?: string;
  finish?: 'gloss' | 'matte' | 'metallic' | 'chrome' | 'iridescent';
  rimStyle?: 'standard' | 'aeroblade' | 'cybermesh' | 'carbon_deep' | 'hummer_cnc';
  rimColor?: string;
  spoiler?: 'none' | 'sport' | 'gt_wing' | 'cyber_spoiler';
  underglow?: boolean;
  underglowColor?: string;
  nitroFlameColor?: string;
}

export interface VehicleUserData {
  carId: string;
  wheels: THREE.Mesh[];
  frontWheels: THREE.Mesh[];
  rimContainers: THREE.Group[];
  bodyMaterials: THREE.MeshStandardMaterial[];
  rimMaterials: THREE.MeshStandardMaterial[];
  spoilerGroup: THREE.Group;
  underglowLight: THREE.PointLight;
  underglowPlane: THREE.Mesh;
  nitroFlames: THREE.Mesh[];
  headlights: THREE.Mesh[];
  taillights: THREE.Mesh[];
  chassis?: THREE.Group;
  exhaustOffsets?: Array<{ x: number; y: number; z: number }>;
  isSuv?: boolean;
  indicatorGroup?: THREE.Group;
  groundAura?: THREE.Mesh;
  chevronMesh?: THREE.Mesh;
  billboardSprite?: THREE.Sprite;
  isCurrentPlayer?: boolean;
}

type BodyArchitecture =
  | 'prado_suv'
  | 'hummer_ev'
  | 'gt3_coupe'
  | 'defender_90'
  | 'teardrop_mega'
  | 'twin_haunch'
  | 'bmw_i7';

interface VehicleStyleSpec {
  architecture: BodyArchitecture;
  isSuv?: boolean;
  isHummer?: boolean;
  isSedan?: boolean;
  defaultPaint: string;
  defaultFinish: VehicleCustomizationConfig['finish'];
  defaultRimStyle: VehicleCustomizationConfig['rimStyle'];
  defaultRimColor: string;
  defaultSpoiler: VehicleCustomizationConfig['spoiler'];
  hubColor: string;
  caliperColor: string;
  roofTone: 'body' | 'matte_black' | 'carbon_vent';
  exhaustOffsets: Array<{ x: number; y: number; z: number }>;
}

const VEHICLE_SPECS: Record<string, VehicleStyleSpec> = {
  // 1. Land Cruiser Prado J250: Pearl-White 4x4 Rugged Luxury SUV (Photo Match)
  car_cyber_phantom: {
    architecture: 'prado_suv',
    isSuv: true,
    defaultPaint: '#F3F2EE',
    defaultFinish: 'gloss',
    defaultRimStyle: 'cybermesh',
    defaultRimColor: '#2A303B',
    defaultSpoiler: 'none',
    hubColor: '#475569',
    caliperColor: '#475569',
    roofTone: 'body',
    exhaustOffsets: [
      { x: 0.60, y: 0.34, z: -2.06 },
    ],
  },
  // 2. GMC Hummer EV SUV: Moonshot Green Satin 4x4 Electric Super-Truck (Photo Match)
  car_solaris_drift: {
    architecture: 'hummer_ev',
    isSuv: true,
    isHummer: true,
    defaultPaint: '#6B786F',
    defaultFinish: 'matte',
    defaultRimStyle: 'hummer_cnc',
    defaultRimColor: '#CBD5E1',
    defaultSpoiler: 'none',
    hubColor: '#475569',
    caliperColor: '#334155',
    roofTone: 'body',
    exhaustOffsets: [
      { x: 0.64, y: 0.38, z: -2.08 },
    ],
  },
  // 3. Venom Lime RS: Aggressive GT3 Front-Mid Coupe w/ Quad Exhaust & Hood Extractors (Acid Lime)
  car_apex_valkyrie: {
    architecture: 'gt3_coupe',
    defaultPaint: '#A3E635',
    defaultFinish: 'gloss',
    defaultRimStyle: 'standard',
    defaultRimColor: '#1E293B',
    defaultSpoiler: 'gt_wing',
    hubColor: '#334155',
    caliperColor: '#94A3B8',
    roofTone: 'body',
    exhaustOffsets: [
      { x: -0.52, y: 0.24, z: -2.05 },
      { x: -0.36, y: 0.24, z: -2.05 },
      { x: 0.36, y: 0.24, z: -2.05 },
      { x: 0.52, y: 0.24, z: -2.05 },
    ],
  },
  // 4. Land Rover Defender 90: Pangea Green + White Contrast Roof Expedition 4x4 (Photo Match)
  car_titan_apex: {
    architecture: 'defender_90',
    isSuv: true,
    defaultPaint: '#6B7765',
    defaultFinish: 'matte',
    defaultRimStyle: 'carbon_deep',
    defaultRimColor: '#E2E8F0',
    defaultSpoiler: 'none',
    hubColor: '#334155',
    caliperColor: '#475569',
    roofTone: 'body',
    exhaustOffsets: [
      { x: -0.52, y: 0.34, z: -1.96 },
      { x: 0.52, y: 0.34, z: -1.96 },
    ],
  },
  // 5. Aurum Teardrop GT: Scandinavian Bubble-Canopy Megacar w/ Central Oval Exhaust (Champagne Gold)
  car_crimson_fury: {
    architecture: 'teardrop_mega',
    defaultPaint: '#D4B475',
    defaultFinish: 'metallic',
    defaultRimStyle: 'carbon_deep',
    defaultRimColor: '#D4B475',
    defaultSpoiler: 'sport',
    hubColor: '#92400E',
    caliperColor: '#78350F',
    roofTone: 'carbon_vent',
    exhaustOffsets: [
      { x: -0.09, y: 0.26, z: -2.08 },
      { x: 0.09, y: 0.26, z: -2.08 },
    ],
  },
  // 6. Cerulean Apex X: Twin-Haunch Louvered Mid-Engine Supercar w/ Crimson Center Locks (Electric Blue)
  car_neon_viper: {
    architecture: 'twin_haunch',
    defaultPaint: '#0EA5E9',
    defaultFinish: 'gloss',
    defaultRimStyle: 'cybermesh',
    defaultRimColor: '#0F172A',
    defaultSpoiler: 'cyber_spoiler',
    hubColor: '#EF4444',
    caliperColor: '#EF4444',
    roofTone: 'body',
    exhaustOffsets: [
      { x: -0.34, y: 0.34, z: -2.06 },
      { x: 0.34, y: 0.34, z: -2.06 },
    ],
  },
  // 7. BMW i7 M70: Two-Tone Liquid Copper & Sapphire Black Flagship EV Sedan (Photo Match)
  car_bmw_i7: {
    architecture: 'bmw_i7',
    isSedan: true,
    defaultPaint: '#B96B42',
    defaultFinish: 'metallic',
    defaultRimStyle: 'cybermesh',
    defaultRimColor: '#E2E8F0',
    defaultSpoiler: 'none',
    hubColor: '#1E293B',
    caliperColor: '#2563EB',
    roofTone: 'matte_black',
    exhaustOffsets: [
      { x: -0.56, y: 0.25, z: -2.14 },
      { x: 0.56, y: 0.25, z: -2.14 },
    ],
  },
};

export class VehicleFactory {
  /**
   * Builds one of 7 distinct ultra-modern 3D vehicle silhouettes with full live customization support.
   */
  static createVehicle(
    carId: string = 'car_cyber_phantom',
    config: VehicleCustomizationConfig = {},
  ): THREE.Group {
    const normalizedId = carId === 'car_vortex_gt' ? 'car_neon_viper' : carId;
    const spec = VEHICLE_SPECS[normalizedId] || VEHICLE_SPECS.car_cyber_phantom;

    const root = new THREE.Group();
    root.name = `vehicle_${carId}`;

    const bodyMaterials: THREE.MeshStandardMaterial[] = [];
    const rimMaterials: THREE.MeshStandardMaterial[] = [];
    const wheels: THREE.Mesh[] = [];
    const frontWheels: THREE.Mesh[] = [];
    const rimContainers: THREE.Group[] = [];
    const nitroFlames: THREE.Mesh[] = [];
    const headlights: THREE.Mesh[] = [];
    const taillights: THREE.Mesh[] = [];

    const finish = config.finish || spec.defaultFinish || 'gloss';
    const finishParams = this.getFinishParams(finish);
    const paintColor = new THREE.Color(config.paintColor || spec.defaultPaint);

    const mainBodyMat = new THREE.MeshPhysicalMaterial({
      color: paintColor,
      roughness: finishParams.roughness,
      metalness: finishParams.metalness,
      clearcoat: finishParams.clearcoat,
      clearcoatRoughness: finishParams.clearcoatRoughness,
      envMapIntensity: 1.4,
    });
    bodyMaterials.push(mainBodyMat);

    const matteCarbonMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#161B22'),
      roughness: 0.46,
      metalness: 0.35,
      envMapIntensity: 1.0,
    });

    const glossBlackMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#090D14'),
      roughness: 0.14,
      metalness: 0.28,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.3,
    });

    const matteRoofMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#272C35'),
      roughness: 0.58,
      metalness: 0.25,
      envMapIntensity: 0.9,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0B1526'),
      roughness: 0.04,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: spec.architecture === 'teardrop_mega' ? 0.65 : 0.82,
      envMapIntensity: 1.65,
    });

    const interiorSeatMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(
        spec.isSuv ? '#B5A695' : spec.architecture === 'teardrop_mega' ? '#A45A2A' : '#1E293B',
      ),
      roughness: 0.72,
      metalness: 0.06,
    });

    // 1. Build Car-Specific Architectural Shell
    const chassis = new THREE.Group();
    chassis.name = 'chassis';
    if (spec.architecture === 'prado_suv') {
      this.buildPradoSuvChassis(
        chassis,
        mainBodyMat,
        matteCarbonMat,
        glossBlackMat,
        glassMat,
        interiorSeatMat,
        headlights,
        taillights,
      );
    } else if (spec.architecture === 'hummer_ev') {
      this.buildHummerEvChassis(
        chassis,
        mainBodyMat,
        matteCarbonMat,
        glossBlackMat,
        glassMat,
        interiorSeatMat,
        headlights,
        taillights,
      );
    } else if (spec.architecture === 'defender_90') {
      this.buildDefenderSuvChassis(
        chassis,
        mainBodyMat,
        matteCarbonMat,
        glossBlackMat,
        glassMat,
        interiorSeatMat,
        headlights,
        taillights,
      );
    } else if (spec.architecture === 'bmw_i7') {
      this.buildBmwI7Chassis(
        chassis,
        mainBodyMat,
        matteCarbonMat,
        glossBlackMat,
        glassMat,
        interiorSeatMat,
        headlights,
        taillights,
      );
    } else {
      this.buildArchitectureChassis(
        chassis,
        spec,
        mainBodyMat,
        matteCarbonMat,
        glossBlackMat,
        matteRoofMat,
        glassMat,
        interiorSeatMat,
        headlights,
        taillights,
      );
    }
    root.add(chassis);

    // 2. Wheels & Customizable Rim Styles
    const rimStyle = config.rimStyle || spec.defaultRimStyle || 'standard';
    const rimColor = new THREE.Color(config.rimColor || spec.defaultRimColor);
    const rimMat = new THREE.MeshStandardMaterial({
      color: rimColor,
      roughness: 0.2,
      metalness: 0.88,
      envMapIntensity: 1.45,
    });
    rimMaterials.push(rimMat);

    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x222730,
      roughness: 0.85,
      metalness: 0.1,
    });
    const rotorMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.35,
      metalness: 0.85,
    });
    const caliperMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.caliperColor),
      roughness: 0.25,
      metalness: 0.55,
    });
    const hubMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.hubColor),
      roughness: 0.22,
      metalness: 0.72,
    });

    const wheelPositions = spec.isHummer
      ? [
          { x: -1.02, y: 0.45, z: 1.36, isFront: true },
          { x: 1.02, y: 0.45, z: 1.36, isFront: true },
          { x: -1.02, y: 0.45, z: -1.30, isFront: false },
          { x: 1.02, y: 0.45, z: -1.30, isFront: false },
        ]
      : spec.architecture === 'defender_90'
      ? [
          { x: -0.95, y: 0.42, z: 1.18, isFront: true },
          { x: 0.95, y: 0.42, z: 1.18, isFront: true },
          { x: -0.95, y: 0.42, z: -1.18, isFront: false },
          { x: 0.95, y: 0.42, z: -1.18, isFront: false },
        ]
      : spec.isSedan
      ? [
          { x: -0.92, y: 0.36, z: 1.38, isFront: true },
          { x: 0.92, y: 0.36, z: 1.38, isFront: true },
          { x: -0.92, y: 0.36, z: -1.36, isFront: false },
          { x: 0.92, y: 0.36, z: -1.36, isFront: false },
        ]
      : spec.isSuv
      ? [
          { x: -0.94, y: 0.41, z: 1.32, isFront: true },
          { x: 0.94, y: 0.41, z: 1.32, isFront: true },
          { x: -0.94, y: 0.41, z: -1.28, isFront: false },
          { x: 0.94, y: 0.41, z: -1.28, isFront: false },
        ]
      : [
          { x: -0.94, y: 0.34, z: 1.30, isFront: true },
          { x: 0.94, y: 0.34, z: 1.30, isFront: true },
          { x: -0.96, y: 0.36, z: -1.28, isFront: false },
          { x: 0.96, y: 0.36, z: -1.28, isFront: false },
        ];

    wheelPositions.forEach((pos) => {
      const tireRadius = spec.isHummer ? 0.45 : spec.isSuv ? 0.41 : spec.isSedan ? 0.36 : pos.isFront ? 0.34 : 0.36;
      const tireWidth = spec.isHummer ? 0.38 : spec.isSuv ? 0.34 : spec.isSedan ? 0.28 : pos.isFront ? 0.28 : 0.33;
      const sideSign = pos.x < 0 ? -1 : 1;

      const { wheelGroup, rimContainer } = this.buildDetailedWheel(
        tireRadius,
        tireWidth,
        sideSign,
        rimStyle,
        tireMat,
        rimMat,
        rotorMat,
        caliperMat,
        hubMat,
        !!spec.isSuv,
      );
      wheelGroup.position.set(pos.x, pos.y, pos.z);
      wheelGroup.userData = { tireRadius, tireWidth, sideSign, hubColor: spec.hubColor };
      root.add(wheelGroup);
      wheels.push(wheelGroup as unknown as THREE.Mesh);
      rimContainers.push(rimContainer);
      if (pos.isFront) frontWheels.push(wheelGroup as unknown as THREE.Mesh);
    });

    // 3. Customizable Rear Spoiler
    const spoilerGroup = new THREE.Group();
    spoilerGroup.name = 'spoiler_group';
    const initialSpoiler = config.spoiler ?? spec.defaultSpoiler ?? 'sport';
    this.buildSpoiler(spoilerGroup, initialSpoiler, matteCarbonMat, mainBodyMat);
    root.add(spoilerGroup);

    // 4. Underglow Neon
    const underglowActive = config.underglow ?? false;
    const underglowColor = new THREE.Color(config.underglowColor || '#00F0FF');
    const underglowLight = new THREE.PointLight(underglowColor, underglowActive ? 2.4 : 0, 3.8);
    underglowLight.position.set(0, 0.1, 0);
    root.add(underglowLight);

    const underglowPlaneGeom = new THREE.PlaneGeometry(1.6, 3.35);
    underglowPlaneGeom.rotateX(-Math.PI / 2);
    const underglowPlaneMat = new THREE.MeshBasicMaterial({
      color: underglowColor,
      transparent: true,
      opacity: underglowActive ? 0.36 : 0,
      blending: THREE.AdditiveBlending,
    });
    const underglowPlane = new THREE.Mesh(underglowPlaneGeom, underglowPlaneMat);
    underglowPlane.position.set(0, 0.03, 0);
    root.add(underglowPlane);

    // 5. Custom Exhaust Pipes & Nitro Flames
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.9 });
    const boreMat = new THREE.MeshBasicMaterial({ color: 0x05070b });
    const nitroColor = new THREE.Color(config.nitroFlameColor || '#38BDF8');
    const flameMat = new THREE.MeshBasicMaterial({
      color: nitroColor,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });

    spec.exhaustOffsets.forEach((pos) => {
      const rPipe = spec.architecture === 'teardrop_mega' ? 0.082 : 0.062;
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(rPipe, rPipe + 0.008, 0.22, 16), pipeMat);
      pipe.rotateX(Math.PI / 2);
      pipe.position.set(pos.x, pos.y, pos.z + 0.09);
      root.add(pipe);

      const bore = new THREE.Mesh(new THREE.CircleGeometry(rPipe * 0.82, 14), boreMat);
      bore.rotation.y = Math.PI;
      bore.position.set(pos.x, pos.y, pos.z - 0.025);
      root.add(bore);

      const flameGeom = new THREE.ConeGeometry(0.095, 0.65, 14);
      flameGeom.rotateX(-Math.PI / 2);
      const flame = new THREE.Mesh(flameGeom, flameMat);
      flame.position.set(pos.x, pos.y, pos.z - 0.32);
      flame.scale.set(0.001, 0.001, 0.001);
      root.add(flame);
      nitroFlames.push(flame);
    });

    root.userData = {
      carId,
      wheels,
      frontWheels,
      rimContainers,
      bodyMaterials,
      rimMaterials,
      spoilerGroup,
      underglowLight,
      underglowPlane,
      nitroFlames,
      headlights,
      taillights,
      chassis,
      exhaustOffsets: spec.exhaustOffsets,
      isSuv: !!spec.isSuv,
    } as VehicleUserData;

    return root;
  }

  private static createPradoGrilleTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#12151b';
    ctx.fillRect(0, 0, 512, 192);

    // Egg-crate heritage mesh cells
    ctx.strokeStyle = '#2c333f';
    ctx.lineWidth = 4;
    for (let x = 12; x < 500; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 8);
      ctx.lineTo(x, 184);
      ctx.stroke();
    }
    for (let y = 16; y < 180; y += 28) {
      ctx.beginPath();
      ctx.moveTo(8, y);
      ctx.lineTo(504, y);
      ctx.stroke();
    }

    // Heritage horizontal center crossbar + TOYOTA lettering
    ctx.fillStyle = '#1b1f27';
    ctx.fillRect(42, 68, 428, 56);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '900 34px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('T O Y O T A', 256, 98);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }

  private static createLicensePlateTexture(numText: string): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 80);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, 250, 74);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 38px monospace, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numText, 128, 42);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }

  private static createHummerGrilleTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Gloss black recessed housing
    ctx.fillStyle = '#090d12';
    ctx.fillRect(0, 0, 1024, 160);

    // Subtle upper amber corner accent + H headlights flanking left/right
    const drawHeadlamp = (x0: number, isLeft: boolean) => {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x0, 26, 136, 108);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x0 + 18, 62, 100, 36);
      // Outer amber side-marker dot/bar
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(isLeft ? x0 : x0 + 114, 26, 22, 108);
    };
    drawHeadlamp(18, true);
    drawHeadlamp(870, false);

    // 6 signature glowing white HUMMER LED grille blocks
    const letters = ['H', 'U', 'M', 'M', 'E', 'R'];
    const startX = 186;
    const slotW = 94;
    const gap = 16;

    letters.forEach((ch, idx) => {
      const sx = startX + idx * (slotW + gap);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(sx, 24, slotW, 112);

      // Dark horizontal inner grille ribs across LED block
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx, 50, slotW, 6);
      ctx.fillRect(sx, 104, slotW, 6);

      // Crisp dark metallic letter embossed inside glowing slot
      ctx.fillStyle = '#475569';
      ctx.font = '900 42px "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, sx + slotW / 2, 82);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 16;
    return tex;
  }

  /**
   * Builds a 1:1 3D Land Cruiser Prado J250 SUV matching the reference photo:
   * two-tier recessed glasshouse, kicked-up quarter window sill, black A-pillar corner trim,
   * TOYOTA heritage mesh grille, corner fog cheek guards, plate, wheel flares, side steps & roof rails.
   */
  private static buildPradoSuvChassis(
    group: THREE.Group,
    mainMat: THREE.Material,
    claddingMat: THREE.Material,
    glossBlackMat: THREE.Material,
    glassMat: THREE.Material,
    interiorSeatMat: THREE.Material,
    headlights: THREE.Mesh[],
    taillights: THREE.Mesh[],
  ) {
    // Translucent tinted glass so interior tan leather seats are gently visible
    const suvGlassMat = (glassMat as THREE.MeshPhysicalMaterial).clone();
    suvGlassMat.opacity = 0.56;

    // 1. Lower Boxy SUV Shoulder Body (Beltline y = 1.07m, bottom y = 0.36m)
    const lowerShape = new THREE.Shape();
    lowerShape.moveTo(-1.98, 0.44);
    lowerShape.lineTo(-2.00, 1.08);
    lowerShape.lineTo(1.94, 1.00);
    lowerShape.lineTo(2.02, 0.88);
    lowerShape.lineTo(2.02, 0.42);
    lowerShape.lineTo(1.70, 0.36);
    lowerShape.lineTo(-1.72, 0.36);
    lowerShape.closePath();

    const lowerWidth = 1.66;
    const lowerGeom = new THREE.ExtrudeGeometry(lowerShape, {
      depth: lowerWidth,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    lowerGeom.translate(0, 0, -lowerWidth / 2);
    lowerGeom.rotateY(-Math.PI / 2);
    const lowerBody = new THREE.Mesh(lowerGeom, mainMat);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    group.add(lowerBody);

    // 2. Sculpted Hood Valley & Raised Outer Hood Fender Ridges
    [-0.62, 0.62].forEach((hx) => {
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 1.08), mainMat);
      ridge.position.set(hx, 1.045, 1.42);
      group.add(ridge);
    });

    // 3. Upper Roof Canopy Shell + Structural Pillars (leaving genuine recessed cabin opening for real glass)
    const roofPanel = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.09, 2.28), mainMat);
    roofPanel.position.set(0, 1.60, -0.84);
    roofPanel.castShadow = true;
    group.add(roofPanel);

    // Thick Pearl-White D-Pillars (rear corners) + Horizontal Black Rear Accent Trim
    [-0.78, 0.78].forEach((dx) => {
      const dPillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.30), mainMat);
      dPillar.position.set(dx, 1.32, -1.84);
      const blackStripe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 0.32), glossBlackMat);
      blackStripe.position.set(dx, 1.49, -1.84);
      group.add(dPillar, blackStripe);
    });

    // Pearl-White Front A-Pillars + Black Lower Triangle Fairing at Base
    [-0.76, 0.76].forEach((ax) => {
      const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.11), mainMat);
      aPillar.position.set(ax, 1.34, 0.54);
      aPillar.rotation.x = -0.78;
      const baseTriangle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.36), glossBlackMat);
      baseTriangle.position.set(ax, 1.09, 0.74);
      group.add(aPillar, baseTriangle);
    });

    // 4. Interior Seats + Steering Wheel + Recessed Wraparound Cabin Windows
    [-0.36, 0.36].forEach((sx) => {
      const fSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.32), interiorSeatMat);
      fSeat.position.set(sx, 0.96, -0.02);
      const rSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.50, 0.30), interiorSeatMat);
      rSeat.position.set(sx, 0.96, -0.84);
      group.add(fSeat, rSeat);
    });

    // Front Windshield + Twin Wipers
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.68, 0.05), suvGlassMat);
    windshield.position.set(0, 1.34, 0.54);
    windshield.rotation.x = -0.78;
    group.add(windshield);

    [-0.32, 0.32].forEach((wx) => {
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.03), claddingMat);
      wiper.position.set(wx, 1.07, 0.80);
      group.add(wiper);
    });

    // Recessed Side Windows + Gloss-Black B & C Door Pillars + Kicked-up Beltline Step
    [-0.81, 0.81].forEach((xGlass) => {
      const sideWindowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.46, 2.02), suvGlassMat);
      sideWindowStrip.position.set(xGlass, 1.32, -0.68);
      group.add(sideWindowStrip);

      // Matte/Gloss-Black B & C vertical window frames
      [-0.20, -1.04].forEach((pz) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.50, 0.11), glossBlackMat);
        frame.position.set(xGlass, 1.32, pz);
        group.add(frame);
      });

      // Signature J250 Kicked-up Beltline Sill under Rear Quarter Glass
      const beltKick = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.66), mainMat);
      beltKick.position.set(xGlass + Math.sign(xGlass) * 0.02, 1.12, -1.38);
      group.add(beltKick);

      // Door Handles
      [0.02, -0.86].forEach((dz) => {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.17), mainMat);
        handle.position.set(xGlass + Math.sign(xGlass) * 0.08, 0.94, dz);
        group.add(handle);
      });
    });

    // 5. Narrow Tucked Underbody Frame + Open Axles (leaves all 4 wide tires crisp and separate)
    const chassisFloor = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 3.85), claddingMat);
    chassisFloor.position.set(0, 0.42, 0);
    group.add(chassisFloor);

    const axleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.65 });
    [1.32, -1.28].forEach((zPos) => {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.72, 12), axleMat);
      axle.rotateZ(Math.PI / 2);
      axle.position.set(0, 0.41, zPos);
      group.add(axle);
    });

    const archSpanShape = new THREE.Shape();
    archSpanShape.moveTo(-0.56, 0.36);
    archSpanShape.lineTo(-0.41, 0.89);
    archSpanShape.lineTo(0.41, 0.89);
    archSpanShape.lineTo(0.56, 0.36);
    archSpanShape.lineTo(0.42, 0.36);
    archSpanShape.lineTo(0.31, 0.73);
    archSpanShape.lineTo(-0.31, 0.73);
    archSpanShape.lineTo(-0.42, 0.36);
    archSpanShape.closePath();

    const archFlareGeom = new THREE.ExtrudeGeometry(archSpanShape, {
      depth: 0.17,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    archFlareGeom.translate(0, 0, -0.085);
    archFlareGeom.rotateY(-Math.PI / 2);

    [1.32, -1.28].forEach((zCenter) => {
      [-0.89, 0.89].forEach((xSide) => {
        const flare = new THREE.Mesh(archFlareGeom, claddingMat);
        flare.position.set(xSide, 0, zCenter);
        group.add(flare);
      });
    });

    // 6. Black Bumpers, Door Sill Cladding & Textured Side Running Boards
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.25, 0.28), claddingMat);
    frontBumper.position.set(0, 0.45, 1.98);
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.26, 0.26), claddingMat);
    rearBumper.position.set(0, 0.47, -1.96);
    group.add(frontBumper, rearBumper);

    [-0.88, 0.88].forEach((xSide) => {
      const doorClad = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.22, 1.66), claddingMat);
      doorClad.position.set(xSide, 0.46, 0.02);
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 1.56), claddingMat);
      step.position.set(xSide + Math.sign(xSide) * 0.13, 0.34, 0.02);
      group.add(doorClad, step);
    });

    // 7. Heritage Front TOYOTA Mesh Grille, 44352 Plate, Fog Cheek Pods & Rectangular Headlights
    const grilleTex = this.createPradoGrilleTexture();
    const grilleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.28, 0.10),
      new THREE.MeshBasicMaterial({ map: grilleTex || undefined, color: grilleTex ? 0xffffff : 0x181b22 }),
    );
    grilleMesh.position.set(0, 0.82, 2.02);
    group.add(grilleMesh);

    // Lower bumper center radiator intake + front license plate (44352)
    const lowerIntake = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.10), claddingMat);
    lowerIntake.position.set(0, 0.50, 2.03);
    group.add(lowerIntake);

    const plateTex = this.createLicensePlateTexture('44352');
    const frontPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.50, 0.14, 0.06),
      new THREE.MeshBasicMaterial({ map: plateTex || undefined, color: 0xffffff }),
    );
    frontPlate.position.set(0, 0.62, 2.06);
    group.add(frontPlate);

    // Pearl-White corner bumper fog-light cheek guards flanking lower grill
    [-0.66, 0.66].forEach((fx) => {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.14), mainMat);
      cheek.position.set(fx, 0.56, 2.02);
      const fogBezel = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.16), claddingMat);
      fogBezel.position.set(fx, 0.55, 2.03);
      const fogLed = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.04, 12),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
      );
      fogLed.rotateX(Math.PI / 2);
      fogLed.position.set(fx, 0.55, 2.09);
      group.add(cheek, fogBezel, fogLed);
    });

    // Rectangular Multi-Element Headlights + Amber Side Markers
    const headMat = new THREE.MeshBasicMaterial({ color: 0xf0f9ff });
    const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    [-0.68, 0.68].forEach((hx) => {
      const hHousing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.12), glossBlackMat);
      hHousing.position.set(hx, 0.82, 2.01);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.11, 0.13), headMat);
      hl.position.set(hx - Math.sign(hx) * 0.03, 0.82, 2.02);
      const cornerAmber = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.13, 0.13), amberMat);
      cornerAmber.position.set(hx + Math.sign(hx) * 0.14, 0.82, 2.02);
      group.add(hHousing, hl, cornerAmber);
      headlights.push(hl);
    });

    // 8. Chunky Square Side Mirrors, Sunroof, Tapered Matte Roof Rack Rails & Antenna
    [-1.00, 1.00].forEach((mx) => {
      const sign = Math.sign(mx);
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.08), glossBlackMat);
      stalk.position.set(mx - sign * 0.09, 1.09, 0.56);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.16, 0.16), mainMat);
      housing.position.set(mx + sign * 0.02, 1.14, 0.54);
      group.add(stalk, housing);
    });

    const sunroof = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.025, 0.84), glossBlackMat);
    sunroof.position.set(0, 1.65, -0.18);
    group.add(sunroof);

    [-0.64, 0.64].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 1.92), claddingMat);
      rail.position.set(rx, 1.72, -0.82);
      [-1.66, -0.78, 0.04].forEach((sz) => {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.08, 0.16), claddingMat);
        foot.position.set(rx, 1.67, sz);
        group.add(foot);
      });
      group.add(rail);
    });

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.10, 0.22), glossBlackMat);
    fin.position.set(0, 1.69, -1.58);
    group.add(fin);

    // 9. Rear Tailgate Glass, Subtle Roof Spoiler Lip, Trim & Vertical Red LED Tail Lamps
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.44, 0.06), suvGlassMat);
    rearGlass.position.set(0, 1.32, -1.96);
    const roofLip = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 0.20), mainMat);
    roofLip.position.set(0, 1.60, -1.98);
    const centerGarnish = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.10, 0.08), glossBlackMat);
    centerGarnish.position.set(0, 0.96, -2.01);
    const rearPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.16, 0.05),
      new THREE.MeshBasicMaterial({ map: plateTex || undefined, color: 0xffffff }),
    );
    rearPlate.position.set(0, 0.81, -2.02);
    group.add(rearGlass, roofLip, centerGarnish, rearPlate);

    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e42 });
    const thirdBrake = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.05), tailMat);
    thirdBrake.position.set(0, 1.59, -2.07);
    group.add(thirdBrake);
    taillights.push(thirdBrake);

    [-0.80, 0.80].forEach((tx) => {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.12), glossBlackMat);
      housing.position.set(tx, 0.82, -1.99);
      const lensRed = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.36, 0.13), tailMat);
      lensRed.position.set(tx, 0.82, -2.00);
      group.add(housing, lensRed);
      taillights.push(lensRed);
    });
  }

  /**
   * Builds a 1:1 3D Moonshot-Green GMC Hummer EV SUV matching the reference photo:
   * wide muscular stance, full-width 6-slot illuminated HUMMER LED grille, silver front skid shield,
   * tow recovery hooks, 3 amber roof clearance markers, chunky thick C-pillar & rear spare wheel carrier.
   */
  private static buildHummerEvChassis(
    group: THREE.Group,
    mainMat: THREE.Material,
    claddingMat: THREE.Material,
    glossBlackMat: THREE.Material,
    glassMat: THREE.Material,
    interiorSeatMat: THREE.Material,
    headlights: THREE.Mesh[],
    taillights: THREE.Mesh[],
  ) {
    const hummerGlassMat = (glassMat as THREE.MeshPhysicalMaterial).clone();
    hummerGlassMat.opacity = 0.66;

    const skidSilverMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.35,
      metalness: 0.72,
    });

    // 1. Wide Muscular Lower Hull (y = 0.42..1.16)
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-1.98, 0.48);
    hullShape.lineTo(-2.00, 1.16);
    hullShape.lineTo(1.94, 1.12);
    hullShape.lineTo(2.04, 1.00);
    hullShape.lineTo(2.04, 0.56);
    hullShape.lineTo(1.74, 0.42);
    hullShape.lineTo(-1.72, 0.42);
    hullShape.closePath();

    const hullWidth = 1.78;
    const hullGeom = new THREE.ExtrudeGeometry(hullShape, {
      depth: hullWidth,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    hullGeom.translate(0, 0, -hullWidth / 2);
    hullGeom.rotateY(-Math.PI / 2);
    const hullMesh = new THREE.Mesh(hullGeom, mainMat);
    hullMesh.castShadow = true;
    hullMesh.receiveShadow = true;
    group.add(hullMesh);

    // 2. Sculpted Muscular Hood Dome & Cowl Vent Trim
    const hoodPowerDome = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.075, 1.08), mainMat);
    hoodPowerDome.position.set(0, 1.17, 1.38);
    const cowlVent = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.04, 0.16), claddingMat);
    cowlVent.position.set(0, 1.16, 0.80);
    group.add(hoodPowerDome, cowlVent);

    // 3. Signature Chopped Low-Profile Infinity Roof + Massive Wide C-Pillar Band
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.09, 2.38), mainMat);
    roofCap.position.set(0, 1.56, -0.78);
    const infinityGlass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.03, 1.12), glossBlackMat);
    infinityGlass.position.set(0, 1.61, -0.35);
    group.add(roofCap, infinityGlass);

    // Signature Thick Body-Colored C-Pillars + Steep A/D Pillars
    [-0.84, 0.84].forEach((px) => {
      const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.12), glossBlackMat);
      aPillar.position.set(px, 1.35, 0.62);
      aPillar.rotation.x = -0.45;
      const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.46, 0.50), mainMat);
      cPillar.position.set(px, 1.34, -0.98);
      const dPillar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.46, 0.24), mainMat);
      dPillar.position.set(px, 1.34, -1.86);
      group.add(aPillar, cPillar, dPillar);
    });

    // 4. Steep Chopped Windshield, 3 Amber Roof Clearance Markers & Gun-Slit Side Glass
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.52, 0.05), hummerGlassMat);
    windshield.position.set(0, 1.35, 0.62);
    windshield.rotation.x = -0.45;
    group.add(windshield);

    const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    [-0.22, 0, 0.22].forEach((ax) => {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.05), amberMat);
      marker.position.set(ax, 1.58, 0.46);
      group.add(marker);
    });

    [-0.4, 0.4].forEach((sx) => {
      const fSeat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.32), interiorSeatMat);
      fSeat.position.set(sx, 1.04, 0.02);
      const rSeat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.30), interiorSeatMat);
      rSeat.position.set(sx, 1.04, -0.82);
      group.add(fSeat, rSeat);
    });

    [-0.86, 0.86].forEach((xSide) => {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 2.15), hummerGlassMat);
      sideGlass.position.set(xSide, 1.35, -0.66);
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.38, 0.14), glossBlackMat);
      bPillar.position.set(xSide, 1.35, -0.15);
      group.add(sideGlass, bPillar);

      [0.08, -0.65].forEach((dz) => {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.17), glossBlackMat);
        handle.position.set(xSide + Math.sign(xSide) * 0.08, 1.02, dz);
        group.add(handle);
      });
    });

    [-1.08, 1.08].forEach((mx) => {
      const sign = Math.sign(mx);
      const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.07), claddingMat);
      lowerArm.position.set(mx - sign * 0.10, 1.15, 0.52);
      const upperCap = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.17, 0.16), mainMat);
      upperCap.position.set(mx + sign * 0.02, 1.25, 0.50);
      group.add(lowerArm, upperCap);
    });

    // 5. Tucked Underbody Chassis + Open Steel Axles + Trapezoidal Off-Road Wheel Arches
    const chassisFloor = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.09, 3.88), claddingMat);
    chassisFloor.position.set(0, 0.46, 0);
    group.add(chassisFloor);

    const hAxleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 });
    [1.36, -1.30].forEach((zPos) => {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.88, 12), hAxleMat);
      axle.rotateZ(Math.PI / 2);
      axle.position.set(0, 0.45, zPos);
      group.add(axle);
    });

    const hArchShape = new THREE.Shape();
    hArchShape.moveTo(-0.58, 0.42);
    hArchShape.lineTo(-0.44, 0.96);
    hArchShape.lineTo(0.44, 0.96);
    hArchShape.lineTo(0.58, 0.42);
    hArchShape.lineTo(0.45, 0.42);
    hArchShape.lineTo(0.35, 0.80);
    hArchShape.lineTo(-0.35, 0.80);
    hArchShape.lineTo(-0.45, 0.42);
    hArchShape.closePath();

    const hArchGeom = new THREE.ExtrudeGeometry(hArchShape, {
      depth: 0.19,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    hArchGeom.translate(0, 0, -0.095);
    hArchGeom.rotateY(-Math.PI / 2);

    [1.36, -1.30].forEach((zc) => {
      [-0.95, 0.95].forEach((xs) => {
        const flare = new THREE.Mesh(hArchGeom, claddingMat);
        flare.position.set(xs, 0, zc);
        group.add(flare);
      });
    });

    // Heavy-duty protruding Matte-Black Rock Slider Side Steps
    [-0.98, 0.98].forEach((sx) => {
      const slider = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 1.62), claddingMat);
      slider.position.set(sx + Math.sign(sx) * 0.06, 0.43, 0.03);
      group.add(slider);
    });

    // 6. Signature Full-Width Illuminated HUMMER 6-Slot LED Grille + Front Bumper + Silver Skid Shield + D-Ring Hooks
    const hummerTex = this.createHummerGrilleTexture();
    const grilleBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.88, 0.23, 0.10),
      new THREE.MeshBasicMaterial({ map: hummerTex || undefined, color: 0xffffff }),
    );
    grilleBar.position.set(0, 0.97, 2.04);
    group.add(grilleBar);
    headlights.push(grilleBar);

    // Wide black rugged off-road front bumper beam
    const frontBumperBeam = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.22, 0.26), glossBlackMat);
    frontBumperBeam.position.set(0, 0.72, 2.04);
    group.add(frontBumperBeam);

    // Heavy Brushed-Silver Ribbed Front Lower Skid Shield Plate + Twin Black D-Ring Tow Hooks
    const skidShield = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.22), skidSilverMat);
    skidShield.position.set(0, 0.46, 2.02);
    skidShield.rotation.x = 0.22;
    group.add(skidShield);

    [-0.32, 0.32].forEach((tx) => {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.02, 8, 14), claddingMat);
      hook.position.set(tx, 0.56, 2.12);
      group.add(hook);
    });

    // 7. Upright Rear Tailgate, Spare Wheel Carrier, Tall H-Taillights & Rear Skid Bumper
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 0.06), hummerGlassMat);
    rearGlass.position.set(0, 1.39, -1.96);
    group.add(rearGlass);

    // Mounted Full-Size Rear Spare Wheel Carrier (iconic Hummer EV SUV look)
    const spareTireGeom = new THREE.CylinderGeometry(0.40, 0.40, 0.24, 24);
    spareTireGeom.rotateX(Math.PI / 2);
    const spareTire = new THREE.Mesh(spareTireGeom, claddingMat);
    spareTire.position.set(0, 0.98, -2.08);
    const spareHubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.26, 8), skidSilverMat);
    spareHubCap.rotateX(Math.PI / 2);
    spareHubCap.position.set(0, 0.98, -2.08);
    group.add(spareTire, spareHubCap);

    // Heavy Rear Black Bumper & Silver Rear Skid Guard
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.24, 0.26), glossBlackMat);
    rearBumper.position.set(0, 0.54, -2.02);
    const rearSkid = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.20, 0.16), skidSilverMat);
    rearSkid.position.set(0, 0.44, -2.04);
    group.add(rearBumper, rearSkid);

    // Tall H-Pattern Red LED Tail Lamps
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e42 });
    [-0.84, 0.84].forEach((tx) => {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.12), glossBlackMat);
      housing.position.set(tx, 0.94, -1.99);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.42, 0.13), tailMat);
      lens.position.set(tx, 0.94, -2.00);
      group.add(housing, lens);
      taillights.push(lens);
    });

    // 3 Red upper rear roof clearance markers
    [-0.20, 0, 0.20].forEach((rx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.05), tailMat);
      m.position.set(rx, 1.56, -1.98);
      group.add(m);
    });
  }

  private static createDefenderHeadlampTexture(side: 'left' | 'right'): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Deep gloss-black square Defender matrix LED housing
    ctx.fillStyle = '#090d12';
    ctx.fillRect(0, 0, 256, 192);

    // Subtle recessed titanium inner bezel frame
    ctx.strokeStyle = '#27303f';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 180);

    // Top & bottom subtle horizontal silver reflector ribs
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 16, 224, 10);
    ctx.fillRect(16, 166, 224, 10);

    // Mirror optics per side so outer fender edge ALWAYS holds the dual square LEDs
    ctx.save();
    if (side === 'right') {
      ctx.translate(256, 0);
      ctx.scale(-1, 1);
    }

    // Outer edge: twin stacked bright square LED signature cubes
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(22, 46, 26, 30);
    ctx.fillRect(22, 86, 26, 30);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(26, 126, 18, 12);

    // Inner main circular LED DRL halo (broken slightly toward outer edge)
    const cx = 148;
    const cy = 96;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(cx, cy, 56, -0.78 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();

    // Inner dark glass housing & spherical main projector lens
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.fill();

    const projGrad = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 28);
    projGrad.addColorStop(0, '#e0f2fe');
    projGrad.addColorStop(0.55, '#38bdf8');
    projGrad.addColorStop(1, '#0c1626');
    ctx.fillStyle = projGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }

  private static createDefenderHoodScriptTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 512, 64);
    ctx.font = '900 28px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Dark charcoal stamped DEFENDER hood lettering with crisp bevel highlight
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillText('D  E  F  E  N  D  E  R', 256, 34);
    ctx.fillStyle = '#181e26';
    ctx.fillText('D  E  F  E  N  D  E  R', 256, 32);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }

  private static createDefenderUpperGrilleTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Deep recessed matte-black upper slotted grille bar
    ctx.fillStyle = '#090c10';
    ctx.fillRect(0, 0, 512, 80);

    // Subtle dark satin border rim
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 506, 74);

    // Signature row of circular perforated metallic rings (o o o o o o o o o)
    const count = 13;
    const startX = 28;
    const step = 28;
    for (let i = 0; i < count; i++) {
      const x = startX + i * step;
      ctx.fillStyle = '#040608';
      ctx.beginPath();
      ctx.arc(x, 40, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Offset right-side classic green Land Rover oval badge with silver bezel
    ctx.fillStyle = '#14532d';
    ctx.beginPath();
    ctx.ellipse(446, 40, 36, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LAND ROVER', 446, 40);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }

  private static createDefenderHoneycombTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#05070a';
    ctx.fillRect(0, 0, 512, 192);

    ctx.strokeStyle = '#1e2631';
    ctx.lineWidth = 3;
    const spacingX = 22;
    const spacingY = 16;
    for (let y = 0; y <= 192 + spacingY; y += spacingY) {
      const offset = (Math.floor(y / spacingY) % 2) * (spacingX / 2);
      for (let x = -spacingX; x <= 512 + spacingX; x += spacingX) {
        ctx.beginPath();
        ctx.moveTo(x + offset, y - 6);
        ctx.lineTo(x + offset + 8, y);
        ctx.lineTo(x + offset, y + 6);
        ctx.lineTo(x + offset - 8, y);
        ctx.closePath();
        ctx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }

  private static createDefenderPlateTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, 250, 58);

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 32px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('401 BBS', 128, 34);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }

  /**
   * Builds a 1:1 3D Land Rover Defender 90 (Short-Wheelbase 2-Door):
   * Pangea green body, white contrast roof w/ alpine skylights, floating square C-pillar window plate,
   * modern Defender front face w/ hood DEFENDER lettering, perforated upper grille & green oval badge,
   * circular-halo + outer dual-cube LED headlights, stepped twin-grille central bumper, side fog lamps & plate.
   */
  private static buildDefenderSuvChassis(
    group: THREE.Group,
    mainMat: THREE.Material,
    claddingMat: THREE.Material,
    glossBlackMat: THREE.Material,
    glassMat: THREE.Material,
    interiorSeatMat: THREE.Material,
    headlights: THREE.Mesh[],
    taillights: THREE.Mesh[],
  ) {
    const defGlassMat = (glassMat as THREE.MeshPhysicalMaterial).clone();
    defGlassMat.opacity = 0.62;

    const whiteRoofMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#F8FAFC'),
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.35,
    });

    const silverMeshMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.35,
      metalness: 0.55,
    });

    // 1. Compact Defender 90 Short-Wheelbase Lower Hull (z = -1.86..+1.90)
    const lowerShape = new THREE.Shape();
    lowerShape.moveTo(-1.84, 0.44);
    lowerShape.lineTo(-1.86, 1.06);
    lowerShape.lineTo(1.80, 1.02);
    lowerShape.lineTo(1.90, 0.90);
    lowerShape.lineTo(1.90, 0.44);
    lowerShape.lineTo(1.60, 0.36);
    lowerShape.lineTo(-1.58, 0.36);
    lowerShape.closePath();

    const bodyWidth = 1.66;
    const lowerGeom = new THREE.ExtrudeGeometry(lowerShape, {
      depth: bodyWidth,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    lowerGeom.translate(0, 0, -bodyWidth / 2);
    lowerGeom.rotateY(-Math.PI / 2);
    const lowerBody = new THREE.Mesh(lowerGeom, mainMat);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    group.add(lowerBody);

    // 2. Signature Matte-Black Hood Tread Checker Pads + Slight Hood Dome
    const hoodDome = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.05, 0.96), mainMat);
    hoodDome.position.set(0, 1.05, 1.32);
    group.add(hoodDome);
    [-0.68, 0.68].forEach((hx) => {
      const checker = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.72), claddingMat);
      checker.position.set(hx, 1.045, 1.32);
      group.add(checker);
    });

    // 3. Contrast White Roof Cap, White Contrast A-Pillars & Rear Alpine Skylight Strips
    const whiteRoof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.09, 2.22), whiteRoofMat);
    whiteRoof.position.set(0, 1.60, -0.74);
    whiteRoof.castShadow = true;
    group.add(whiteRoof);

    // Gloss-Black Panoramic Roof Glass + Small Rear Antenna Fin
    const roofGlass = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.025, 0.88), glossBlackMat);
    roofGlass.position.set(0, 1.65, -0.22);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.18), glossBlackMat);
    fin.position.set(0, 1.68, -1.52);
    group.add(roofGlass, fin);

    // White A-Pillars (contrast white down to beltline) + Corner Trim
    [-0.78, 0.78].forEach((ax) => {
      const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.68, 0.11), whiteRoofMat);
      aPillar.position.set(ax, 1.33, 0.56);
      aPillar.rotation.x = -0.68;
      // Alpine narrow roof side-edge skylight glass on rear roof corner
      const alpineLight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.42), glossBlackMat);
      alpineLight.position.set(ax * 0.92, 1.62, -1.36);
      group.add(aPillar, alpineLight);
    });

    // Dark tinted rear corner D-pillar frame
    [-0.79, 0.79].forEach((dx) => {
      const dPillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.16), glossBlackMat);
      dPillar.position.set(dx, 1.32, -1.78);
      group.add(dPillar);
    });

    // 4. Windshield, Side Windows + Iconic Floating Square Pangea-Green C-Pillar Signature Plate
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.66, 0.05), defGlassMat);
    windshield.position.set(0, 1.33, 0.56);
    windshield.rotation.x = -0.68;
    group.add(windshield);

    [-0.36, 0.36].forEach((sx) => {
      const fSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.50, 0.32), interiorSeatMat);
      fSeat.position.set(sx, 0.98, 0.02);
      group.add(fSeat);
    });

    [-0.81, 0.81].forEach((xSide) => {
      // Full upper glass span on side
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.46, 2.02), defGlassMat);
      sideGlass.position.set(xSide, 1.32, -0.68);
      // Black B-pillar divider behind 2-door opening
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.50, 0.10), glossBlackMat);
      bPillar.position.set(xSide, 1.32, -0.34);
      // Signature Floating Body-Colored Square C-Pillar Plate across rear quarter glass!
      const sigPlate = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.42, 0.42), mainMat);
      sigPlate.position.set(xSide + Math.sign(xSide) * 0.01, 1.32, -1.16);
      // Black fender side vent gill behind front wheel arch
      const sideVent = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.13), glossBlackMat);
      sideVent.position.set(xSide + Math.sign(xSide) * 0.05, 0.82, 0.72);
      // Door handle
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.17), mainMat);
      handle.position.set(xSide + Math.sign(xSide) * 0.07, 0.95, -0.24);
      group.add(sideGlass, bPillar, sigPlate, sideVent, handle);
    });

    // Gloss Black Boxy Side Mirrors
    [-0.99, 0.99].forEach((mx) => {
      const sign = Math.sign(mx);
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.07), glossBlackMat);
      stalk.position.set(mx - sign * 0.09, 1.09, 0.50);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.15), glossBlackMat);
      housing.position.set(mx + sign * 0.02, 1.14, 0.48);
      group.add(stalk, housing);
    });

    // 5. Open Suspension Axles, Black Wheel-Arch Flares, Rocker Sill & Silver Side Tube Step
    const chassisFloor = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 3.60), claddingMat);
    chassisFloor.position.set(0, 0.42, 0);
    group.add(chassisFloor);

    const dAxleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 });
    [1.18, -1.18].forEach((zPos) => {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.76, 12), dAxleMat);
      axle.rotateZ(Math.PI / 2);
      axle.position.set(0, 0.42, zPos);
      group.add(axle);
    });

    const dArchShape = new THREE.Shape();
    dArchShape.moveTo(-0.56, 0.36);
    dArchShape.lineTo(-0.42, 0.90);
    dArchShape.lineTo(0.42, 0.90);
    dArchShape.lineTo(0.56, 0.36);
    dArchShape.lineTo(0.42, 0.36);
    dArchShape.lineTo(0.32, 0.74);
    dArchShape.lineTo(-0.32, 0.74);
    dArchShape.lineTo(-0.42, 0.36);
    dArchShape.closePath();

    const dArchGeom = new THREE.ExtrudeGeometry(dArchShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    dArchGeom.translate(0, 0, -0.08);
    dArchGeom.rotateY(-Math.PI / 2);

    [1.18, -1.18].forEach((zc) => {
      [-0.89, 0.89].forEach((xs) => {
        const flare = new THREE.Mesh(dArchGeom, claddingMat);
        flare.position.set(xs, 0, zc);
        group.add(flare);
      });
    });

    [-0.88, 0.88].forEach((xSide) => {
      const lowerClad = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 1.24), claddingMat);
      lowerClad.position.set(xSide, 0.45, 0);
      const chromeStep = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.22, 12), silverMeshMat);
      chromeStep.rotateX(Math.PI / 2);
      chromeStep.position.set(xSide + Math.sign(xSide) * 0.10, 0.35, 0);
      group.add(lowerClad, chromeStep);
    });

    // 6. Modern Land Rover Defender Front Face (No Bullbar):
    // Painted hood brow w/ stamped DEFENDER lettering, perforated upper grille w/ green oval,
    // symmetrical circular-halo + outer dual-cube LED headlights, painted corner cheeks,
    // prominent matte-black stepped twin-grille central bumper, side fog lamps & front license plate
    const hoodNoseLip = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.09, 0.16), mainMat);
    hoodNoseLip.position.set(0, 0.99, 1.88);
    hoodNoseLip.rotation.x = -0.22;
    group.add(hoodNoseLip);

    const hoodScriptTex = this.createDefenderHoodScriptTexture();
    const hoodScriptPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.09),
      new THREE.MeshBasicMaterial({ map: hoodScriptTex || undefined, transparent: true }),
    );
    hoodScriptPanel.position.set(0, 0.995, 1.964);
    hoodScriptPanel.rotation.x = -0.22;
    group.add(hoodScriptPanel);

    // Slim recessed upper grille between square headlights
    const upperGrilleBacking = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.12, 0.08), glossBlackMat);
    upperGrilleBacking.position.set(0, 0.87, 1.935);
    group.add(upperGrilleBacking);

    const upperGrilleTex = this.createDefenderUpperGrilleTexture();
    const upperGrilleFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 0.105),
      new THREE.MeshBasicMaterial({ map: upperGrilleTex || undefined }),
    );
    upperGrilleFace.position.set(0, 0.87, 1.978);
    group.add(upperGrilleFace);

    // Symmetrical Square Gloss-Black Matrix LED Headlight Housings
    const hlLeftTex = this.createDefenderHeadlampTexture('left');
    const hlRightTex = this.createDefenderHeadlampTexture('right');
    [-0.64, 0.64].forEach((hx) => {
      const hlFrame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.12), glossBlackMat);
      hlFrame.position.set(hx, 0.84, 1.915);
      group.add(hlFrame);

      const hlFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 0.185),
        new THREE.MeshBasicMaterial({ map: (hx < 0 ? hlLeftTex : hlRightTex) || undefined, color: 0xffffff }),
      );
      hlFace.position.set(hx, 0.84, 1.978);
      group.add(hlFace);
      headlights.push(hlFace);
    });

    // Sleek painted body-color center bridge + left/right painted lower corner bumper cheeks
    const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.08, 0.14), mainMat);
    noseBridge.position.set(0, 0.715, 1.915);
    group.add(noseBridge);

    [-0.67, 0.67].forEach((cx) => {
      const paintedCheek = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.30, 0.24), mainMat);
      paintedCheek.position.set(cx, 0.545, 1.87);
      group.add(paintedCheek);
    });

    // Bold Matte-Black Stepped Central Bumper Surround
    const centerBumperBlock = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.35, 0.20), claddingMat);
    centerBumperBlock.position.set(0, 0.535, 1.915);
    group.add(centerBumperBlock);

    // Side gloss-black fog-light trim wings extending into painted cheeks
    [-0.56, 0.56].forEach((fx) => {
      const fogBezel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.105, 0.12), glossBlackMat);
      fogBezel.position.set(fx, 0.555, 1.935);
      const fogLens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.02, 16),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
      );
      fogLens.rotateX(Math.PI / 2);
      fogLens.position.set(fx + Math.sign(fx) * 0.06, 0.555, 1.998);
      group.add(fogBezel, fogLens);
    });

    // Twin Stacked Honeycomb Radiator Intakes (Upper Narrow Slot + Main Lower Grille)
    const honeycombTex = this.createDefenderHoneycombTexture();
    const upperIntakeSlot = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.06),
      new THREE.MeshBasicMaterial({ map: honeycombTex || undefined }),
    );
    upperIntakeSlot.position.set(0, 0.665, 2.018);

    const lowerMainGrille = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.165),
      new THREE.MeshBasicMaterial({ map: honeycombTex || undefined }),
    );
    lowerMainGrille.position.set(0, 0.53, 2.018);
    group.add(upperIntakeSlot, lowerMainGrille);

    // Crisp Front License Plate ("401 BBS") on Lower Center Bumper
    const plateTex = this.createDefenderPlateTexture();
    const frontPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.092),
      new THREE.MeshBasicMaterial({ map: plateTex || undefined }),
    );
    frontPlate.position.set(0, 0.405, 2.022);
    group.add(frontPlate);

    // Rugged Lower Matte-Black Front Skid Guard & Center Sensor Detail
    const lowerSkidPlate = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.11, 0.26), claddingMat);
    lowerSkidPlate.position.set(0, 0.34, 1.87);
    const radarCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.04, 16),
      new THREE.MeshStandardMaterial({ color: 0x926239, roughness: 0.4, metalness: 0.5 }),
    );
    radarCap.rotateX(Math.PI / 2);
    radarCap.position.set(0, 0.335, 2.00);
    group.add(lowerSkidPlate, radarCap);

    // 7. Rear Tailgate, Exposed Full-Size Spare Wheel & Quad Square Defender Tail Lamps
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.44, 0.06), defGlassMat);
    rearGlass.position.set(0, 1.32, -1.87);
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.26, 0.24), claddingMat);
    rearBumper.position.set(0, 0.49, -1.86);
    group.add(rearGlass, rearBumper);

    // Exposed Knobby Full-Size Spare Wheel on Rear Door
    const spareTireGeom = new THREE.CylinderGeometry(0.41, 0.41, 0.28, 28);
    spareTireGeom.rotateX(Math.PI / 2);
    const spareTire = new THREE.Mesh(spareTireGeom, claddingMat);
    spareTire.position.set(0, 0.98, -1.98);
    const spareAlloy = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.30, 18), silverMeshMat);
    spareAlloy.rotateX(Math.PI / 2);
    spareAlloy.position.set(0, 0.98, -1.98);
    group.add(spareTire, spareAlloy);

    // Iconic Defender Quad Vertical Stacked Square Red Taillights
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e42 });
    [-0.78, 0.78].forEach((tx) => {
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.10), glossBlackMat);
      bezel.position.set(tx, 0.84, -1.87);
      group.add(bezel);
      [0.95, 0.73].forEach((ty) => {
        const sq = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.12), tailMat);
        sq.position.set(tx, ty, -1.88);
        group.add(sq);
        taillights.push(sq);
      });
    });
  }

  private static createBmwKidneyGrilleTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#07090d';
    ctx.fillRect(0, 0, 512, 256);

    const drawKidney = (cx: number) => {
      const w = 204;
      const h = 216;
      const x = cx - w / 2;
      const y = 20;

      // Deep dark shutter backing
      ctx.beginPath();
      ctx.moveTo(x + 28, y);
      ctx.lineTo(x + w - 28, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + 36);
      ctx.lineTo(x + w - 8, y + h - 38);
      ctx.quadraticCurveTo(x + w - 12, y + h, x + w - 42, y + h);
      ctx.lineTo(x + 42, y + h);
      ctx.quadraticCurveTo(x + 12, y + h, x + 8, y + h - 38);
      ctx.lineTo(x, y + 36);
      ctx.quadraticCurveTo(x, y, x + 28, y);
      ctx.closePath();

      ctx.fillStyle = '#090d14';
      ctx.fill();

      // Gloss vertical active slats inside kidney
      ctx.save();
      ctx.clip();
      for (let sx = x + 16; sx < x + w - 10; sx += 20) {
        const g = ctx.createLinearGradient(sx, y, sx + 8, y);
        g.addColorStop(0, '#111827');
        g.addColorStop(0.5, '#475569');
        g.addColorStop(1, '#090d14');
        ctx.fillStyle = g;
        ctx.fillRect(sx, y, 7, h);
      }
      // Subtle horizontal inner louver bar
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, y + h * 0.48, w, 10);
      ctx.restore();

      // Outer satin chrome bezel + Iconic Glow white contour ring
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 10;
      ctx.stroke();

      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 4;
      ctx.stroke();
    };

    drawKidney(144);
    drawKidney(368);

    // Driver-right M70 tri-color badge on right kidney
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(394, 86, 56, 22);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(398, 90, 8, 14);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(407, 90, 8, 14);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(416, 90, 8, 14);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('M', 428, 97);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }

  private static createBmwRoundelTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#0b0f17';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Inner blue & white quadrants
    const r = 36;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.arc(64, 64, r, Math.PI, 1.5 * Math.PI);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.arc(64, 64, r, 1.5 * Math.PI, 2 * Math.PI);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.arc(64, 64, r, 0, 0.5 * Math.PI);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.arc(64, 64, r, 0.5 * Math.PI, Math.PI);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(64, 64, r, 0, Math.PI * 2);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }

  private static createBmwPlateTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 68;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 320, 68);
    // Blue EU D strip
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(4, 4, 34, 60);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('D', 21, 58);

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 316, 64);

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 32px "Arial Narrow", "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M GK 8402E', 178, 36);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }

  /**
   * Builds a 1:1 3D BMW i7 M70 Two-Tone Flagship Sedan (G70) matching all 3 uploaded photos:
   * Lower Liquid Copper body, upper Sapphire Black hood/roof/shoulder split, illuminated dual kidney grilles,
   * split crystal LED DRLs & dark recessed lower projectors, Hofmeister-kink chrome beltline, & M GK 8402E plate.
   */
  private static buildBmwI7Chassis(
    group: THREE.Group,
    mainMat: THREE.Material,
    carbonMat: THREE.Material,
    glossBlackMat: THREE.Material,
    glassMat: THREE.Material,
    interiorSeatMat: THREE.Material,
    headlights: THREE.Mesh[],
    taillights: THREE.Mesh[],
  ) {
    const i7GlassMat = (glassMat as THREE.MeshPhysicalMaterial).clone();
    i7GlassMat.opacity = 0.54;

    const chromeTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.14,
      metalness: 0.92,
      envMapIntensity: 1.5,
    });

    const upperBlackMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0B0F17'),
      roughness: 0.08,
      metalness: 0.32,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.45,
    });

    // 1. Lower Sculpted Liquid Copper Luxury Sedan Hull (y = 0.22..0.84, z = -2.12..+2.14)
    const lowerShape = new THREE.Shape();
    lowerShape.moveTo(-2.08, 0.28);
    lowerShape.lineTo(-2.12, 0.84);
    lowerShape.lineTo(2.04, 0.83);
    lowerShape.lineTo(2.14, 0.72);
    lowerShape.lineTo(2.14, 0.28);
    lowerShape.lineTo(1.88, 0.20);
    lowerShape.lineTo(-1.84, 0.20);
    lowerShape.closePath();

    const bodyWidth = 1.66;
    const lowerGeom = new THREE.ExtrudeGeometry(lowerShape, {
      depth: bodyWidth,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    lowerGeom.translate(0, 0, -bodyWidth / 2);
    lowerGeom.rotateY(-Math.PI / 2);
    const lowerBody = new THREE.Mesh(lowerGeom, mainMat);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    group.add(lowerBody);

    // 2. Signature Two-Tone Sapphire Black Upper Hood, Shoulder Deck & Trunk Lid (y = 0.85..0.95)
    const upperDeckShape = new THREE.Shape();
    upperDeckShape.moveTo(-2.11, 0.85);
    upperDeckShape.lineTo(-2.06, 0.95);
    upperDeckShape.lineTo(-1.35, 0.97);
    upperDeckShape.lineTo(0.85, 0.96);
    upperDeckShape.bezierCurveTo(1.48, 0.94, 1.92, 0.89, 2.13, 0.84);
    upperDeckShape.lineTo(2.05, 0.81);
    upperDeckShape.lineTo(-2.11, 0.81);
    upperDeckShape.closePath();

    const upperDeckGeom = new THREE.ExtrudeGeometry(upperDeckShape, {
      depth: 1.62,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.03,
      bevelSegments: 3,
      curveSegments: 14,
    });
    upperDeckGeom.translate(0, 0, -1.62 / 2);
    upperDeckGeom.rotateY(-Math.PI / 2);
    const upperDeck = new THREE.Mesh(upperDeckGeom, upperBlackMat);
    upperDeck.castShadow = true;
    group.add(upperDeck);

    // Subtle sculpted twin hood crease ridge
    const hoodRidge = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 1.24), upperBlackMat);
    hoodRidge.position.set(0, 0.945, 1.38);
    hoodRidge.rotation.x = 0.06;
    group.add(hoodRidge);

    // 3. Executive Greenhouse Cabin, Sapphire Black Roof & Signature Chrome Hofmeister Kink Trim
    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(-1.58, 0.92);
    cabinShape.bezierCurveTo(-1.32, 1.28, -0.82, 1.40, -0.35, 1.41);
    cabinShape.lineTo(0.18, 1.40);
    cabinShape.bezierCurveTo(0.55, 1.32, 0.84, 1.06, 0.98, 0.92);
    cabinShape.closePath();

    const cabinWidth = 1.48;
    const cabinGeom = new THREE.ExtrudeGeometry(cabinShape, {
      depth: cabinWidth,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.03,
      bevelSegments: 3,
      curveSegments: 16,
    });
    cabinGeom.translate(0, 0, -cabinWidth / 2);
    cabinGeom.rotateY(-Math.PI / 2);
    const cabinGlass = new THREE.Mesh(cabinGeom, i7GlassMat);
    group.add(cabinGlass);

    // Sleek Gloss Sapphire Black Roof Cap & Shark-Fin Antenna
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.055, 1.18), upperBlackMat);
    roofCap.position.set(0, 1.415, -0.22);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.17), upperBlackMat);
    fin.position.set(0, 1.47, -0.92);
    group.add(roofCap, fin);

    // Dark interior seats
    [-0.35, 0.35].forEach((sx) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.44, 0.30), interiorSeatMat);
      seat.position.set(sx, 0.98, -0.14);
      group.add(seat);
    });

    // Side Pillars, Chrome Hofmeister Kink Window Frame, Chrome Rocker Sill & Flush Door Handles
    [-0.79, 0.79].forEach((sx) => {
      const sideSign = Math.sign(sx);
      // Black B-pillar & Rear C-Pillar
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.09), upperBlackMat);
      bPillar.position.set(sx, 1.17, -0.24);
      const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.40, 0.24), upperBlackMat);
      cPillar.position.set(sx, 1.14, -1.24);
      cPillar.rotation.x = 0.62;

      // Signature Chrome Window Beltline Strip & Upper Window Arch Trim
      const chromeBelt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.032, 2.08), chromeTrimMat);
      chromeBelt.position.set(sx + sideSign * 0.065, 0.955, -0.24);
      const chromeTop = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.028, 1.18), chromeTrimMat);
      chromeTop.position.set(sx + sideSign * 0.015, 1.385, -0.22);

      // Brushed Silver Lower Rocker Sill Trim Blade (photo detail)
      const rockerChrome = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 1.98), chromeTrimMat);
      rockerChrome.position.set(sx + sideSign * 0.11, 0.25, 0);

      // Flush dark door handles (front & rear doors)
      [0.14, -0.62].forEach((hz) => {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.16), upperBlackMat);
        handle.position.set(sx + sideSign * 0.125, 0.80, hz);
        group.add(handle);
      });

      // Front Fender Chrome M-Sport Accent Garnish
      const fenderBadge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.14), chromeTrimMat);
      fenderBadge.position.set(sx + sideSign * 0.125, 0.78, 0.86);

      group.add(bPillar, cPillar, chromeBelt, chromeTop, rockerChrome, fenderBadge);
    });

    // Sleek Gloss Sapphire Black Wing Mirrors
    [-0.96, 0.96].forEach((mx) => {
      const sign = Math.sign(mx);
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.06), upperBlackMat);
      stalk.position.set(mx - sign * 0.08, 0.94, 0.56);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.13), upperBlackMat);
      cap.position.set(mx + sign * 0.01, 0.97, 0.54);
      group.add(stalk, cap);
    });

    // 4. Chassis Undertray, Axles & Wheel-Arch Cutout Flares
    const floorTray = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.06, 4.18), carbonMat);
    floorTray.position.set(0, 0.20, 0);
    group.add(floorTray);

    const axleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 });
    [1.38, -1.36].forEach((zPos) => {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.76, 10), axleMat);
      axle.rotateZ(Math.PI / 2);
      axle.position.set(0, 0.36, zPos);
      group.add(axle);
    });

    // Subtle dark wheel-well arch liners
    [1.38, -1.36].forEach((wz) => {
      [-0.86, 0.86].forEach((wx) => {
        const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.18, 18), carbonMat);
        liner.rotateZ(Math.PI / 2);
        liner.position.set(wx, 0.36, wz);
        group.add(liner);
      });
    });

    // 5. Iconic BMW i7 Front Face: Hood Roundel, Center Black Mask, Illuminated Dual Kidney Grille,
    // Split Crystal Upper DRLs + Dark Lower Projectors, Vertical Air Curtains & M GK 8402E Plate
    const roundelTex = this.createBmwRoundelTexture();
    const roundelMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.052, 20),
      new THREE.MeshBasicMaterial({ map: roundelTex || undefined, transparent: true }),
    );
    roundelMesh.position.set(0, 0.928, 2.138);
    roundelMesh.rotation.x = -0.82;
    group.add(roundelMesh);

    // Gloss-Black Center Front Mask spanning Kidney Grilles & Lower Projector Pods
    const centerMask = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.46, 0.12), upperBlackMat);
    centerMask.position.set(0, 0.56, 2.135);
    group.add(centerMask);

    // Tall Upright Illuminated Dual Kidney Grille
    const kidneyTex = this.createBmwKidneyGrilleTexture();
    const kidneyFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.80, 0.39),
      new THREE.MeshBasicMaterial({ map: kidneyTex || undefined }),
    );
    kidneyFace.position.set(0, 0.61, 2.198);
    group.add(kidneyFace);

    // Split Headlights: Upper Crystal White DRLs + Lower Recessed Dark Projectors
    const drlMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const lowerPodMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.8 });
    [-0.63, 0.63].forEach((hx) => {
      // Upper razor-thin crystal LED DRL bar along black/copper seam
      const upperDrl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.042, 0.08), drlMat);
      upperDrl.position.set(hx, 0.835, 2.165);

      // Lower dark recessed projector headlight pod inside center black mask
      const lowerPod = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.10, 0.08), lowerPodMat);
      lowerPod.position.set(hx, 0.68, 2.165);
      const podLens = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.02), drlMat);
      podLens.position.set(hx, 0.68, 2.206);

      group.add(upperDrl, lowerPod, podLens);
      headlights.push(upperDrl);
    });

    // Sculpted Liquid Copper Corner Bumper Cheeks & Vertical Black Side Air-Curtain Intakes
    [-0.76, 0.76].forEach((cx) => {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.34, 0.24), mainMat);
      cheek.position.set(cx, 0.44, 2.075);
      const airCurtain = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.25, 0.08), upperBlackMat);
      airCurtain.position.set(cx - Math.sign(cx) * 0.04, 0.47, 2.168);
      group.add(cheek, airCurtain);
    });

    // Lower Front Splitter Intake & German License Plate ("M GK 8402E")
    const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.09, 0.16), upperBlackMat);
    lowerLip.position.set(0, 0.27, 2.12);
    group.add(lowerLip);

    const bmwPlateTex = this.createBmwPlateTexture();
    const frontPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.095),
      new THREE.MeshBasicMaterial({ map: bmwPlateTex || undefined }),
    );
    frontPlate.position.set(0, 0.355, 2.202);
    group.add(frontPlate);

    // 6. Executive Rear Fascia: Slim Smoked L-Blade LED Taillights & Gloss-Black Diffuser
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e42 });
    [-0.64, 0.64].forEach((tx) => {
      const tailHousing = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.075, 0.08), upperBlackMat);
      tailHousing.position.set(tx, 0.80, -2.14);
      const tailLed = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.036, 0.09), tailMat);
      tailLed.position.set(tx, 0.80, -2.145);
      group.add(tailHousing, tailLed);
      taillights.push(tailLed);
    });

    const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 0.14), upperBlackMat);
    rearDiffuser.position.set(0, 0.29, -2.13);
    const rearChromeStrip = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.03, 0.06), chromeTrimMat);
    rearChromeStrip.position.set(0, 0.38, -2.16);
    group.add(rearDiffuser, rearChromeStrip);
  }

  /**
   * Generates distinct extruded body side silhouettes, cabin glasshouses, front/rear aero,
   * and lighting signatures for each of the 6 modern vehicle architectures.
   */
  private static buildArchitectureChassis(
    group: THREE.Group,
    spec: VehicleStyleSpec,
    mainMat: THREE.Material,
    carbonMat: THREE.Material,
    glossBlackMat: THREE.Material,
    matteRoofMat: THREE.Material,
    glassMat: THREE.Material,
    interiorSeatMat: THREE.Material,
    headlights: THREE.Mesh[],
    taillights: THREE.Mesh[],
  ) {
    const arch = spec.architecture;

    // 1. Distinct Side Profile per Car Architecture (+shapeX -> +Z front, shapeY -> +Y up)
    const bodyShape = new THREE.Shape();
    if (arch === 'gt3_coupe') {
      // Muscular long front-mid GT hood & sharp fastback ducktail
      bodyShape.moveTo(-2.00, 0.24);
      bodyShape.lineTo(-2.04, 0.74);
      bodyShape.bezierCurveTo(-1.70, 0.70, -1.2, 0.68, -0.82, 0.68);
      bodyShape.lineTo(0.65, 0.68);
      bodyShape.bezierCurveTo(1.18, 0.70, 1.70, 0.58, 2.00, 0.36);
      bodyShape.lineTo(1.98, 0.20);
      bodyShape.lineTo(-1.70, 0.18);
    } else if (arch === 'teardrop_mega') {
      // Flowing curved Scandinavian teardrop megacar profile
      bodyShape.moveTo(-2.04, 0.23);
      bodyShape.bezierCurveTo(-2.06, 0.55, -1.86, 0.70, -1.35, 0.72);
      bodyShape.bezierCurveTo(-0.65, 0.72, 0.25, 0.67, 0.90, 0.64);
      bodyShape.bezierCurveTo(1.45, 0.60, 1.88, 0.45, 2.06, 0.28);
      bodyShape.lineTo(1.98, 0.17);
      bodyShape.lineTo(-1.72, 0.17);
    } else {
      // 'twin_haunch': High dramatic sculpted rear haunches tapering down at waist
      bodyShape.moveTo(-2.04, 0.24);
      bodyShape.lineTo(-2.06, 0.76);
      bodyShape.bezierCurveTo(-1.60, 0.80, -1.05, 0.76, -0.58, 0.62);
      bodyShape.lineTo(0.65, 0.59);
      bodyShape.bezierCurveTo(1.22, 0.58, 1.72, 0.46, 2.04, 0.29);
      bodyShape.lineTo(2.00, 0.18);
      bodyShape.lineTo(-1.70, 0.17);
    }
    bodyShape.closePath();

    const bodyWidth = arch === 'twin_haunch' ? 1.56 : 1.60;
    const bodyGeom = new THREE.ExtrudeGeometry(bodyShape, {
      depth: bodyWidth,
      bevelEnabled: true,
      bevelThickness: 0.15,
      bevelSize: 0.08,
      bevelSegments: 5,
      curveSegments: 18,
    });
    bodyGeom.translate(0, 0, -bodyWidth / 2);
    bodyGeom.rotateY(-Math.PI / 2);
    const bodyMesh = new THREE.Mesh(bodyGeom, mainMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    // 2. Tucked Underbody Carbon Floor & Thin Suspension Axles (4 crisp separate tires)
    const undertray = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.06, 4.02), carbonMat);
    undertray.position.set(0, 0.17, 0);
    group.add(undertray);

    const sAxleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 });
    [1.30, -1.28].forEach((zPos) => {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.76, 10), sAxleMat);
      axle.rotateZ(Math.PI / 2);
      axle.position.set(0, 0.35, zPos);
      group.add(axle);
    });

    // 3. Sculpted Fender Pods
    const frontPodHeight = 0.62;
    const rearPodHeight = arch === 'twin_haunch' ? 0.80 : 0.72;
    const fArchShape = new THREE.Shape();
    fArchShape.moveTo(0.84, 0.24);
    fArchShape.bezierCurveTo(0.95, frontPodHeight, 1.58, frontPodHeight, 1.76, 0.24);
    fArchShape.lineTo(1.58, 0.24);
    fArchShape.bezierCurveTo(1.44, 0.50, 1.06, 0.50, 0.98, 0.24);
    fArchShape.closePath();

    const rArchShape = new THREE.Shape();
    rArchShape.moveTo(-1.76, 0.25);
    rArchShape.bezierCurveTo(-1.58, rearPodHeight, -0.90, rearPodHeight, -0.76, 0.25);
    rArchShape.lineTo(-0.96, 0.25);
    rArchShape.bezierCurveTo(-1.08, 0.53, -1.46, 0.53, -1.58, 0.25);
    rArchShape.closePath();

    const podDepth = 0.24;
    const fPodGeom = new THREE.ExtrudeGeometry(fArchShape, {
      depth: podDepth,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    fPodGeom.translate(0, 0, -podDepth / 2);
    fPodGeom.rotateY(-Math.PI / 2);

    const rPodGeom = new THREE.ExtrudeGeometry(rArchShape, {
      depth: podDepth + (arch === 'twin_haunch' ? 0.06 : 0),
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    rPodGeom.translate(0, 0, -(podDepth + (arch === 'twin_haunch' ? 0.06 : 0)) / 2);
    rPodGeom.rotateY(-Math.PI / 2);

    [-0.88, 0.88].forEach((xOffset) => {
      const fp = new THREE.Mesh(fPodGeom, mainMat);
      fp.position.x = xOffset;
      const rp = new THREE.Mesh(rPodGeom, mainMat);
      rp.position.x = xOffset;
      group.add(fp, rp);
    });

    // 4. Distinct Cockpit Canopy & Interior
    [-0.3, 0.3].forEach((sx) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.28), interiorSeatMat);
      seat.position.set(sx, 0.58, arch === 'gt3_coupe' ? -0.28 : -0.14);
      seat.rotation.x = -0.22;
      group.add(seat);
    });

    const cabinShape = new THREE.Shape();
    if (arch === 'gt3_coupe') {
      // Shifted slightly back for long GT hood
      cabinShape.moveTo(-1.35, 0.62);
      cabinShape.bezierCurveTo(-0.98, 1.00, -0.45, 1.04, -0.02, 1.01);
      cabinShape.bezierCurveTo(0.32, 0.96, 0.56, 0.76, 0.76, 0.63);
    } else if (arch === 'teardrop_mega') {
      // High forward curved panoramic canopy sweeping far back
      cabinShape.moveTo(-1.25, 0.60);
      cabinShape.bezierCurveTo(-0.85, 1.04, -0.28, 1.08, 0.30, 1.01);
      cabinShape.bezierCurveTo(0.62, 0.95, 0.88, 0.75, 1.08, 0.58);
    } else {
      cabinShape.moveTo(-1.12, 0.57);
      cabinShape.bezierCurveTo(-0.78, 0.97, -0.32, 1.03, 0.16, 0.99);
      cabinShape.bezierCurveTo(0.48, 0.94, 0.74, 0.76, 0.96, 0.57);
    }
    cabinShape.closePath();

    const cabinWidth = arch === 'teardrop_mega' ? 1.28 : 1.22;
    const glassGeom = new THREE.ExtrudeGeometry(cabinShape, {
      depth: cabinWidth,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.05,
      bevelSegments: 4,
      curveSegments: 16,
    });
    glassGeom.translate(0, 0, -cabinWidth / 2);
    glassGeom.rotateY(-Math.PI / 2);
    const glassCanopy = new THREE.Mesh(glassGeom, glassMat);
    group.add(glassCanopy);

    // Sculpted Roof Cap (or carbon center vent)
    const roofShape = new THREE.Shape();
    const rShiftZ = arch === 'gt3_coupe' ? -0.22 : 0;
    const rPeakY = arch === 'teardrop_mega' ? 1.08 : 1.03;
    roofShape.moveTo(-0.85 + rShiftZ, 0.77);
    roofShape.bezierCurveTo(-0.55 + rShiftZ, rPeakY, -0.22 + rShiftZ, rPeakY + 0.02, 0.18 + rShiftZ, rPeakY - 0.03);
    roofShape.lineTo(0.18 + rShiftZ, rPeakY - 0.10);
    roofShape.bezierCurveTo(-0.22 + rShiftZ, rPeakY - 0.06, -0.52 + rShiftZ, rPeakY - 0.08, -0.78 + rShiftZ, 0.74);
    roofShape.closePath();

    const roofWidth = 1.08;
    const roofGeom = new THREE.ExtrudeGeometry(roofShape, {
      depth: roofWidth,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    roofGeom.translate(0, 0, -roofWidth / 2);
    roofGeom.rotateY(-Math.PI / 2);
    const roofCap = new THREE.Mesh(roofGeom, spec.roofTone === 'matte_black' ? matteRoofMat : mainMat);
    group.add(roofCap);

    // Sculpted Side Wing Mirrors
    [-0.95, 0.95].forEach((xSide) => {
      const sign = Math.sign(xSide);
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.06), carbonMat);
      stalk.position.set(xSide - sign * 0.08, 0.67, 0.45);
      stalk.rotation.z = sign * 0.35;
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.12), mainMat);
      housing.position.set(xSide + sign * 0.02, 0.70, 0.43);
      group.add(stalk, housing);
    });

    // 5. Architecture-Specific Aero, Rear Styling, Vents & Lighting Signatures
    const frontSplitter = new THREE.Mesh(
      new THREE.BoxGeometry(1.96, 0.055, 0.42),
      arch === 'twin_haunch' ? glossBlackMat : carbonMat,
    );
    frontSplitter.position.set(0, 0.145, 1.94);
    group.add(frontSplitter);

    // Side skirts
    [-0.93, 0.93].forEach((xSide) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 2.08), carbonMat);
      skirt.position.set(xSide, 0.15, 0.02);
      group.add(skirt);
    });

    const headMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e42 });

    // Distinct styling per architecture
    if (arch === 'gt3_coupe') {
      // Twin louvered hood vents + muscular door intake + quad exhaust + twin-ring LED taillights
      [-0.36, 0.36].forEach((hx) => {
        const recess = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.44), carbonMat);
        recess.position.set(hx, 0.69, 1.15);
        recess.rotation.x = 0.14;
        const louvre = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.08), glossBlackMat);
        louvre.position.set(hx, 0.71, 1.15);
        group.add(recess, louvre);
      });
      [-0.90, 0.90].forEach((sx) => {
        const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.32, 0.64), carbonMat);
        scoop.position.set(sx, 0.44, -0.45);
        group.add(scoop);
      });
      [-0.64, 0.64].forEach((hx) => {
        const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.18), glossBlackMat);
        bezel.position.set(hx, 0.46, 1.84);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.19), headMat);
        hl.position.set(hx, 0.46, 1.85);
        group.add(bezel, hl);
        headlights.push(hl);
      });
      // Signature twin round GT halo tail lights each side
      [-0.72, -0.52, 0.52, 0.72].forEach((tx) => {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 8, 18), tailMat);
        halo.position.set(tx, 0.58, -2.04);
        group.add(halo);
        taillights.push(halo);
      });
    } else if (arch === 'teardrop_mega') {
      // Champagne Teardrop Megacar: Roof vent + central wiper + hood venturi + jewel tri-LED tails
      const roofVent = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.5), carbonMat);
      roofVent.position.set(0, 1.07, -0.14);
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.44), carbonMat);
      wiper.position.set(0, 0.75, 0.56);
      wiper.rotation.x = 0.45;
      const hoodScoop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.52), carbonMat);
      hoodScoop.position.set(0, 0.62, 1.18);
      group.add(roofVent, wiper, hoodScoop);

      [-0.64, 0.64].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.18), headMat);
        hl.position.set(hx, 0.44, 1.86);
        hl.rotation.y = hx < 0 ? 0.22 : -0.22;
        group.add(hl);
        headlights.push(hl);
      });
      // Tri-blade signature LED taillights each side
      [-0.72, -0.60, -0.48, 0.48, 0.60, 0.72].forEach((tx) => {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.1), tailMat);
        blade.position.set(tx, 0.56, -2.02);
        blade.rotation.z = tx < 0 ? -0.15 : 0.15;
        group.add(blade);
        taillights.push(blade);
      });
    } else {
      // 'twin_haunch': Louvered rear engine glass + tall twin flying buttresses + honeycomb cheek grilles + quad bars
      const engineCover = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.88), glossBlackMat);
      engineCover.position.set(0, 0.70, -1.25);
      group.add(engineCover);
      [-1.0, -1.22, -1.44].forEach((lz) => {
        const louvre = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.03, 0.07), carbonMat);
        louvre.position.set(0, 0.73, lz);
        group.add(louvre);
      });
      [-0.64, 0.64].forEach((hx) => {
        const cheekGrille = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.18), glossBlackMat);
        cheekGrille.position.set(hx, 0.29, 1.94);
        cheekGrille.rotation.y = hx < 0 ? 0.28 : -0.28;
        group.add(cheekGrille);

        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.18), headMat);
        hl.position.set(hx, 0.45, 1.84);
        hl.rotation.y = hx < 0 ? 0.24 : -0.24;
        group.add(hl);
        headlights.push(hl);
      });
      [-0.72, -0.52, 0.52, 0.72].forEach((tx) => {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.11), tailMat);
        tl.position.set(tx, 0.60, -2.05);
        group.add(tl);
        taillights.push(tl);
      });
    }

    // Rear Diffuser Fin Deck (present across all 6 cars)
    const diffuserBase = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.15, 0.22), carbonMat);
    diffuserBase.position.set(0, 0.22, -2.02);
    group.add(diffuserBase);
    [-0.56, -0.22, 0.22, 0.56].forEach((fx) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.17, 0.26), glossBlackMat);
      fin.position.set(fx, 0.21, -2.03);
      group.add(fin);
    });
  }

  /**
   * Builds multi-style wheels supporting 'standard', 'aeroblade', 'cybermesh', and 'carbon_deep'.
   */
  private static buildDetailedWheel(
    tireRadius: number,
    tireWidth: number,
    sideSign: number,
    rimStyle: string,
    tireMat: THREE.Material,
    rimMat: THREE.Material,
    rotorMat: THREE.Material,
    caliperMat: THREE.Material,
    hubMat: THREE.Material,
    isSuv: boolean = false,
  ): { wheelGroup: THREE.Group; rimContainer: THREE.Group } {
    const wheelGroup = new THREE.Group();

    // Open-ended hollow outer tread band (NEVER buries spokes behind a solid cap!)
    const treadGeom = new THREE.CylinderGeometry(tireRadius, tireRadius, tireWidth * 0.88, 32, 1, true);
    treadGeom.rotateZ(Math.PI / 2);
    wheelGroup.add(new THREE.Mesh(treadGeom, tireMat));

    // Plump curved tire sidewalls on BOTH outer & inner shoulders for thick wide tire silhouette
    const sideWallRadius = tireRadius * 0.15;
    [-1, 1].forEach((capSign) => {
      const wallGeom = new THREE.TorusGeometry(tireRadius - sideWallRadius * 0.9, sideWallRadius, 12, 32);
      wallGeom.rotateY(Math.PI / 2);
      const wallMesh = new THREE.Mesh(wallGeom, tireMat);
      wallMesh.position.x = capSign * (tireWidth * 0.40);
      wheelGroup.add(wallMesh);
    });

    // Knobby all-terrain shoulder tread lugs for SUVs/off-roaders
    if (isSuv) {
      const lugCount = 16;
      const lugMat = new THREE.MeshStandardMaterial({ color: 0x1a1e25, roughness: 0.9 });
      for (let i = 0; i < lugCount; i++) {
        const ang = (i * Math.PI * 2) / lugCount;
        const lug = new THREE.Mesh(new THREE.BoxGeometry(tireWidth * 0.92, 0.032, 0.055), lugMat);
        lug.position.set(0, Math.cos(ang) * (tireRadius + 0.006), Math.sin(ang) * (tireRadius + 0.006));
        lug.rotation.x = ang;
        wheelGroup.add(lug);
      }
    }

    // Inner recessed dark wheel barrel wall + rear cap behind the brake rotor
    const barrelWallGeom = new THREE.CylinderGeometry(
      tireRadius * 0.67,
      tireRadius * 0.67,
      tireWidth * 0.78,
      24,
      1,
      true,
    );
    barrelWallGeom.rotateZ(Math.PI / 2);
    const barrelWallMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.6,
      metalness: 0.4,
      side: THREE.DoubleSide,
    });
    wheelGroup.add(new THREE.Mesh(barrelWallGeom, barrelWallMat));

    const innerBackGeom = new THREE.CircleGeometry(tireRadius * 0.67, 24);
    innerBackGeom.rotateY(sideSign > 0 ? Math.PI / 2 : -Math.PI / 2);
    const innerBack = new THREE.Mesh(innerBackGeom, barrelWallMat);
    innerBack.position.x = -sideSign * (tireWidth * 0.34);
    wheelGroup.add(innerBack);

    // Recessed Brake Rotor & Caliper clearly visible behind open spokes
    const rotorGeom = new THREE.CylinderGeometry(tireRadius * 0.54, tireRadius * 0.54, 0.035, 24);
    rotorGeom.rotateZ(Math.PI / 2);
    const rotor = new THREE.Mesh(rotorGeom, rotorMat);
    rotor.position.x = sideSign * (tireWidth * 0.14);
    wheelGroup.add(rotor);

    const caliper = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, tireRadius * 0.32, tireRadius * 0.22),
      caliperMat,
    );
    caliper.position.set(sideSign * (tireWidth * 0.20), tireRadius * 0.22, -tireRadius * 0.26);
    wheelGroup.add(caliper);

    const rimContainer = new THREE.Group();
    wheelGroup.add(rimContainer);
    this.populateRimSpokes(rimContainer, rimStyle, tireRadius, tireWidth, sideSign, rimMat, hubMat);

    return { wheelGroup, rimContainer };
  }

  private static populateRimSpokes(
    rimContainer: THREE.Group,
    rimStyle: string,
    tireRadius: number,
    tireWidth: number,
    sideSign: number,
    rimMat: THREE.Material,
    hubMat: THREE.Material,
  ) {
    while (rimContainer.children.length > 0) {
      rimContainer.remove(rimContainer.children[0]);
    }

    const spokePlaneX = sideSign * (tireWidth * 0.46);
    const barrelGeom = new THREE.TorusGeometry(tireRadius * 0.68, rimStyle === 'carbon_deep' ? 0.036 : 0.028, 12, 30);
    barrelGeom.rotateY(Math.PI / 2);
    const barrel = new THREE.Mesh(barrelGeom, rimMat);
    barrel.position.x = spokePlaneX;
    rimContainer.add(barrel);

    const spokeLen = tireRadius * 0.65;

    if (rimStyle === 'aeroblade') {
      const innerRing = new THREE.TorusGeometry(tireRadius * 0.44, 0.018, 8, 24);
      innerRing.rotateY(Math.PI / 2);
      const ringMesh = new THREE.Mesh(innerRing, rimMat);
      ringMesh.position.x = spokePlaneX;
      rimContainer.add(ringMesh);

      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI * 2) / 8;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.032, spokeLen, 0.05), rimMat);
        blade.position.set(spokePlaneX, Math.cos(angle) * spokeLen * 0.48, Math.sin(angle) * spokeLen * 0.48);
        blade.rotation.x = angle + 0.26;
        rimContainer.add(blade);
      }
    } else if (rimStyle === 'cybermesh') {
      for (let i = 0; i < 6; i++) {
        const baseAngle = (i * Math.PI * 2) / 6;
        [-0.14, 0.14].forEach((splay) => {
          const angle = baseAngle + splay;
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.034, spokeLen, 0.026), rimMat);
          spoke.position.set(spokePlaneX, Math.cos(angle) * spokeLen * 0.5, Math.sin(angle) * spokeLen * 0.5);
          spoke.rotation.x = angle;
          rimContainer.add(spoke);
        });
      }
    } else if (rimStyle === 'hummer_cnc') {
      const outerBeadRing = new THREE.TorusGeometry(tireRadius * 0.60, 0.024, 10, 24);
      outerBeadRing.rotateY(Math.PI / 2);
      const beadMesh = new THREE.Mesh(outerBeadRing, rimMat);
      beadMesh.position.x = spokePlaneX + sideSign * 0.01;
      rimContainer.add(beadMesh);

      const midRing = new THREE.TorusGeometry(tireRadius * 0.34, 0.022, 8, 18);
      midRing.rotateY(Math.PI / 2);
      const midMesh = new THREE.Mesh(midRing, rimMat);
      midMesh.position.x = spokePlaneX;
      rimContainer.add(midMesh);

      for (let i = 0; i < 6; i++) {
        const base = (i * Math.PI * 2) / 6;
        [-0.22, 0.22].forEach((splay) => {
          const angle = base + splay;
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.04, spokeLen * 0.94, 0.044), rimMat);
          spoke.position.set(
            spokePlaneX,
            Math.cos(angle) * spokeLen * 0.46,
            Math.sin(angle) * spokeLen * 0.46,
          );
          spoke.rotation.x = angle;
          rimContainer.add(spoke);
        });
      }
    } else if (rimStyle === 'carbon_deep') {
      for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.044, spokeLen, 0.058), rimMat);
        spoke.position.set(spokePlaneX - sideSign * 0.02, Math.cos(angle) * spokeLen * 0.5, Math.sin(angle) * spokeLen * 0.5);
        spoke.rotation.x = angle;
        rimContainer.add(spoke);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const baseAngle = (i * Math.PI * 2) / 5;
        [-0.14, 0.14].forEach((splay) => {
          const angle = baseAngle + splay;
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.036, spokeLen, 0.032), rimMat);
          spoke.position.set(spokePlaneX, Math.cos(angle) * spokeLen * 0.5, Math.sin(angle) * spokeLen * 0.5);
          spoke.rotation.x = angle;
          rimContainer.add(spoke);
        });
      }
    }

    const hubGeom = new THREE.CylinderGeometry(tireRadius * 0.19, tireRadius * 0.21, 0.06, 16);
    hubGeom.rotateZ(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeom, hubMat);
    hub.position.x = spokePlaneX + sideSign * 0.015;
    rimContainer.add(hub);
  }

  private static buildSpoiler(
    group: THREE.Group,
    spoilerType: string,
    carbMat: THREE.Material,
    bodyMat: THREE.Material,
  ) {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }

    if (spoilerType === 'none') return;

    if (spoilerType === 'sport') {
      const lip = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.055, 0.22), carbMat);
      lip.position.set(0, 0.74, -1.94);
      lip.rotateX(0.18);
      group.add(lip);
    } else if (spoilerType === 'gt_wing') {
      [-0.48, 0.48].forEach((x) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.11), carbMat);
        strut.position.set(x, 0.82, -1.86);
        strut.rotateX(-0.18);
        group.add(strut);
      });

      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.042, 0.32), carbMat);
      wing.position.set(0, 1.0, -1.91);
      wing.rotateX(0.12);
      group.add(wing);

      [-0.87, 0.87].forEach((x) => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.18, 0.35), carbMat);
        ep.position.set(x, 0.99, -1.91);
        group.add(ep);
      });
    } else if (spoilerType === 'cyber_spoiler') {
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.28), carbMat);
      wingL.position.set(-0.48, 0.92, -1.88);
      wingL.rotateZ(-0.14);
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.28), carbMat);
      wingR.position.set(0.48, 0.92, -1.88);
      wingR.rotateZ(0.14);
      group.add(wingL, wingR);
    }
  }

  static updateVehicleCustomization(group: THREE.Group, config: VehicleCustomizationConfig) {
    const userData = group.userData as VehicleUserData;
    if (!userData) return;

    if (config.paintColor || config.finish) {
      const finishParams = this.getFinishParams(config.finish || 'gloss');
      userData.bodyMaterials.forEach((mat) => {
        if (config.paintColor) mat.color.set(config.paintColor);
        mat.roughness = finishParams.roughness;
        mat.metalness = finishParams.metalness;
        if ('clearcoat' in mat) {
          (mat as THREE.MeshPhysicalMaterial).clearcoat = finishParams.clearcoat;
          (mat as THREE.MeshPhysicalMaterial).clearcoatRoughness = finishParams.clearcoatRoughness;
        }
        mat.needsUpdate = true;
      });
    }

    if (config.rimColor) {
      userData.rimMaterials.forEach((mat) => {
        mat.color.set(config.rimColor!);
        mat.needsUpdate = true;
      });
    }

    if (config.rimStyle && userData.rimContainers && userData.rimMaterials[0]) {
      userData.rimContainers.forEach((container, idx) => {
        const wheelGroup = userData.wheels[idx];
        const wMeta = wheelGroup?.userData || { tireRadius: 0.35, tireWidth: 0.28, sideSign: idx % 2 === 0 ? -1 : 1, hubColor: '#94A3B8' };
        const hubMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(wMeta.hubColor),
          roughness: 0.22,
          metalness: 0.72,
        });
        this.populateRimSpokes(
          container,
          config.rimStyle!,
          wMeta.tireRadius,
          wMeta.tireWidth,
          wMeta.sideSign,
          userData.rimMaterials[0],
          hubMat,
        );
      });
    }

    if (config.spoiler) {
      const carbMat = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.45, metalness: 0.35 });
      this.buildSpoiler(userData.spoilerGroup, config.spoiler, carbMat, userData.bodyMaterials[0]);
    }

    if (config.underglow !== undefined || config.underglowColor) {
      const active = config.underglow ?? false;
      const color = new THREE.Color(config.underglowColor || '#00F0FF');
      userData.underglowLight.color = color;
      userData.underglowLight.intensity = active ? 2.4 : 0;
      (userData.underglowPlane.material as THREE.MeshBasicMaterial).color = color;
      (userData.underglowPlane.material as THREE.MeshBasicMaterial).opacity = active ? 0.36 : 0;
    }

    if (config.nitroFlameColor) {
      const nColor = new THREE.Color(config.nitroFlameColor);
      userData.nitroFlames.forEach((flame) => {
        (flame.material as THREE.MeshBasicMaterial).color = nColor;
      });
    }
  }

  static setVehicleNitro(group: THREE.Group, active: boolean, flameScale: number = 1.0) {
    const userData = group.userData as VehicleUserData;
    if (!userData || !userData.nitroFlames) return;

    userData.nitroFlames.forEach((flame) => {
      const mat = flame.material as THREE.MeshBasicMaterial;
      mat.opacity = active ? 0.85 : 0;
      const s = active ? flameScale : 0.001;
      flame.scale.set(s, s, s * 1.5);
    });
  }

  static rotateWheels(group: THREE.Group, distanceDelta: number) {
    const userData = group.userData as VehicleUserData;
    if (!userData || !userData.wheels) return;
    const rotationAngle = distanceDelta * 1.8;
    userData.wheels.forEach((wheel) => {
      wheel.rotation.x += rotationAngle;
    });
  }

  static setSteeringAngle(group: THREE.Group, angleRad: number) {
    const userData = group.userData as VehicleUserData;
    if (!userData || !userData.frontWheels) return;
    userData.frontWheels.forEach((wheel) => {
      wheel.rotation.y = angleRad;
    });
  }

  static createBillboardTexture(
    text: string,
    isCurrentPlayer: boolean,
    rankText: string = '',
  ): THREE.Texture {
    if (typeof document === 'undefined') return new THREE.Texture();
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    ctx.clearRect(0, 0, 256, 128);

    if (isCurrentPlayer) {
      ctx.fillStyle = 'rgba(8, 13, 25, 0.9)';
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(16, 20, 224, 76, 16);
      } else {
        ctx.rect(16, 20, 224, 76);
      }
      ctx.fill();
      ctx.stroke();

      ctx.shadowColor = '#00F0FF';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#00F0FF';
      ctx.font = 'bold 26px monospace, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('▼ YOU ▼', 128, 44);

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(text.slice(0, 14), 128, 74);
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(32, 36, 192, 54, 12);
      } else {
        ctx.rect(32, 36, 192, 54);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 18px monospace, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = rankText ? `${rankText} ${text.slice(0, 10)}` : text.slice(0, 12);
      ctx.fillText(label, 128, 63);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    return texture;
  }

  static attachPlayerIdentity(
    root: THREE.Group,
    isCurrentPlayer: boolean,
    username: string,
    rankPosition: number = 1,
  ) {
    const ud = root.userData as VehicleUserData;
    if (!ud) return;

    if (ud.indicatorGroup) {
      root.remove(ud.indicatorGroup);
      ud.indicatorGroup = undefined;
    }
    if (ud.groundAura) {
      root.remove(ud.groundAura);
      ud.groundAura = undefined;
    }

    ud.isCurrentPlayer = isCurrentPlayer;

    if (ud.bodyMaterials && ud.bodyMaterials.length > 0) {
      ud.bodyMaterials.forEach((mat) => {
        mat.emissive = new THREE.Color(0x000000);
        mat.emissiveIntensity = 0;
      });
    }

    if (isCurrentPlayer) {
      const auraGeom = new THREE.RingGeometry(1.18, 1.44, 32);
      auraGeom.rotateX(-Math.PI / 2);
      const auraMat = new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const groundAura = new THREE.Mesh(auraGeom, auraMat);
      groundAura.position.set(0, 0.03, 0);
      root.add(groundAura);
      ud.groundAura = groundAura;
    }

    const indicatorGroup = new THREE.Group();
    indicatorGroup.name = 'player_indicator';

    const roofClearanceOffset = ud.isSuv ? 0.65 : 0;

    if (isCurrentPlayer) {
      const chevronGeom = new THREE.ConeGeometry(0.22, 0.45, 4);
      chevronGeom.rotateX(Math.PI);
      const chevron = new THREE.Mesh(
        chevronGeom,
        new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.9 }),
      );
      chevron.position.set(0, 1.65 + roofClearanceOffset, 0);
      indicatorGroup.add(chevron);
      ud.chevronMesh = chevron;
    }

    const texture = this.createBillboardTexture(
      username,
      isCurrentPlayer,
      rankPosition ? `#${rankPosition}` : '',
    );
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }),
    );
    sprite.position.set(0, (isCurrentPlayer ? 2.35 : 1.75) + roofClearanceOffset, 0);
    sprite.scale.set(isCurrentPlayer ? 2.4 : 1.8, isCurrentPlayer ? 1.2 : 0.9, 1);
    indicatorGroup.add(sprite);
    ud.billboardSprite = sprite;

    root.add(indicatorGroup);
    ud.indicatorGroup = indicatorGroup;
  }

  static updatePlayerIdentity(root: THREE.Group, time: number) {
    const ud = root.userData as VehicleUserData;
    if (!ud) return;

    const roofClearanceOffset = ud.isSuv ? 0.65 : 0;

    if (ud.isCurrentPlayer) {
      if (ud.chevronMesh) {
        ud.chevronMesh.position.y = 1.65 + roofClearanceOffset + Math.sin(time * 6) * 0.1;
        ud.chevronMesh.rotation.y = time * 2.5;
      }
      if (ud.groundAura) {
        const pulse = 1.0 + Math.sin(time * 5) * 0.08;
        ud.groundAura.scale.set(pulse, 1, pulse);
        (ud.groundAura.material as THREE.MeshBasicMaterial).opacity = 0.62 + Math.sin(time * 5) * 0.2;
      }
    }
  }

  static updateVehicleDynamics(
    group: THREE.Group,
    speedKmh: number,
    acceleration: number,
    delta: number,
    time: number,
  ) {
    const ud = group.userData as VehicleUserData;
    if (!ud) return;

    if (ud.wheels && ud.wheels.length > 0) {
      const rotSpeed = (speedKmh / 3.6 / 0.35) * delta;
      ud.wheels.forEach((w) => {
        w.rotation.x += rotSpeed;
      });
    }

    if (ud.chassis) {
      const targetPitch = THREE.MathUtils.clamp(acceleration * 0.003, -0.05, 0.05);
      ud.chassis.rotation.x = THREE.MathUtils.lerp(ud.chassis.rotation.x, targetPitch, 0.15);

      const rumbleFreq = 20 + speedKmh * 0.5;
      const rumbleAmp = speedKmh > 5 ? 0.004 : 0.001;
      ud.chassis.position.y = Math.sin(time * rumbleFreq) * rumbleAmp;
    }
  }

  static getDefaultConfigForCar(carId: string): Required<
    Pick<VehicleCustomizationConfig, 'paintColor' | 'finish' | 'rimStyle' | 'rimColor' | 'spoiler'>
  > {
    const normalizedId = carId === 'car_vortex_gt' ? 'car_neon_viper' : carId;
    const spec = VEHICLE_SPECS[normalizedId] || VEHICLE_SPECS.car_cyber_phantom;
    return {
      paintColor: spec.defaultPaint,
      finish: spec.defaultFinish || 'gloss',
      rimStyle: spec.defaultRimStyle || 'standard',
      rimColor: spec.defaultRimColor,
      spoiler: spec.defaultSpoiler || 'sport',
    };
  }

  private static getFinishParams(finish: string) {
    switch (finish) {
      case 'matte':
        return { roughness: 0.72, metalness: 0.08, clearcoat: 0.1, clearcoatRoughness: 0.65 };
      case 'chrome':
        return { roughness: 0.04, metalness: 0.96, clearcoat: 1.0, clearcoatRoughness: 0.03 };
      case 'iridescent':
        return { roughness: 0.18, metalness: 0.65, clearcoat: 1.0, clearcoatRoughness: 0.06 };
      case 'metallic':
        return { roughness: 0.22, metalness: 0.72, clearcoat: 1.0, clearcoatRoughness: 0.06 };
      case 'gloss':
      default:
        return { roughness: 0.12, metalness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.04 };
    }
  }

  static createGhostVehicle(carId: string = 'car_cyber_phantom'): THREE.Group {
    const ghost = this.createVehicle(carId, {
      paintColor: '#55E6F2',
      finish: 'chrome',
      underglow: true,
      underglowColor: '#55E6F2',
    });
    ghost.name = `ghost_vehicle_${carId}`;

    const ghostMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#55E6F2'),
      transparent: true,
      opacity: 0.36,
      roughness: 0.2,
      metalness: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    ghost.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.material = ghostMat;
      }
    });

    return ghost;
  }
}
