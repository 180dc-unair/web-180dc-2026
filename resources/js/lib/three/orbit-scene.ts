import {
    AdditiveBlending,
    BufferGeometry,
    CanvasTexture,
    Color,
    DoubleSide,
    Float32BufferAttribute,
    Group,
    IcosahedronGeometry,
    LineBasicMaterial,
    LineLoop,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    PerspectiveCamera,
    Points,
    PointsMaterial,
    Scene,
    SphereGeometry,
    Vector3,
    WebGLRenderer,
    WireframeGeometry,
    LineSegments,
    type Material,
    type Object3D,
} from 'three';

export type OrbitPalette = {
    /** Garis, inti, dan debu. */
    light: string;
    /** Warna satelit yang disorot. */
    accent: string;
};

/** Posisi satelit di kanvas (px CSS) untuk menempelkan elemen HTML. */
export type ProjectedPoint = {
    x: number;
    y: number;
    /** 0 (jauh di belakang inti) .. 1 (paling dekat kamera). */
    depth: number;
};

export type OrbitScene = {
    setPointer(x: number, y: number): void;
    setVisible(visible: boolean): void;
    /** Menyorot satelit ke-`index`; `null` menghapus sorotan. */
    setHighlight(index: number | null): void;
    /** Memperlambat orbit (mis. saat pengguna mengarahkan kursor ke label). */
    setPaused(paused: boolean): void;
    onProject(callback: ((points: ProjectedPoint[]) => void) | null): void;
    resize(): void;
    dispose(): void;
};

const MAX_PIXEL_RATIO = 1.5;
const DUST_COUNT = 520;

const ORBITS = [
    { radius: 1.2, tilt: [1.15, 0.25], speed: 0.52, phase: 0.2 },
    { radius: 1.5, tilt: [-0.6, 0.9], speed: -0.4, phase: 2.1 },
    { radius: 1.8, tilt: [0.35, -0.7], speed: 0.33, phase: 4.0 },
    { radius: 2.05, tilt: [-1.05, -0.3], speed: -0.27, phase: 5.3 },
];

/** Tekstur cakram lembut agar partikel bulat, bukan kotak. */
function discTexture(): CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d');

    if (context) {
        const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.35, 'rgba(255,255,255,0.55)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, 64, 64);
    }

    return new CanvasTexture(canvas);
}

/**
 * "Orbit layanan": inti kawat yang berdenyut dengan empat cincin orbit, satu satelit per kategori
 * layanan, dan debu cahaya. Posisi layar tiap satelit dilaporkan lewat `onProject` supaya label HTML
 * (tombol sungguhan) bisa menempel padanya. Melempar error bila WebGL tidak tersedia.
 */
export function createOrbitScene(canvas: HTMLCanvasElement, palette: OrbitPalette, satelliteCount: number): OrbitScene {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    renderer.setClearColor(0x000000, 0);

    const scene = new Scene();
    const camera = new PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0, 6.6);

    const light = new Color(palette.light);
    const accent = new Color(palette.accent);
    const texture = discTexture();

    const world = new Group();
    scene.add(world);

    // Inti: kawat ikosahedron + titik cahaya yang berdenyut
    const coreWire = new LineSegments(
        new WireframeGeometry(new IcosahedronGeometry(0.46, 1)),
        new LineBasicMaterial({ color: light, transparent: true, opacity: 0.55 }),
    );
    world.add(coreWire);

    const coreGlowMaterial = new MeshBasicMaterial({ color: light, transparent: true, opacity: 0.22, depthWrite: false });
    const coreGlow = new Mesh(new SphereGeometry(0.32, 32, 24), coreGlowMaterial);
    world.add(coreGlow);

    // Debu cahaya di antara orbit
    const dust = new Float32Array(DUST_COUNT * 3);

    for (let index = 0; index < DUST_COUNT; index++) {
        const radius = 0.7 + Math.random() * 1.9;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);

        dust[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
        dust[index * 3 + 1] = radius * Math.cos(phi);
        dust[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }

    const dustGeometry = new BufferGeometry();
    dustGeometry.setAttribute('position', new Float32BufferAttribute(dust, 3));
    const dustMaterial = new PointsMaterial({
        color: light,
        map: texture,
        size: 0.07,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: AdditiveBlending,
    });
    const dustPoints = new Points(dustGeometry, dustMaterial);
    world.add(dustPoints);

    // Cincin orbit + satelit
    const ringMaterial = new LineBasicMaterial({ color: light, transparent: true, opacity: 0.3 });
    const haloMaterial = new MeshBasicMaterial({ map: texture, color: light, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
    const satellites: {
        pivot: Group;
        body: Mesh;
        bodyMaterial: MeshBasicMaterial;
        halo: Mesh;
        ring: LineLoop;
        ringMaterial: LineBasicMaterial;
        radius: number;
        speed: number;
        phase: number;
        scale: number;
    }[] = [];

    ORBITS.slice(0, satelliteCount).forEach(({ radius, tilt, speed, phase }) => {
        const pivot = new Group();
        pivot.rotation.set(tilt[0], tilt[1], 0);

        const points: Vector3[] = [];

        for (let step = 0; step < 160; step++) {
            const angle = (step / 160) * Math.PI * 2;
            points.push(new Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
        }

        const ownRingMaterial = ringMaterial.clone();
        const ring = new LineLoop(new BufferGeometry().setFromPoints(points), ownRingMaterial);
        pivot.add(ring);

        const bodyMaterial = new MeshBasicMaterial({ color: light });
        const body = new Mesh(new SphereGeometry(0.1, 24, 16), bodyMaterial);
        const halo = new Mesh(new SphereGeometry(0.34, 16, 12), haloMaterial.clone());
        halo.scale.setScalar(0.01);
        body.add(halo);
        pivot.add(body);
        world.add(pivot);

        satellites.push({ pivot, body, bodyMaterial, halo, ring, ringMaterial: ownRingMaterial, radius, speed, phase, scale: 1 });
    });

    const pointer = { x: 0, y: 0 };
    let highlight: number | null = null;
    let paused = false;
    let projectCallback: ((points: ProjectedPoint[]) => void) | null = null;
    let visible = false;
    let running = false;
    let elapsed = 0;
    let last = 0;
    let intro = 0;
    let speedFactor = 1;
    let cssWidth = 1;
    let cssHeight = 1;

    const worldPosition = new Vector3();
    const projected: ProjectedPoint[] = satellites.map(() => ({ x: 0, y: 0, depth: 0.5 }));

    function frame(now: number) {
        const delta = MathUtils.clamp((now - last) / 1000, 0, 0.05);
        last = now;
        intro = Math.min(1, intro + delta / 1.4);
        const ease = 1 - Math.pow(1 - intro, 3);
        const smoothing = Math.min(1, delta * 4);

        speedFactor += ((paused ? 0.06 : 1) - speedFactor) * smoothing;
        elapsed += delta * speedFactor;

        world.rotation.y += (elapsed * 0.05 + pointer.x * 0.35 - world.rotation.y) * Math.min(1, delta * 2);
        world.rotation.x += (-0.18 - pointer.y * 0.25 - world.rotation.x) * Math.min(1, delta * 2);
        world.scale.setScalar(0.6 + 0.4 * ease);

        coreWire.rotation.y = elapsed * 0.4;
        coreWire.rotation.x = elapsed * 0.22;
        coreGlowMaterial.opacity = (0.18 + Math.sin(elapsed * 2.2) * 0.07) * ease;
        coreGlow.scale.setScalar(1 + Math.sin(elapsed * 2.2) * 0.06);
        dustPoints.rotation.y = elapsed * 0.04;

        satellites.forEach((satellite, index) => {
            const selected = highlight === index;
            const angle = elapsed * satellite.speed + satellite.phase;
            satellite.body.position.set(Math.cos(angle) * satellite.radius, Math.sin(angle) * satellite.radius, 0);

            const targetScale = selected ? 1.9 : 1;
            satellite.scale += (targetScale - satellite.scale) * smoothing;
            satellite.body.scale.setScalar(satellite.scale);
            satellite.halo.scale.setScalar(selected ? 1.4 : 0.01);
            satellite.bodyMaterial.color.copy(selected ? accent : light);
            satellite.ringMaterial.opacity = (selected ? 0.85 : 0.3) * ease;
            satellite.ringMaterial.color.copy(selected ? accent.clone().lerp(light, 0.4) : light);
        });

        world.updateMatrixWorld(true);

        satellites.forEach((satellite, index) => {
            satellite.body.getWorldPosition(worldPosition);
            const center = world.position;
            const behind = worldPosition.z - center.z;
            worldPosition.project(camera);

            projected[index].x = (worldPosition.x * 0.5 + 0.5) * cssWidth;
            projected[index].y = (-worldPosition.y * 0.5 + 0.5) * cssHeight;
            projected[index].depth = MathUtils.clamp(0.5 + behind / (satellite.radius * 2.2), 0, 1);
        });

        projectCallback?.(projected);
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
        cssWidth = canvas.clientWidth;
        cssHeight = canvas.clientHeight;

        if (cssWidth === 0 || cssHeight === 0) {
            return;
        }

        renderer.setSize(cssWidth, cssHeight, false);
        camera.aspect = cssWidth / cssHeight;
        camera.updateProjectionMatrix();
    }

    resize();

    return {
        setPointer(x, y) {
            pointer.x = x;
            pointer.y = y;
        },
        setVisible(next) {
            visible = next;
            sync();
        },
        setHighlight(index) {
            highlight = index;
        },
        setPaused(next) {
            paused = next;
        },
        onProject(callback) {
            projectCallback = callback;
        },
        resize,
        dispose() {
            renderer.setAnimationLoop(null);
            running = false;
            projectCallback = null;

            scene.traverse((object: Object3D) => {
                const mesh = object as Object3D & { geometry?: BufferGeometry; material?: Material | Material[] };
                mesh.geometry?.dispose();

                if (Array.isArray(mesh.material)) {
                    mesh.material.forEach((material) => material.dispose());
                } else {
                    mesh.material?.dispose();
                }
            });

            texture.dispose();
            renderer.dispose();
            renderer.forceContextLoss();
        },
    };
}
