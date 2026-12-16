import {
    AdditiveBlending,
    BackSide,
    BufferGeometry,
    Color,
    DoubleSide,
    Float32BufferAttribute,
    Group,
    Line,
    LineBasicMaterial,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    PerspectiveCamera,
    Points,
    Quaternion,
    RingGeometry,
    Scene,
    ShaderMaterial,
    SphereGeometry,
    Vector3,
    WebGLRenderer,
    type Blending,
    type Material,
    type Object3D,
} from 'three';
import { isLand } from './land-mask';

export type GlobePalette = {
    primary: string;
    accent: string;
    light: string;
};

export type GlobeFocus = {
    latitude: number;
    longitude: number;
    /** Pembesaran relatif; 1 = ukuran dasar. */
    zoom?: number;
};

export type GlobeScene = {
    setPointer(x: number, y: number): void;
    /** 0..1; sepanjang rentang ini dunia berputar tepat 180 derajat. */
    setScroll(progress: number): void;
    setVisible(visible: boolean): void;
    /** Memutar bola agar titik ini menghadap kamera; `null` kembali ke putaran bebas + scroll. */
    focus(target: GlobeFocus | null): void;
    resize(): void;
    dispose(): void;
};

export type GlobeSceneOptions = {
    /** Geser bola di ruang dunia (positif = kanan / atas). */
    offsetX?: number;
    offsetY?: number;
    /** Pengali ukuran bola; 1 = ukuran dasar. */
    scale?: number;
};

/** Surabaya, tempat 180DC UNAIR berada. */
export const HOME: GlobeFocus = { latitude: -7.25, longitude: 112.75 };

/**
 * Kota-kota yang dihubungkan dengan busur. Ini ilustrasi jaringan global, bukan daftar cabang resmi,
 * sehingga tidak diberi label di antarmuka.
 */
const NETWORK: GlobeFocus[] = [
    { latitude: 51.5, longitude: -0.12 },
    { latitude: 40.7, longitude: -74 },
    { latitude: -23.5, longitude: -46.6 },
    { latitude: -1.29, longitude: 36.8 },
    { latitude: 25.2, longitude: 55.3 },
    { latitude: 1.35, longitude: 103.8 },
    { latitude: 22.3, longitude: 114.2 },
    { latitude: -33.9, longitude: 151.2 },
];

const RADIUS = 1.5;
const MAX_PIXEL_RATIO = 1.5;
const FIBONACCI_POINTS = 16000;
const ARC_SEGMENTS = 72;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Lintang/bujur (derajat) ke vektor satuan; bujur 0 menghadap +x, bujur -90 menghadap kamera. */
function toVector(latitude: number, longitude: number): Vector3 {
    const lat = MathUtils.degToRad(latitude);
    const lon = MathUtils.degToRad(longitude);

    return new Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
}

/** Rotasi (Y lalu X) yang membawa titik ini tepat ke tengah pandangan. */
function facing(latitude: number, longitude: number): { y: number; x: number } {
    const point = toVector(latitude, longitude);

    return { y: Math.atan2(-point.x, point.z), x: MathUtils.degToRad(latitude) };
}

/** Selisih sudut terpendek, agar bola tidak berputar jauh saat melewati batas ±π. */
function shortestAngle(from: number, to: number): number {
    return MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI;
}

function sphereSamples(): { land: number[]; ocean: number[] } {
    const land: number[] = [];
    const ocean: number[] = [];

    for (let index = 0; index < FIBONACCI_POINTS; index++) {
        const y = 1 - (index / (FIBONACCI_POINTS - 1)) * 2;
        const ring = Math.sqrt(1 - y * y);
        const angle = GOLDEN_ANGLE * index;
        const x = Math.cos(angle) * ring;
        const z = Math.sin(angle) * ring;
        const latitude = MathUtils.radToDeg(Math.asin(y));
        const longitude = MathUtils.radToDeg(Math.atan2(-z, x));
        const target = isLand(latitude, longitude) ? land : ocean;

        target.push(x * RADIUS, y * RADIUS, z * RADIUS);
    }

    return { land, ocean };
}

const POINT_VERTEX = /* glsl */ `
    uniform float uTime;
    uniform float uScale;
    uniform float uSize;
    uniform float uLimb;
    attribute float aPhase;
    attribute float aSize;
    varying float vTwinkle;
    varying float vFade;

    void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewPosition;

        // Titik di tepi bola dilihat dari samping: mengecil dan memudar agar tepinya tidak menyala
        vec3 normal = normalize(mat3(modelViewMatrix) * position);
        float facing = dot(normal, normalize(-viewPosition.xyz));
        vFade = mix(1.0, smoothstep(0.0, 0.5, facing), uLimb);

        vTwinkle = 0.78 + 0.22 * sin(uTime * 1.4 + aPhase);
        gl_PointSize = uSize * aSize * uScale / -viewPosition.z * mix(1.0, 0.45 + 0.55 * vFade, uLimb);
    }
`;

const POINT_FRAGMENT = /* glsl */ `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying float vTwinkle;
    varying float vFade;

    void main() {
        float distanceToCenter = length(gl_PointCoord - vec2(0.5));

        if (distanceToCenter > 0.5) {
            discard;
        }

        float alpha = smoothstep(0.5, 0.1, distanceToCenter) * uOpacity * vTwinkle * vFade;
        gl_FragColor = vec4(uColor, alpha);
        #include <colorspace_fragment>
    }
`;

const GLOW_VERTEX = /* glsl */ `
    varying vec3 vNormal;

    void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const GLOW_FRAGMENT = /* glsl */ `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying vec3 vNormal;

    void main() {
        float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
        gl_FragColor = vec4(uColor, clamp(intensity, 0.0, 1.0) * uOpacity);
        #include <colorspace_fragment>
    }
`;

type PointLayer = { points: Points; material: ShaderMaterial };

/**
 * Bola dunia "180°": titik-titik benua dari topeng Natural Earth, atmosfer bercahaya, penanda Surabaya
 * yang berdenyut, busur jaringan dengan denyut cahaya, dan dua cincin orbit. Berputar pelan sendiri;
 * scroll memutarnya tepat 180°, atau `focus()` mengarahkannya ke satu titik.
 * Melempar error bila WebGL tidak tersedia, sehingga pemanggil bisa tetap memakai fallback 2D.
 */
export function createGlobeScene(canvas: HTMLCanvasElement, palette: GlobePalette, options: GlobeSceneOptions = {}): GlobeScene {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    renderer.setClearColor(0x000000, 0);

    const scene = new Scene();
    const camera = new PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0, 6.3);

    const primary = new Color(palette.primary);
    const accent = new Color(palette.accent);
    const light = new Color(palette.light);
    const ocean = accent.clone().multiplyScalar(0.3);

    const offsetX = options.offsetX ?? 0.35;
    const offsetY = options.offsetY ?? 0.25;
    const baseScale = options.scale ?? 1;

    const world = new Group();
    scene.add(world);

    const uniforms = { time: { value: 0 }, scale: { value: 1 } };

    function pointLayer(positions: number[] | Float32Array, color: Color, size: number, opacity: number, blending: Blending, renderOrder: number, limb = 0): PointLayer {
        const count = positions.length / 3;
        const phase = new Float32Array(count);
        const sizes = new Float32Array(count);

        for (let index = 0; index < count; index++) {
            phase[index] = Math.random() * Math.PI * 2;
            sizes[index] = 0.7 + Math.random() * 0.6;
        }

        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
        geometry.setAttribute('aPhase', new Float32BufferAttribute(phase, 1));
        geometry.setAttribute('aSize', new Float32BufferAttribute(sizes, 1));

        const material = new ShaderMaterial({
            vertexShader: POINT_VERTEX,
            fragmentShader: POINT_FRAGMENT,
            transparent: true,
            depthWrite: false,
            blending,
            uniforms: {
                uTime: uniforms.time,
                uScale: uniforms.scale,
                uSize: { value: size },
                uLimb: { value: limb },
                uColor: { value: color },
                uOpacity: { value: opacity },
            },
        });

        const points = new Points(geometry, material);
        points.renderOrder = renderOrder;
        world.add(points);

        return { points, material };
    }

    // 1) Badan bola: menutup titik sisi belakang dan memberi warna samudra
    const bodyMaterial = new MeshBasicMaterial({ color: ocean, transparent: true, opacity: 0.88 });
    const body = new Mesh(new SphereGeometry(RADIUS * 0.992, 64, 48), bodyMaterial);
    body.renderOrder = 0;
    world.add(body);

    // 2) Atmosfer di tepi bola
    const glowMaterial = new ShaderMaterial({
        vertexShader: GLOW_VERTEX,
        fragmentShader: GLOW_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: BackSide,
        blending: AdditiveBlending,
        uniforms: { uColor: { value: primary.clone().lerp(light, 0.2) }, uOpacity: { value: 0.34 } },
    });
    const glow = new Mesh(new SphereGeometry(RADIUS * 1.14, 64, 48), glowMaterial);
    glow.renderOrder = 1;
    world.add(glow);

    // 3) Titik benua dan titik samudra yang jarang
    const { land, ocean: seaPoints } = sphereSamples();
    const landLayer = pointLayer(land, primary, 0.04, 0.95, AdditiveBlending, 2, 1);
    const seaSubset: number[] = [];

    for (let index = 0; index < seaPoints.length; index += 6) {
        seaSubset.push(seaPoints[index], seaPoints[index + 1], seaPoints[index + 2]);
    }

    const seaLayer = pointLayer(seaSubset, light, 0.018, 0.18, AdditiveBlending, 2, 1);

    // 4) Busur jaringan dari Surabaya, titik kota, dan denyut cahaya
    const home = toVector(HOME.latitude, HOME.longitude);
    const arcMaterial = new LineBasicMaterial({ color: light, transparent: true, opacity: 0.5, depthWrite: false });
    const arcs: { line: Line; curve: Vector3[] }[] = [];

    NETWORK.forEach((city) => {
        const target = toVector(city.latitude, city.longitude);
        const angle = home.angleTo(target);
        const lift = RADIUS * (0.08 + angle * 0.2);
        const curve: Vector3[] = [];

        for (let step = 0; step <= ARC_SEGMENTS; step++) {
            const t = step / ARC_SEGMENTS;
            const direction = home
                .clone()
                .multiplyScalar(Math.sin((1 - t) * angle))
                .add(target.clone().multiplyScalar(Math.sin(t * angle)))
                .divideScalar(Math.sin(angle))
                .normalize();

            curve.push(direction.multiplyScalar(RADIUS * 1.004 + Math.sin(Math.PI * t) * lift));
        }

        const line = new Line(new BufferGeometry().setFromPoints(curve), arcMaterial);
        line.renderOrder = 3;
        line.geometry.setDrawRange(0, 0);
        world.add(line);
        arcs.push({ line, curve });
    });

    const cityPositions = NETWORK.flatMap((city) => toVector(city.latitude, city.longitude).multiplyScalar(RADIUS * 1.006).toArray());
    pointLayer(cityPositions, light, 0.075, 1, AdditiveBlending, 4);

    const pulseCount = arcs.length * 2;
    const pulsePositions = new Float32Array(pulseCount * 3);
    const pulseLayer = pointLayer(pulsePositions, light, 0.09, 1, AdditiveBlending, 5);
    const pulseAttribute = pulseLayer.points.geometry.getAttribute('position') as Float32BufferAttribute;

    // 5) Penanda Surabaya: titik putih dan dua gelombang yang membesar
    const marker = new Group();
    marker.position.copy(home.clone().multiplyScalar(RADIUS * 1.008));
    marker.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), home));
    world.add(marker);

    const markerCore = new Mesh(new SphereGeometry(0.06, 20, 16), new MeshBasicMaterial({ color: light }));
    marker.add(markerCore);

    const waves = [0, 0.5].map((offset) => {
        const material = new MeshBasicMaterial({ color: light, transparent: true, side: DoubleSide, depthWrite: false });
        const mesh = new Mesh(new RingGeometry(0.1, 0.115, 64), material);
        mesh.renderOrder = 6;
        marker.add(mesh);

        return { mesh, material, offset };
    });

    // 6) Dua cincin orbit dengan satelit
    const ringMaterial = new MeshBasicMaterial({ color: light, transparent: true, opacity: 0.32, side: DoubleSide, depthWrite: false });
    const satelliteMaterial = new MeshBasicMaterial({ color: light });
    const orbits: { satellite: Mesh; radius: number; speed: number; phase: number }[] = [];

    [
        { radius: 2.15, tilt: [1.15, 0.2], speed: 0.55, phase: 0 },
        { radius: 2.5, tilt: [-0.55, 0.9], speed: -0.38, phase: 2.2 },
    ].forEach(({ radius, tilt, speed, phase }) => {
        const group = new Group();
        group.rotation.set(tilt[0], tilt[1], 0);
        // Digambar setelah badan bola: separuh depan cincin tetap terlihat, separuh belakang tertutup
        const ring = new Mesh(new RingGeometry(radius - 0.004, radius + 0.004, 160), ringMaterial);
        ring.renderOrder = 7;
        group.add(ring);
        const satellite = new Mesh(new SphereGeometry(0.075, 20, 16), satelliteMaterial);
        group.add(satellite);
        world.add(group);
        orbits.push({ satellite, radius, speed, phase });
    });

    const start = facing(HOME.latitude, HOME.longitude);
    const pointer = { x: 0, y: 0 };
    let scrollProgress = 0;
    let focusTarget: GlobeFocus | null = null;
    let visible = false;
    let running = false;
    let elapsed = 0;
    let last = 0;
    let intro = 0;

    world.rotation.set(start.x, start.y - 0.5, 0);

    function frame(now: number) {
        // Timestamp rAF pertama bisa lebih tua dari performance.now() saat loop dimulai: jangan biarkan negatif
        const delta = MathUtils.clamp((now - last) / 1000, 0, 0.05);
        last = now;
        elapsed += delta;
        intro = Math.min(1, intro + delta / 1.8);
        const ease = 1 - Math.pow(1 - intro, 3);
        const smoothing = Math.min(1, delta * (focusTarget ? 2.4 : 3));
        uniforms.time.value = elapsed;

        let targetY: number;
        let targetX: number;
        let targetScale = (0.72 + 0.28 * ease) * baseScale;

        if (focusTarget) {
            const aim = facing(focusTarget.latitude, focusTarget.longitude);
            targetY = world.rotation.y + shortestAngle(world.rotation.y, aim.y) + pointer.x * 0.08;
            targetX = aim.x * 0.85 - pointer.y * 0.06;
            targetScale *= focusTarget.zoom ?? 1;
        } else {
            // Drift pelan + tepat 180° mengikuti scroll, dimulai dari sisi Asia-Pasifik
            targetY = start.y + elapsed * 0.06 + scrollProgress * Math.PI;
            targetX = start.x * 0.6 - pointer.y * 0.32;
        }

        world.rotation.y += (targetY - world.rotation.y) * smoothing;
        world.rotation.x += (targetX - world.rotation.x) * smoothing;
        world.position.x += (offsetX + pointer.x * 0.22 - world.position.x) * smoothing;
        world.position.y += (offsetY - world.position.y) * smoothing;
        world.scale.setScalar(world.scale.x + (targetScale - world.scale.x) * smoothing);

        landLayer.material.uniforms.uOpacity.value = 0.95 * ease;
        seaLayer.material.uniforms.uOpacity.value = 0.18 * ease;
        bodyMaterial.opacity = 0.88 * ease;
        glowMaterial.uniforms.uOpacity.value = 0.34 * ease;

        // Busur tergambar bergantian selama intro, lalu penuh
        arcs.forEach(({ line }, index) => {
            const progress = MathUtils.clamp((intro * 1.6 - index * 0.09) / 0.6, 0, 1);
            line.geometry.setDrawRange(0, Math.floor(progress * (ARC_SEGMENTS + 1)));
        });

        arcs.forEach(({ curve }, arcIndex) => {
            for (let slot = 0; slot < 2; slot++) {
                const travel = MathUtils.euclideanModulo(elapsed * 0.16 + arcIndex * 0.37 + slot * 0.5, 1);
                const position = curve[Math.min(ARC_SEGMENTS, Math.floor(travel * ARC_SEGMENTS))];
                pulseAttribute.setXYZ(arcIndex * 2 + slot, position.x, position.y, position.z);
            }
        });
        pulseAttribute.needsUpdate = true;
        pulseLayer.material.uniforms.uOpacity.value = ease;

        waves.forEach(({ mesh, material, offset }) => {
            const cycle = (elapsed * 0.45 + offset) % 1;
            mesh.scale.setScalar(1 + cycle * 3.2);
            material.opacity = (1 - cycle) * 0.8 * ease;
        });

        orbits.forEach(({ satellite, radius, speed, phase }) => {
            const angle = elapsed * speed + phase;
            satellite.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
        });

        renderer.render(scene, camera);
    }

    function sync() {
        const shouldRun = visible && !document.hidden;

        if (shouldRun && !running) {
            last = performance.now();
            renderer.setAnimationLoop(frame);
            running = true;
        } else if (!shouldRun && running) {
            renderer.setAnimationLoop(null);
            running = false;
        }
    }

    function resize() {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;

        if (width === 0 || height === 0) {
            return;
        }

        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        uniforms.scale.value = (height * renderer.getPixelRatio()) / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)));
    }

    resize();

    return {
        setPointer(x, y) {
            pointer.x = x;
            pointer.y = y;
        },
        setScroll(progress) {
            scrollProgress = Math.min(1, Math.max(0, progress));
        },
        setVisible(next) {
            visible = next;
            sync();
        },
        focus(target) {
            focusTarget = target;
        },
        resize,
        dispose() {
            renderer.setAnimationLoop(null);
            running = false;

            scene.traverse((object: Object3D) => {
                const mesh = object as Object3D & { geometry?: BufferGeometry; material?: Material | Material[] };
                mesh.geometry?.dispose();

                if (Array.isArray(mesh.material)) {
                    mesh.material.forEach((material) => material.dispose());
                } else {
                    mesh.material?.dispose();
                }
            });

            renderer.dispose();
            renderer.forceContextLoss();
        },
    };
}
