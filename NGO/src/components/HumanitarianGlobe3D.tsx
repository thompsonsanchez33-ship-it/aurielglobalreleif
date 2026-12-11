import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Compass, Globe2, Play, ArrowUpRight, RotateCw } from 'lucide-react';
import { COUNTRY_MISSIONS, CountryMission } from '../data/ngoData';

interface HumanitarianGlobe3DProps {
  selectedMissionId: string | null;
  onSelectMission: (id: string | null) => void;
  onDonateForMission: (missionId: string) => void;
  onWatchDocumentary: (chapterIndex?: number) => void;
}

// Pre-allocated math scratch objects (zero GC in render loop)
const _vec3A = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _scaleVec = new THREE.Vector3(1, 1, 1);

const GLOBE_RADIUS = 2.15;

// Convert lat/lng (degrees) to 3D position on sphere matching equirectangular UV orientation
function latLngToVector3(lat: number, lng: number, radius: number, target = new THREE.Vector3()): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return target.set(x, y, z);
}

// Procedural World Map CanvasTexture (0 external 404 dependencies)
function createEarthTextures(maxAnisotropy: number): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const width = 2048;
  const height = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  // Deep obsidian ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#070B12');
  oceanGrad.addColorStop(0.5, '#0A111C');
  oceanGrad.addColorStop(1, '#06090F');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Ocean roughness (smoother satin ocean ~ 0.34 -> grayscale 88)
  rCtx.fillStyle = 'rgb(88, 88, 88)';
  rCtx.fillRect(0, 0, width, height);

  // Subtle lat/lng bathymetric graticule
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.08)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = ((lon + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Simplified high-fidelity continent polygons (lon, lat)
  const continents: [number, number][][] = [
    // North America
    [
      [-168, 65], [-160, 71], [-135, 70], [-120, 74], [-95, 74], [-80, 70], [-65, 62],
      [-55, 52], [-66, 44], [-75, 36], [-81, 25], [-89, 21], [-84, 10], [-78, 8],
      [-85, 11], [-94, 15], [-105, 20], [-112, 28], [-118, 33], [-124, 42], [-125, 49],
      [-136, 58], [-152, 60], [-164, 56], [-168, 65],
    ],
    // Greenland
    [
      [-52, 60], [-42, 60], [-22, 70], [-18, 81], [-45, 83], [-68, 77], [-56, 68], [-52, 60],
    ],
    // South America
    [
      [-78, 9], [-71, 12], [-61, 10], [-50, 1], [-35, -6], [-38, -15], [-42, -23],
      [-52, -33], [-62, -41], [-68, -54], [-73, -54], [-75, -45], [-71, -30],
      [-71, -18], [-81, -5], [-78, 9],
    ],
    // Europe
    [
      [-9, 37], [-9, 43], [-2, 43], [-5, 48], [2, 51], [8, 54], [10, 58], [5, 61],
      [15, 69], [28, 71], [42, 67], [58, 69], [60, 55], [48, 46], [39, 45], [30, 46],
      [28, 41], [23, 37], [18, 40], [15, 38], [12, 43], [7, 44], [3, 42], [-5, 36], [-9, 37],
    ],
    // UK & Ireland
    [[-6, 50], [1, 51], [-2, 58], [-6, 57], [-6, 50]],
    // Africa
    [
      [-6, 35], [10, 37], [15, 32], [25, 32], [33, 31], [39, 21], [43, 12], [51, 12],
      [48, 3], [41, -3], [40, -14], [35, -24], [28, -33], [18, -35], [14, -22],
      [12, -12], [9, -1], [8, 4], [2, 6], [-8, 5], [-16, 12], [-17, 17], [-13, 27], [-6, 35],
    ],
    // Madagascar
    [[44, -25], [49, -12], [50, -16], [47, -25], [44, -25]],
    // Asia
    [
      [28, 41], [36, 37], [35, 31], [40, 28], [44, 13], [59, 22], [56, 26], [49, 30],
      [54, 25], [62, 25], [68, 23], [73, 18], [77, 8], [81, 14], [88, 22], [94, 18],
      [98, 12], [103, 2], [104, 10], [109, 13], [107, 21], [116, 23], [121, 31],
      [119, 38], [126, 35], [129, 40], [135, 44], [142, 54], [160, 56], [175, 65],
      [170, 69], [140, 73], [105, 77], [75, 73], [60, 69], [58, 55], [46, 44], [38, 42], [28, 41],
    ],
    // Japan
    [[130, 32], [136, 34], [141, 38], [144, 44], [140, 42], [136, 37], [130, 32]],
    // Indonesia / Maritime SE Asia
    [[96, 5], [105, -6], [114, -8], [106, -3], [96, 5]],
    [[110, 1], [118, 5], [118, -3], [110, -3], [110, 1]],
    // Australia
    [
      [114, -22], [122, -17], [131, -12], [136, -12], [142, -11], [146, -18],
      [153, -26], [150, -37], [141, -38], [134, -34], [126, -33], [115, -34], [114, -22],
    ],
    // New Zealand
    [[167, -46], [178, -37], [175, -42], [167, -46]],
    // Antarctica strip
    [[-180, -72], [180, -72], [180, -90], [-180, -90], [-180, -72]],
  ];

  const drawPolygon = (targetCtx: CanvasRenderingContext2D, pts: [number, number][]) => {
    targetCtx.beginPath();
    pts.forEach(([lon, lat], idx) => {
      const x = ((lon + 180) / 360) * width;
      const y = ((90 - lat) / 180) * height;
      if (idx === 0) targetCtx.moveTo(x, y);
      else targetCtx.lineTo(x, y);
    });
    targetCtx.closePath();
  };

  continents.forEach((poly) => {
    drawPolygon(ctx, poly);
    ctx.fillStyle = '#1B2331';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Landmass roughness (matte ~ 0.80 -> grayscale 204)
    drawPolygon(rCtx, poly);
    rCtx.fillStyle = 'rgb(204, 204, 204)';
    rCtx.fill();
  });

  // Subtle continental relief stipple on color canvas
  ctx.fillStyle = 'rgba(244, 241, 234, 0.03)';
  for (let i = 0; i < 1800; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * width;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * height;
    ctx.fillRect(x, y, 2, 2);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAnisotropy;
  colorMap.wrapS = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.wrapS = THREE.RepeatWrapping;

  return { colorMap, roughnessMap };
}

function createBrassDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#C9A449';
  ctx.fillRect(0, 0, 1024, 64);

  ctx.fillStyle = '#3B2F12';
  for (let i = 0; i < 120; i++) {
    const x = (i / 120) * 1024;
    const tall = i % 5 === 0;
    ctx.fillRect(x, tall ? 8 : 20, tall ? 3 : 1.5, tall ? 48 : 24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

export const HumanitarianGlobe3D: React.FC<HumanitarianGlobe3DProps> = ({
  selectedMissionId,
  onSelectMission,
  onDonateForMission,
  onWatchDocumentary,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [webglError, setWebglError] = useState(false);

  const selectedIdRef = useRef<string | null>(selectedMissionId);
  const autoOrbitRef = useRef<boolean>(autoOrbit);
  const onSelectRef = useRef(onSelectMission);
  const flyTargetRef = useRef<THREE.Vector3 | null>(null);

  useEffect(() => {
    selectedIdRef.current = selectedMissionId;
    if (selectedMissionId) {
      const m = COUNTRY_MISSIONS.find((c) => c.id === selectedMissionId);
      if (m) {
        const dir = latLngToVector3(m.lat, m.lng, 1).normalize();
        flyTargetRef.current = dir.multiplyScalar(5.45);
      }
    } else {
      flyTargetRef.current = new THREE.Vector3(1.8, 1.4, 5.4);
    }
  }, [selectedMissionId]);

  useEffect(() => {
    autoOrbitRef.current = autoOrbit;
  }, [autoOrbit]);

  useEffect(() => {
    onSelectRef.current = onSelectMission;
  }, [onSelectMission]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL guard (exact pattern from threejs skill)
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#080A0D');
    scene.fog = new THREE.FogExp2('#080A0D', 0.038);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(1.8, 1.4, 5.4);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.minDistance = 3.8;
    controls.maxDistance = 8.8;
    controls.rotateSpeed = 0.65;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 0.42;

    controls.addEventListener('start', () => {
      // Cancel scripted fly-to so it never fights user drag
      flyTargetRef.current = null;
    });

    // Studio 3-point + warm/cool hemisphere lighting
    const hemiLight = new THREE.HemisphereLight('#8AB4F8', '#221C13', 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF3DA', 2.4);
    keyLight.position.set(6, 5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#4B82EA', 1.35);
    rimLight.position.set(-6, -2, -5);
    scene.add(rimLight);

    // Master Sculpture Group
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { colorMap, roughnessMap } = createEarthTextures(maxAniso);
    const dialTex = createBrassDialTexture(maxAniso);

    // 1. Earth Core Sphere
    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
    const earthMat = new THREE.MeshStandardMaterial({
      map: colorMap,
      roughnessMap,
      roughness: 0.9,
      metalness: 0.18,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    globeGroup.add(earthMesh);

    // 2. Fresnel Atmosphere Shell
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.055, 64, 48);
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      uniforms: {
        uColorInner: { value: new THREE.Color('#3B82F6') },
        uColorGold: { value: new THREE.Color('#D4AF37') },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPosition = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        uniform vec3 uColorInner;
        uniform vec3 uColorGold;
        void main() {
          vec3 viewDir = normalize(vViewPosition);
          float rim = pow(0.68 - dot(vNormal, viewDir), 3.0);
          vec3 col = mix(uColorInner, uColorGold, 0.32);
          gl_FragColor = vec4(col, clamp(rim * 0.85, 0.0, 0.75));
        }
      `,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    globeGroup.add(atmoMesh);

    // 3. Armillary Gimbal Rings (Brushed Champagne Gold & Titanium)
    const brassMat = new THREE.MeshPhysicalMaterial({
      map: dialTex,
      color: '#DFBE6F',
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: 0.8,
      clearcoat: 0.4,
    });

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: '#5B677D',
      metalness: 0.85,
      roughness: 0.28,
    });

    const eqRingGeo = new THREE.TorusGeometry(GLOBE_RADIUS * 1.2, 0.022, 16, 128);
    const eqRing = new THREE.Mesh(eqRingGeo, brassMat);
    eqRing.rotation.x = Math.PI / 2;
    globeGroup.add(eqRing);

    const meridianGeo = new THREE.TorusGeometry(GLOBE_RADIUS * 1.32, 0.014, 16, 128);
    const meridianRing = new THREE.Mesh(meridianGeo, titaniumMat);
    meridianRing.rotation.y = Math.PI / 5;
    meridianRing.rotation.x = 0.28;
    globeGroup.add(meridianRing);

    // Polar axis finials
    const finialGeo = new THREE.ConeGeometry(0.05, 0.24, 16);
    const northFinial = new THREE.Mesh(finialGeo, brassMat);
    northFinial.position.set(0, GLOBE_RADIUS * 1.07, 0);
    globeGroup.add(northFinial);

    const southFinial = new THREE.Mesh(finialGeo, brassMat);
    southFinial.rotation.x = Math.PI;
    southFinial.position.set(0, -GLOBE_RADIUS * 1.07, 0);
    globeGroup.add(southFinial);

    // 4. Starfield InstancedMesh
    const starCount = 420;
    const starGeo = new THREE.SphereGeometry(0.018, 6, 6);
    const starMat = new THREE.MeshBasicMaterial({ color: '#C8D1E0', transparent: true, opacity: 0.65 });
    const starInstanced = new THREE.InstancedMesh(starGeo, starMat, starCount);
    for (let i = 0; i < starCount; i++) {
      const r = 14 + ((i * 73) % 16);
      const theta = i * 2.39996;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / starCount);
      _vec3A.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      const s = 0.5 + (i % 5) * 0.22;
      _scaleVec.set(s, s, s);
      _quat.identity();
      _mat4.compose(_vec3A, _quat, _scaleVec);
      starInstanced.setMatrixAt(i, _mat4);
    }
    starInstanced.instanceMatrix.needsUpdate = true;
    starInstanced.computeBoundingSphere();
    scene.add(starInstanced);

    // 5. Composite 3-Part Country Relief Beacons + Raycast Proxies
    const clickableProxies: THREE.Mesh[] = [];
    const beaconRefs: Map<
      string,
      { group: THREE.Group; crown: THREE.Mesh; halo: THREE.Mesh; mat: THREE.MeshStandardMaterial }
    > = new Map();

    const plinthGeo = new THREE.TorusGeometry(0.065, 0.01, 10, 28);
    const spireGeo = new THREE.CylinderGeometry(0.008, 0.022, 0.22, 12);
    const crownGeo = new THREE.SphereGeometry(0.036, 16, 16);
    const haloGeo = new THREE.RingGeometry(0.055, 0.072, 24);
    const proxyGeo = new THREE.SphereGeometry(0.16, 10, 10);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });

    COUNTRY_MISSIONS.forEach((mission) => {
      const normal = latLngToVector3(mission.lat, mission.lng, 1).normalize();
      const surfacePos = normal.clone().multiplyScalar(GLOBE_RADIUS + 0.005);

      const beaconGroup = new THREE.Group();
      beaconGroup.position.copy(surfacePos);
      beaconGroup.quaternion.setFromUnitVectors(_upVec, normal);

      // Part 1: Plinth
      const plinth = new THREE.Mesh(plinthGeo, brassMat);
      plinth.rotation.x = Math.PI / 2;
      beaconGroup.add(plinth);

      // Part 2: Spire
      const spire = new THREE.Mesh(spireGeo, brassMat);
      spire.position.y = 0.11;
      beaconGroup.add(spire);

      // Part 3: Emissive Crown + Halo
      const crownMat = new THREE.MeshStandardMaterial({
        color: '#F6D365',
        emissive: '#D4AF37',
        emissiveIntensity: 1.4,
        roughness: 0.2,
        metalness: 0.3,
      });
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.y = 0.23;
      beaconGroup.add(crown);

      const haloMat = new THREE.MeshBasicMaterial({
        color: '#F6D365',
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.012;
      beaconGroup.add(halo);

      // Raycast proxy on Layer 1
      const proxy = new THREE.Mesh(proxyGeo, proxyMat);
      proxy.position.y = 0.14;
      proxy.layers.set(1);
      proxy.userData.missionId = mission.id;
      beaconGroup.add(proxy);
      clickableProxies.push(proxy);

      globeGroup.add(beaconGroup);
      beaconRefs.set(mission.id, { group: beaconGroup, crown, halo, mat: crownMat });
    });

    // 6. Humanitarian Aid Corridor Arcs from Geneva (WHO/UNO) & New York (UNO)
    const genevaPos = latLngToVector3(46.2, 6.14, GLOBE_RADIUS + 0.01);
    const nycPos = latLngToVector3(40.71, -74.0, GLOBE_RADIUS + 0.01);

    // Hub markers for Geneva & New York
    [genevaPos, nycPos].forEach((hubPos) => {
      const hubMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 12, 12),
        new THREE.MeshStandardMaterial({ color: '#60A5FA', emissive: '#3B82F6', emissiveIntensity: 1.6 })
      );
      hubMesh.position.copy(hubPos);
      globeGroup.add(hubMesh);
    });

    const curves: THREE.QuadraticBezierCurve3[] = [];
    const arcTubeMat = new THREE.MeshBasicMaterial({
      color: '#D4AF37',
      transparent: true,
      opacity: 0.34,
    });
    const arcTubeLapisMat = new THREE.MeshBasicMaterial({
      color: '#60A5FA',
      transparent: true,
      opacity: 0.28,
    });

    COUNTRY_MISSIONS.forEach((mission, idx) => {
      const origin = idx % 2 === 0 ? genevaPos : nycPos;
      const dest = latLngToVector3(mission.lat, mission.lng, GLOBE_RADIUS + 0.02);
      const mid = origin.clone().add(dest).multiplyScalar(0.5);
      const dist = origin.distanceTo(dest);
      mid.normalize().multiplyScalar(GLOBE_RADIUS + 0.35 + dist * 0.24);

      const curve = new THREE.QuadraticBezierCurve3(origin, mid, dest);
      curves.push(curve);

      const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.008, 6, false);
      const tubeMesh = new THREE.Mesh(tubeGeo, idx % 2 === 0 ? arcTubeMat : arcTubeLapisMat);
      globeGroup.add(tubeMesh);
    });

    // Traveling Supply Packets along arcs via InstancedMesh
    const packetsPerArc = 2;
    const totalPackets = curves.length * packetsPerArc;
    const packetGeo = new THREE.SphereGeometry(0.024, 8, 8);
    const packetMat = new THREE.MeshBasicMaterial({ color: '#FFE599' });
    const packetInstanced = new THREE.InstancedMesh(packetGeo, packetMat, totalPackets);
    packetInstanced.frustumCulled = false;
    globeGroup.add(packetInstanced);

    // Raycasting setup
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let hoveredId: string | null = null;
    let lastHoverCheck = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableProxies, false);
      if (hits.length > 0) {
        hoveredId = hits[0].object.userData.missionId as string;
        canvas.style.cursor = 'pointer';
      } else {
        hoveredId = null;
        canvas.style.cursor = 'grab';
      }
    };

    let pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // Ignore drags

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableProxies, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.missionId as string;
        onSelectRef.current(hitId);
      }
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation loop with software WebGL pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Slow gimbal rotation
      meridianRing.rotation.z = elapsed * 0.06;

      // Smooth exponential damping toward selected country target
      if (flyTargetRef.current) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, flyTargetRef.current.x, 4.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, flyTargetRef.current.y, 4.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, flyTargetRef.current.z, 4.2, dt);
        if (camera.position.distanceTo(flyTargetRef.current) < 0.03) {
          flyTargetRef.current = null;
        }
      }

      controls.autoRotate = !isSoftwareGl && autoOrbitRef.current && !selectedIdRef.current && !flyTargetRef.current;
      controls.update();

      // Update beacons highlight state
      beaconRefs.forEach((b, id) => {
        const isSelected = selectedIdRef.current === id;
        const isHovered = hoveredId === id;
        const targetScale = isSelected ? 1.45 : isHovered ? 1.25 : 1.0;
        b.crown.scale.setScalar(THREE.MathUtils.damp(b.crown.scale.x, targetScale, 8, dt));
        const haloPulse = isSelected ? 1.25 + Math.sin(elapsed * 3.5) * 0.18 : 1.0;
        b.halo.scale.setScalar(haloPulse);
        b.mat.emissiveIntensity = isSelected ? 2.6 : isHovered ? 2.0 : 1.3;
      });

      // Animate traveling supply packets along Bezier arcs
      let pIdx = 0;
      for (let i = 0; i < curves.length; i++) {
        for (let k = 0; k < packetsPerArc; k++) {
          const t = (elapsed * 0.24 + i * 0.13 + k * 0.5) % 1;
          curves[i].getPointAt(t, _vec3A);
          const s = Math.sin(t * Math.PI) * 1.15;
          _scaleVec.set(s, s, s);
          _quat.identity();
          _mat4.compose(_vec3A, _quat, _scaleVec);
          packetInstanced.setMatrixAt(pIdx++, _mat4);
        }
      }
      packetInstanced.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      controls.dispose();
      colorMap.dispose();
      roughnessMap.dispose();
      dialTex.dispose();
      envTarget.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });

      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  const activeMission: CountryMission | undefined = COUNTRY_MISSIONS.find(
    (m) => m.id === selectedMissionId
  );

  return (
    <section id="atlas" className="relative w-full min-h-[760px] h-[calc(100vh-72px)] max-h-[960px] overflow-hidden bg-[#080A0D] border-b border-white/10">
      {/* Isolated WebGL Canvas Mount */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Interactive 3D Humanitarian Aid Globe"
      />

      {/* Graceful WebGL Fallback if GPU unavailable */}
      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#080A0D]">
          <div className="text-center max-w-md px-6">
            <Globe2 className="w-12 h-12 text-[#D4AF37] mx-auto mb-4" />
            <p className="font-serif text-2xl text-[#F4F1EA]">Global Aid Corridor Network</p>
            <p className="text-sm text-[#9CA3AF] mt-2">
              28 active nations supported in operational partnership with WHO and UNO agencies.
            </p>
          </div>
        </div>
      )}

      {/* Left Editorial Hero Overlay (Unobstructed Center) */}
      <div className="pointer-events-none relative z-10 max-w-7xl mx-auto h-full px-6 lg:px-10 pt-10 pb-24 flex flex-col justify-between">
        <div className="max-w-lg pointer-events-auto">
          <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF37] font-medium mb-3">
            Geneva · New York · Joint Operations with WHO &amp; UNO
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.05] text-[#F4F1EA] text-balance">
            Direct Financial &amp; Humanitarian Relief Across Crisis Frontiers
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#C4C8D0] leading-relaxed max-w-md">
            Aurelia Global Relief deploys audited financial grants, WHO surgical pavilions, and UNO food &amp; winter corridors into war-torn and famine-affected nations.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onDonateForMission(selectedMissionId || 'sudan')}
              className="px-6 py-3 bg-[#D4AF37] hover:bg-[#E5C76B] text-[#080A0D] text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <span>Deploy Financial Aid</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onWatchDocumentary(activeMission?.documentaryChapterIndex ?? 0)}
              className="px-5 py-3 bg-[#141922]/90 hover:bg-[#1C2330] text-[#F4F1EA] border border-white/15 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <Play className="w-4 h-4 text-[#D4AF37]" />
              <span>Watch Field Documentary</span>
            </button>
          </div>
        </div>

        {/* Selected Country Telemetry Card (Bottom-Left, Clear of Center & Dock) */}
        {activeMission && (
          <div className="pointer-events-auto max-w-md bg-[#0D1117]/95 border border-[#D4AF37]/35 rounded-lg p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#D4AF37] font-medium">
                  {activeMission.country} · {activeMission.crisisType}
                </p>
                <h2 className="font-serif text-xl font-semibold text-[#F4F1EA] mt-1">
                  {activeMission.headline}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectMission(null)}
                className="text-xs text-[#9CA3AF] hover:text-[#F4F1EA] px-2 py-1 border border-white/10 rounded whitespace-nowrap shrink-0"
              >
                Reset View
              </button>
            </div>
            <p className="text-xs text-[#A9B1BD] mt-2 leading-relaxed">
              {activeMission.financialArmDetail}
            </p>
            <div className="mt-4 pt-3 border-t border-white/10 grid grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-[#8892A0] block">Disbursed</span>
                <span className="font-mono tabular-nums text-[#F4F1EA] font-medium">
                  ${(activeMission.financialDisbursedUsd / 1_000_000).toFixed(1)}M
                </span>
              </div>
              <div>
                <span className="text-[#8892A0] block">Assisted</span>
                <span className="font-mono tabular-nums text-[#F4F1EA] font-medium">
                  {activeMission.civiliansAssisted}
                </span>
              </div>
              <div>
                <span className="text-[#8892A0] block">Partners</span>
                <span className="text-[#93C5FD] font-medium truncate block">
                  {activeMission.partnerAgencies.split('·')[0].trim()}
                </span>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDonateForMission(activeMission.id)}
                className="flex-1 py-2 px-3 bg-[#D4AF37] hover:bg-[#E5C76B] text-[#080A0D] text-xs font-semibold rounded transition-colors whitespace-nowrap"
              >
                Fund {activeMission.country}
              </button>
              {activeMission.documentaryChapterIndex !== undefined && (
                <button
                  type="button"
                  onClick={() => onWatchDocumentary(activeMission.documentaryChapterIndex)}
                  className="py-2 px-3 bg-[#18202C] hover:bg-[#222D3D] text-[#F4F1EA] border border-white/10 text-xs font-medium rounded transition-colors whitespace-nowrap"
                >
                  Watch Film
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Bottom 3D Control Dock (No backdrop-blur over WebGL) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[94vw]">
        <button
          type="button"
          onClick={() => setHudCollapsed((prev) => !prev)}
          className="mb-1.5 px-3 py-1 bg-[#0D1117]/95 border border-white/15 rounded-t-md text-[11px] font-medium text-[#C4C8D0] hover:text-[#F4F1EA] flex items-center gap-1.5 whitespace-nowrap"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Show 3D Corridor Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="bg-[#0D1117]/95 border border-white/15 rounded-lg p-1.5 flex items-center gap-1 overflow-x-auto max-w-[92vw] shadow-2xl">
            <button
              type="button"
              onClick={() => onSelectMission(null)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                selectedMissionId === null
                  ? 'bg-[#D4AF37] text-[#080A0D]'
                  : 'text-[#C4C8D0] hover:text-[#F4F1EA] hover:bg-white/5'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Global</span>
            </button>
            {COUNTRY_MISSIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMission(m.id)}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedMissionId === m.id
                    ? 'bg-[#D4AF37] text-[#080A0D]'
                    : 'text-[#C4C8D0] hover:text-[#F4F1EA] hover:bg-white/5'
                }`}
              >
                {m.country === 'Palestine (Gaza)' ? 'Gaza' : m.country}
              </button>
            ))}
            <div className="w-px h-5 bg-white/10 mx-1 shrink-0" />
            <button
              type="button"
              onClick={() => setAutoOrbit((prev) => !prev)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                autoOrbit
                  ? 'bg-[#1D2738] text-[#93C5FD] border border-[#3B82F6]/30'
                  : 'text-[#8892A0] hover:text-[#F4F1EA]'
              }`}
              title="Toggle orbital rotation"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Orbit</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
