import { useEffect, useRef } from 'react';
import * as THREE from 'three';

type PourStageProps = {
  remaining: number; // 0..1000 ml
  cupAmount: number; // 0..1000 ml
  pouring: boolean;
  onActivePourChange?: (actuallyFlowing: boolean) => void;
};

function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x091322);

  const addPanel = (
    color: number,
    intensity: number,
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number] = [0, 0, 0]
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  // Cool overhead softbox + crisp side strips for realistic glass edge speculars
  addPanel(0xe0f9ff, 3.2, 10, 4, [0, 9, 4]);
  addPanel(0x67e8f9, 2.8, 2.4, 10, [-9, 2, 3]);
  addPanel(0xbae6fd, 2.4, 2.8, 10, [9, 3, 2]);
  addPanel(0x38bdf8, 1.4, 8, 2, [0, -5, 5]);
  addPanel(0xfef3c7, 1.5, 4, 4, [5, 6, -7]);
  addPanel(0x6366f1, 1.2, 7, 5, [-6, 5, -6]);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
  return rt.texture;
}

function createBottleLabelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);

  // Dark aged talisman base
  const bgGrad = ctx.createLinearGradient(0, 0, 512, 512);
  bgGrad.addColorStop(0, '#0f1c2e');
  bgGrad.addColorStop(0.5, '#152438');
  bgGrad.addColorStop(1, '#0b1420');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(36, 48, 440, 416);

  // Outer brass/gold border
  ctx.strokeStyle = '#c8a96e';
  ctx.lineWidth = 8;
  ctx.strokeRect(44, 56, 424, 400);

  // Inner cyan energy trim
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(62, 74, 388, 364);

  // Corner diamonds
  const drawDiamond = (cx: number, cy: number, r: number) => {
    ctx.fillStyle = '#c8a96e';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
  };
  drawDiamond(62, 74, 10);
  drawDiamond(450, 74, 10);
  drawDiamond(62, 438, 10);
  drawDiamond(450, 438, 10);

  // Glowing cursed seal ring
  ctx.save();
  ctx.translate(256, 238);
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 24;
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 105, 0, Math.PI * 2);
  ctx.stroke();

  // Swirl arcs inside seal
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.arc(28, 0, 56, Math.PI * 0.25, Math.PI * 0.95);
    ctx.strokeStyle = i % 2 === 0 ? '#a5f3fc' : '#38bdf8';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // Kanji center
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#e0f7ff';
  ctx.font = 'bold 74px "Yu Gothic", "Hiragino Kaku Gothic ProN", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('呪水', 0, 4);
  ctx.restore();

  // Bottom text
  ctx.fillStyle = '#c8a96e';
  ctx.font = 'bold 30px ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MENA MESO • 1.00 L', 256, 396);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createCupTicksTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  const levels = [
    { y: 120, label: '1.0L' },
    { y: 205, label: '0.75' },
    { y: 290, label: '0.50' },
    { y: 375, label: '0.25' },
  ];

  ctx.strokeStyle = 'rgba(207, 250, 254, 0.52)';
  ctx.fillStyle = 'rgba(207, 250, 254, 0.65)';
  ctx.lineWidth = 3;
  ctx.font = 'bold 20px ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  levels.forEach(({ y, label }) => {
    ctx.beginPath();
    ctx.moveTo(210, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    ctx.fillText(label, 264, y);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function PourStage({ remaining, cupAmount, pouring, onActivePourChange }: PourStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ remaining, cupAmount, pouring });
  const flowCallbackRef = useRef(onActivePourChange);

  useEffect(() => {
    stateRef.current = { remaining, cupAmount, pouring };
  }, [remaining, cupAmount, pouring]);

  useEffect(() => {
    flowCallbackRef.current = onActivePourChange;
  }, [onActivePourChange]);

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    camera.position.set(0.15, 2.05, 8.9);
    camera.lookAt(0, 0.4, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    host.appendChild(renderer.domElement);

    const envTexture = createStudioEnvironment(renderer);
    scene.environment = envTexture;

    // --- Lights ---
    const ambient = new THREE.AmbientLight(0x88b4d8, 0.42);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xf0fbff, 2.2);
    keyLight.position.set(-4.5, 8, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -3;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const cyanRim = new THREE.PointLight(0x38bdf8, 12, 14, 1.5);
    cyanRim.position.set(-3.2, 2.4, -2.2);
    scene.add(cyanRim);

    const coolBack = new THREE.PointLight(0x818cf8, 7, 14, 1.5);
    coolBack.position.set(3.5, 3.2, -2.8);
    scene.add(coolBack);

    const cupGlowLight = new THREE.PointLight(0x67e8f9, 0, 5, 1.6);
    cupGlowLight.position.set(-1.35, 0.4, 0.5);
    scene.add(cupGlowLight);

    // --- Table Surface ---
    const tableY = -1.25;
    const tableGeo = new THREE.CylinderGeometry(6.2, 6.2, 0.12, 64);
    const tableMat = new THREE.MeshStandardMaterial({
      color: 0x0b1524,
      roughness: 0.28,
      metalness: 0.45,
      envMapIntensity: 0.9,
    });
    const table = new THREE.Mesh(tableGeo, tableMat);
    table.position.set(0, tableY - 0.06, 0);
    table.receiveShadow = true;
    scene.add(table);

    // Subtle glowing circle etched on table under cup
    const ringGeo = new THREE.RingGeometry(0.92, 0.98, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const cupTableRing = new THREE.Mesh(ringGeo, ringMat);
    cupTableRing.rotation.x = -Math.PI / 2;
    cupTableRing.position.set(-1.35, tableY + 0.004, 0);
    scene.add(cupTableRing);

    // --- Cup (Left) ---
    const cupX = -1.35;
    const cupGroup = new THREE.Group();
    cupGroup.position.set(cupX, tableY, 0);
    scene.add(cupGroup);

    const cupHeight = 1.9;
    const cupBottomR = 0.64;
    const cupTopR = 0.88;
    const cupInnerBottomY = 0.16;
    const cupInnerMaxY = 1.72;

    const cupProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(cupBottomR, 0),
      new THREE.Vector2(cupBottomR + 0.04, 0.08),
      new THREE.Vector2(cupTopR, cupHeight - 0.03),
      new THREE.Vector2(cupTopR + 0.015, cupHeight),
      new THREE.Vector2(cupTopR - 0.045, cupHeight),
      new THREE.Vector2(cupTopR - 0.055, cupHeight - 0.04),
      new THREE.Vector2(cupBottomR - 0.055, cupInnerBottomY),
      new THREE.Vector2(0, cupInnerBottomY),
    ];
    const cupGeo = new THREE.LatheGeometry(cupProfile, 64);
    const cupMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6fbff,
      roughness: 0.06,
      metalness: 0.02,
      transmission: 0.82,
      thickness: 0.22,
      ior: 1.5,
      transparent: true,
      opacity: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.65,
      side: THREE.DoubleSide,
    });
    const cupMesh = new THREE.Mesh(cupGeo, cupMat);
    cupMesh.castShadow = true;
    cupMesh.receiveShadow = true;
    cupGroup.add(cupMesh);

    // Subtle crisp glass rim highlight
    const rimGeo = new THREE.TorusGeometry(cupTopR - 0.015, 0.022, 16, 64);
    const rimMat = new THREE.MeshPhysicalMaterial({
      color: 0xf0feff,
      roughness: 0.04,
      metalness: 0.1,
      transparent: true,
      opacity: 0.65,
      envMapIntensity: 2,
    });
    const cupRim = new THREE.Mesh(rimGeo, rimMat);
    cupRim.rotation.x = Math.PI / 2;
    cupRim.position.y = cupHeight;
    cupGroup.add(cupRim);

    // Etched measurement ticks on front of cup
    const ticksTex = createCupTicksTexture();
    const ticksGeo = new THREE.CylinderGeometry(cupTopR - 0.005, cupBottomR + 0.035, cupHeight - 0.15, 48, 1, true, -0.5, 1.0);
    const ticksMat = new THREE.MeshBasicMaterial({
      map: ticksTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const cupTicks = new THREE.Mesh(ticksGeo, ticksMat);
    cupTicks.position.y = cupHeight * 0.5 + 0.04;
    cupGroup.add(cupTicks);

    // Heavy glass base disc tint
    const cupBaseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(cupBottomR - 0.02, cupBottomR - 0.04, 0.12, 48),
      new THREE.MeshPhysicalMaterial({
        color: 0x7dd3fc,
        roughness: 0.1,
        transmission: 0.55,
        transparent: true,
        opacity: 0.45,
      })
    );
    cupBaseDisc.position.y = 0.08;
    cupGroup.add(cupBaseDisc);

    // Cup Water Volume (built dynamically scaled from 0..1)
    const maxWaterH = cupInnerMaxY - cupInnerBottomY;
    const cupWaterGeo = new THREE.CylinderGeometry(1, 1, 1, 48, 1, false);
    const cupWaterMat = new THREE.MeshPhysicalMaterial({
      color: 0x26b6e0,
      emissive: 0x0b5878,
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.02,
      transmission: 0.48,
      transparent: true,
      opacity: 0.86,
      ior: 1.33,
      envMapIntensity: 1.4,
    });
    const cupWaterBody = new THREE.Mesh(cupWaterGeo, cupWaterMat);
    cupWaterBody.renderOrder = 2;
    cupGroup.add(cupWaterBody);

    // Cup Water Top Surface (ripples when pouring)
    const surfaceGeo = new THREE.CircleGeometry(1, 48);
    // Add concentric subdivisions for ripples
    surfaceGeo.dispose();
    const rippleSurfaceGeo = new THREE.RingGeometry(0.001, 1, 48, 12);
    rippleSurfaceGeo.rotateX(-Math.PI / 2);
    const surfaceBasePos = Float32Array.from(rippleSurfaceGeo.attributes.position.array);
    const surfaceMat = new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.5,
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      envMapIntensity: 1.8,
    });
    const cupWaterSurface = new THREE.Mesh(rippleSurfaceGeo, surfaceMat);
    cupWaterSurface.renderOrder = 3;
    cupGroup.add(cupWaterSurface);

    // Impact Foam / Ripple Rings
    const impactRings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const rGeo = new THREE.RingGeometry(0.08, 0.125, 36);
      rGeo.rotateX(-Math.PI / 2);
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xe0feff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.renderOrder = 5;
      cupGroup.add(rMesh);
      impactRings.push(rMesh);
    }

    // Floating bubbles inside cup water
    const BUBBLE_COUNT = 26;
    const bubbleGeo = new THREE.SphereGeometry(0.022, 8, 8);
    const bubbleMat = new THREE.MeshBasicMaterial({
      color: 0xe0faff,
      transparent: true,
      opacity: 0.72,
    });
    const bubbles: Array<{ mesh: THREE.Mesh; speed: number; angle: number; dist: number; yNorm: number; scale: number }> = [];
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const m = new THREE.Mesh(bubbleGeo, bubbleMat);
      const s = 0.5 + Math.random() * 1.1;
      m.scale.setScalar(s);
      m.visible = false;
      cupGroup.add(m);
      bubbles.push({
        mesh: m,
        speed: 0.45 + Math.random() * 0.9,
        angle: Math.random() * Math.PI * 2,
        dist: Math.random() * 0.85,
        yNorm: Math.random(),
        scale: s,
      });
    }

    // --- Bottle (Right) ---
    const bottleRestPos = new THREE.Vector3(1.72, tableY, 0);
    const bottlePourPos = new THREE.Vector3(0.45, tableY + 2.38, 0);

    // Pivot sits right at the bottle base when resting, smoothly moves to pour position
    const bottlePivot = new THREE.Group();
    bottlePivot.position.copy(bottleRestPos);
    scene.add(bottlePivot);

    // Inner offset so rotating bottlePivot rotates nicely around neck/shoulder center
    const bottleMeshGroup = new THREE.Group();
    bottlePivot.add(bottleMeshGroup);

    const bottleProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.56, 0),
      new THREE.Vector2(0.62, 0.08),
      new THREE.Vector2(0.62, 1.55),
      new THREE.Vector2(0.58, 1.82),
      new THREE.Vector2(0.44, 2.08),
      new THREE.Vector2(0.24, 2.32),
      new THREE.Vector2(0.21, 2.78),
      new THREE.Vector2(0.26, 2.86),
      new THREE.Vector2(0.26, 2.95),
      new THREE.Vector2(0.18, 2.95),
      new THREE.Vector2(0.18, 2.3),
      new THREE.Vector2(0.54, 1.78),
      new THREE.Vector2(0.56, 1.54),
      new THREE.Vector2(0.56, 0.14),
      new THREE.Vector2(0, 0.16),
    ];
    const bottleGeo = new THREE.LatheGeometry(bottleProfile, 64);
    const bottleMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f243b,
      roughness: 0.07,
      metalness: 0.06,
      transmission: 0.72,
      thickness: 0.34,
      ior: 1.52,
      transparent: true,
      opacity: 0.94,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.75,
      side: THREE.DoubleSide,
    });
    const bottleMesh = new THREE.Mesh(bottleGeo, bottleMat);
    bottleMesh.castShadow = true;
    bottleMesh.receiveShadow = true;
    bottleMeshGroup.add(bottleMesh);

    // Bottle neck collar rings (realistic glass bottle detail)
    const collarMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e3a5f,
      roughness: 0.12,
      metalness: 0.25,
      clearcoat: 1.0,
    });
    const collar1 = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.025, 12, 48), collarMat);
    collar1.rotation.x = Math.PI / 2;
    collar1.position.y = 2.74;
    bottleMeshGroup.add(collar1);

    const collar2 = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.022, 12, 48), collarMat);
    collar2.rotation.x = Math.PI / 2;
    collar2.position.y = 2.86;
    bottleMeshGroup.add(collar2);

    // Bottle Cursed Seal Label (wrapped on front arc)
    const labelTex = createBottleLabelTexture();
    const labelGeo = new THREE.CylinderGeometry(0.628, 0.628, 1.05, 48, 1, true, -0.92, 1.84);
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.55,
      metalness: 0.15,
      transparent: true,
      depthWrite: false,
    });
    const bottleLabel = new THREE.Mesh(labelGeo, labelMat);
    bottleLabel.position.y = 0.88;
    bottleMeshGroup.add(bottleLabel);

    // World-space clipping plane for realistic horizontal bottle liquid!
    const bottleClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);

    // Bottle liquid inner mesh (clipped horizontally in world space)
    const bottleLiquidProfile = [
      new THREE.Vector2(0, 0.17),
      new THREE.Vector2(0.54, 0.17),
      new THREE.Vector2(0.54, 1.54),
      new THREE.Vector2(0.5, 1.78),
      new THREE.Vector2(0.35, 2.04),
      new THREE.Vector2(0.17, 2.28),
      new THREE.Vector2(0.17, 2.92),
      new THREE.Vector2(0, 2.92),
    ];
    const bottleLiquidGeo = new THREE.LatheGeometry(bottleLiquidProfile, 48);
    const bottleLiquidMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0e7490,
      emissiveIntensity: 0.75,
      roughness: 0.08,
      metalness: 0.04,
      transparent: true,
      opacity: 0.82,
      clippingPlanes: [bottleClipPlane],
      side: THREE.DoubleSide,
    });
    const bottleLiquid = new THREE.Mesh(bottleLiquidGeo, bottleLiquidMat);
    bottleLiquid.renderOrder = 1;
    bottleMeshGroup.add(bottleLiquid);

    // Glowing meniscus cap for upright/slightly-tilted bottle water
    const bottleMeniscusGeo = new THREE.CircleGeometry(0.52, 36);
    bottleMeniscusGeo.rotateX(-Math.PI / 2);
    const bottleMeniscusMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const bottleMeniscus = new THREE.Mesh(bottleMeniscusGeo, bottleMeniscusMat);
    bottleMeniscus.renderOrder = 2;
    scene.add(bottleMeniscus);

    // Spout marker at exact mouth of bottle
    const spoutMarker = new THREE.Object3D();
    spoutMarker.position.set(0, 2.93, 0);
    bottleMeshGroup.add(spoutMarker);

    // Mouth glow sphere when pouring
    const mouthGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      new THREE.MeshBasicMaterial({
        color: 0xbff6ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    spoutMarker.add(mouthGlow);

    // --- Pour Stream (dynamic curved tube from exact spout to exact cup surface!) ---
    const STREAM_SEGMENTS = 28;
    const streamMat = new THREE.MeshPhysicalMaterial({
      color: 0x7ce8ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.68,
      roughness: 0.04,
      metalness: 0.05,
      transparent: true,
      opacity: 0.88,
      clearcoat: 1.0,
    });
    const streamHighlightMat = new THREE.MeshBasicMaterial({
      color: 0xf0feff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    let streamMesh: THREE.Mesh | null = null;
    let streamCoreMesh: THREE.Mesh | null = null;

    // --- Splash Droplets ---
    const DROP_COUNT = 22;
    const dropGeo = new THREE.SphereGeometry(0.032, 8, 8);
    const dropMat = new THREE.MeshBasicMaterial({
      color: 0xdffcff,
      transparent: true,
      opacity: 0.9,
    });
    type Droplet = {
      mesh: THREE.Mesh;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      life: number;
      maxLife: number;
    };
    const droplets: Droplet[] = [];
    for (let i = 0; i < DROP_COUNT; i++) {
      const m = new THREE.Mesh(dropGeo, dropMat);
      m.visible = false;
      scene.add(m);
      droplets.push({
        mesh: m,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
      });
    }

    // --- Resize Observer ---
    const handleResize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(host);
    handleResize();

    // --- Animation State ---
    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let pourProgress = 0; // 0 = resting on table, 1 = lifted & pouring
    let displayCupFrac = stateRef.current.cupAmount / 1000;
    let displayRemFrac = stateRef.current.remaining / 1000;
    let lastFlowState = false;
    let dropSpawnAcc = 0;

    const spoutWorld = new THREE.Vector3();
    const targetPos = new THREE.Vector3();
    const bottleWorldCenter = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const { remaining: rem, cupAmount: cup, pouring: wantPour } = stateRef.current;
      const canPour = wantPour && rem > 0 && cup < 1000;

      // Smoothly move bottle between rest and pour position
      const pourSpeed = canPour ? 3.2 : 2.8;
      pourProgress += ((canPour ? 1 : 0) - pourProgress) * Math.min(1, dt * pourSpeed);

      // Smooth water levels
      displayCupFrac += (cup / 1000 - displayCupFrac) * Math.min(1, dt * 11);
      displayRemFrac += (rem / 1000 - displayRemFrac) * Math.min(1, dt * 11);

      // Ease curves for lift & tilt (tilt lags slightly behind lift for realistic feel)
      const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
      const liftT = easeOut(Math.min(1, pourProgress * 1.18));
      const tiltT = easeOut(Math.max(0, Math.min(1, (pourProgress - 0.12) / 0.88)));

      // Position bottlePivot
      targetPos.lerpVectors(bottleRestPos, bottlePourPos, liftT);
      // Slight subtle arc up during transition
      targetPos.y += Math.sin(liftT * Math.PI) * 0.35;
      bottlePivot.position.copy(targetPos);

      // Shift mesh inside pivot so when tilted, rotation happens around the shoulder/neck!
      const pivotShiftY = -2.25 * tiltT;
      bottleMeshGroup.position.set(0, pivotShiftY, 0);

      // Tilt bottle left (+Z rotation tilts top to the left!)
      const baseTilt = tiltT * 1.48; // ~85° tilt toward the cup!
      const wobble = canPour ? Math.sin(elapsed * 7.5) * 0.015 : 0;
      bottlePivot.rotation.z = baseTilt + wobble;
      bottlePivot.updateMatrixWorld(true);

      // Compute exact spout world position
      spoutMarker.getWorldPosition(spoutWorld);

      // Update cup water height & width matching inner tapered profile
      const clampedCup = Math.max(0, Math.min(1, displayCupFrac));
      const waterH = maxWaterH * clampedCup;
      const surfaceLocalY = cupInnerBottomY + waterH;
      const radiusAt = (hFrac: number) =>
        cupBottomR - 0.058 + (cupTopR - 0.06 - (cupBottomR - 0.058)) * hFrac;
      const topR = radiusAt(clampedCup);
      const botR = cupBottomR - 0.058;

      if (clampedCup > 0.004) {
        cupWaterBody.visible = true;
        cupWaterSurface.visible = true;

        // Build tapered cylinder cleanly via scale + position
        cupWaterBody.geometry.dispose();
        cupWaterBody.geometry = new THREE.CylinderGeometry(topR, botR, Math.max(0.01, waterH), 48, 1, false);
        cupWaterBody.position.y = cupInnerBottomY + waterH * 0.5;

        cupWaterSurface.position.y = surfaceLocalY;
        cupWaterSurface.scale.set(topR, 1, topR);

        // Animate concentric ripples on cup surface
        const flowing = canPour && tiltT > 0.52;
        const rippleAmp = flowing ? 0.032 : 0.007;
        const rippleFreq = flowing ? 14 : 4;
        const sPos = rippleSurfaceGeo.attributes.position;
        for (let i = 0; i < sPos.count; i++) {
          const bx = surfaceBasePos[i * 3];
          const bz = surfaceBasePos[i * 3 + 2];
          const dist = Math.hypot(bx, bz);
          const wave = Math.sin(dist * 16 - elapsed * rippleFreq) * rippleAmp * (1 - dist * 0.35);
          sPos.setY(i, wave);
        }
        sPos.needsUpdate = true;
        rippleSurfaceGeo.computeVertexNormals();
      } else {
        cupWaterBody.visible = false;
        cupWaterSurface.visible = false;
      }

      // Compute bottle liquid horizontal world clipping plane
      bottleLiquid.visible = displayRemFrac > 0.006;
      if (bottleLiquid.visible) {
        const localBottomY = 0.2;
        const localTopY = 2.02;
        const localWaterY = localBottomY + (localTopY - localBottomY) * displayRemFrac;
        const localLevelPt = new THREE.Vector3(0, localWaterY, 0);
        localLevelPt.applyMatrix4(bottleMeshGroup.matrixWorld);

        const slosh = canPour ? Math.sin(elapsed * 9) * 0.025 : Math.sin(elapsed * 2.5) * 0.008 * pourProgress;
        bottleClipPlane.normal.set(Math.sin(slosh), -Math.cos(slosh), 0).normalize();
        bottleClipPlane.constant = localLevelPt.y;

        // Show horizontal meniscus disc when mostly upright
        const showMeniscus = tiltT < 0.42;
        bottleMeniscus.visible = showMeniscus;
        if (showMeniscus) {
          bottleMeshGroup.localToWorld(bottleWorldCenter.set(0, localWaterY, 0));
          bottleMeniscus.position.copy(bottleWorldCenter);
          bottleMeniscus.rotation.set(0, 0, slosh);
          // Slightly widen ellipse when tilted
          const stretch = 1 / Math.max(0.55, Math.cos(bottlePivot.rotation.z));
          bottleMeniscus.scale.set(Math.min(1.06, stretch * 0.96), 1, 0.98);
        }
      } else {
        bottleMeniscus.visible = false;
      }

      // Determine active water stream flowing state
      const isFlowing = canPour && tiltT > 0.56;
      if (isFlowing !== lastFlowState) {
        lastFlowState = isFlowing;
        flowCallbackRef.current?.(isFlowing);
      }

      // Cup water impact point in world space
      const impactWorldY = tableY + Math.max(cupInnerBottomY, surfaceLocalY);
      const impactWorld = new THREE.Vector3(cupX - 0.02, impactWorldY, 0.02);

      // Build dynamic parabolic pouring stream from exact spout to exact cup surface!
      if (streamMesh) {
        scene.remove(streamMesh);
        streamMesh.geometry.dispose();
        streamMesh = null;
      }
      if (streamCoreMesh) {
        scene.remove(streamCoreMesh);
        streamCoreMesh.geometry.dispose();
        streamCoreMesh = null;
      }

      if (isFlowing) {
        const mouthMat = mouthGlow.material as THREE.MeshBasicMaterial;
        mouthMat.opacity = 0.72 + Math.sin(elapsed * 22) * 0.16;

        cupGlowLight.intensity = 5.5 + Math.sin(elapsed * 16) * 1.2;
        cupGlowLight.position.set(cupX, impactWorldY + 0.15, 0.45);

        const p0 = spoutWorld.clone();
        const p3 = impactWorld.clone();
        const sway = Math.sin(elapsed * 24) * 0.018;
        const p1 = new THREE.Vector3(
          THREE.MathUtils.lerp(p0.x, p3.x, 0.36) - 0.14 + sway,
          p0.y - (p0.y - p3.y) * 0.12,
          0
        );
        const p2 = new THREE.Vector3(
          THREE.MathUtils.lerp(p0.x, p3.x, 0.78) - 0.02 - sway * 0.5,
          p0.y - (p0.y - p3.y) * 0.56,
          0
        );
        const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
        const tubeGeo = new THREE.TubeGeometry(curve, STREAM_SEGMENTS, 0.056, 14, false);
        // Taper stream thickness organically as gravity accelerates it + ripple width
        const posAttr = tubeGeo.attributes.position;
        const v = new THREE.Vector3();
        const center = new THREE.Vector3();
        const radialSegments = 14;
        for (let i = 0; i <= STREAM_SEGMENTS; i++) {
          const t = i / STREAM_SEGMENTS;
          curve.getPointAt(t, center);
          const taper = (1.15 - t * 0.46) * (1 + Math.sin(t * 18 - elapsed * 28) * 0.11);
          for (let j = 0; j <= radialSegments; j++) {
            const idx = i * (radialSegments + 1) + j;
            v.fromBufferAttribute(posAttr, idx);
            v.sub(center).multiplyScalar(taper).add(center);
            posAttr.setXYZ(idx, v.x, v.y, v.z);
          }
        }
        tubeGeo.computeVertexNormals();
        streamMesh = new THREE.Mesh(tubeGeo, streamMat);
        streamMesh.renderOrder = 4;
        scene.add(streamMesh);

        // Bright inner rushing highlight core
        const coreGeo = new THREE.TubeGeometry(curve, STREAM_SEGMENTS, 0.022, 8, false);
        streamCoreMesh = new THREE.Mesh(coreGeo, streamHighlightMat);
        streamCoreMesh.renderOrder = 5;
        scene.add(streamCoreMesh);

        // Spawn splash droplets at impact point
        dropSpawnAcc += dt;
        if (dropSpawnAcc > 0.028) {
          dropSpawnAcc = 0;
          const inactive = droplets.find((d) => d.life <= 0);
          if (inactive) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 0.65 + Math.random() * 1.15;
            inactive.pos.set(impactWorld.x, impactWorld.y + 0.04, impactWorld.z);
            inactive.vel.set(Math.cos(angle) * speed * 0.65, 1.35 + Math.random() * 1.25, Math.sin(angle) * speed * 0.65);
            inactive.maxLife = 0.36 + Math.random() * 0.24;
            inactive.life = inactive.maxLife;
            inactive.mesh.scale.setScalar(0.65 + Math.random() * 0.75);
            inactive.mesh.visible = true;
          }
        }
      } else {
        (mouthGlow.material as THREE.MeshBasicMaterial).opacity = 0;
        cupGlowLight.intensity += (clampedCup * 1.8 - cupGlowLight.intensity) * Math.min(1, dt * 6);
      }

      // Animate expanding impact rings on top of cup water
      impactRings.forEach((ring, i) => {
        const mat = ring.material as THREE.MeshBasicMaterial;
        if (isFlowing) {
          const phase = (elapsed * 1.6 + i * 0.33) % 1;
          ring.position.set(-0.02, surfaceLocalY + 0.012, 0.02);
          ring.scale.setScalar(0.6 + phase * Math.max(1.2, topR * 4.5));
          mat.opacity = (1 - phase) * 0.68;
        } else {
          mat.opacity *= Math.max(0, 1 - dt * 5);
        }
      });

      // Animate splash droplets with gravity
      droplets.forEach((d) => {
        if (d.life <= 0) {
          d.mesh.visible = false;
          return;
        }
        d.life -= dt;
        d.vel.y -= 7.8 * dt;
        d.pos.addScaledVector(d.vel, dt);
        d.mesh.position.copy(d.pos);
        const fade = Math.max(0, d.life / d.maxLife);
        d.mesh.scale.setScalar(fade * 0.95);
        if (d.life <= 0) d.mesh.visible = false;
      });

      // Animate rising bubbles inside cup water
      bubbles.forEach((b) => {
        if (clampedCup < 0.04) {
          b.mesh.visible = false;
          return;
        }
        b.mesh.visible = true;
        const speedBoost = isFlowing ? 2.4 : 0.7;
        b.yNorm += dt * b.speed * speedBoost * 0.38;
        if (b.yNorm > 1) {
          b.yNorm = 0;
          b.angle = Math.random() * Math.PI * 2;
          b.dist = Math.random() * (isFlowing ? 0.88 : 0.75);
        }
        const curR = radiusAt(b.yNorm * clampedCup) * b.dist * 0.85;
        const wobbleAng = b.angle + Math.sin(elapsed * 4 + b.yNorm * 8) * 0.2;
        b.mesh.position.set(
          Math.cos(wobbleAng) * curR,
          cupInnerBottomY + b.yNorm * waterH,
          Math.sin(wobbleAng) * curR
        );
        b.mesh.scale.setScalar(b.scale * (isFlowing ? 1.15 : 0.85));
      });

      // Subtle cup glow breathing on table ring
      ringMat.opacity = isFlowing ? 0.45 + Math.sin(elapsed * 12) * 0.12 : 0.18 + clampedCup * 0.18;

      // Subtle camera breathing
      camera.position.x = 0.15 + Math.sin(elapsed * 0.35) * 0.08;
      camera.lookAt(0, 0.38, 0);

      // Suppress unused var warning
      void upVec;

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      if (streamMesh) {
        scene.remove(streamMesh);
        streamMesh.geometry.dispose();
      }
      if (streamCoreMesh) {
        scene.remove(streamCoreMesh);
        streamCoreMesh.geometry.dispose();
      }
      envTexture.dispose();
      labelTex.dispose();
      ticksTex.dispose();
      tableGeo.dispose();
      tableMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      cupGeo.dispose();
      cupMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      ticksGeo.dispose();
      ticksMat.dispose();
      cupWaterGeo.dispose();
      cupWaterMat.dispose();
      rippleSurfaceGeo.dispose();
      surfaceMat.dispose();
      impactRings.forEach((r) => {
        r.geometry.dispose();
        (r.material as THREE.Material).dispose();
      });
      bubbleGeo.dispose();
      bubbleMat.dispose();
      bottleGeo.dispose();
      bottleMat.dispose();
      collarMat.dispose();
      labelGeo.dispose();
      labelMat.dispose();
      bottleLiquidGeo.dispose();
      bottleLiquidMat.dispose();
      bottleMeniscusGeo.dispose();
      bottleMeniscusMat.dispose();
      streamMat.dispose();
      streamHighlightMat.dispose();
      dropGeo.dispose();
      dropMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative h-[430px] w-full select-none overflow-hidden rounded-2xl"
      aria-label="Interactive 3D bottle pouring into glass cup"
    />
  );
}
