
import {
    AdditiveBlending,
    BufferGeometry,
    CanvasTexture,
    Color,
    Float32BufferAttribute,
    Group,
    IcosahedronGeometry,
    Line,
    LineBasicMaterial,
    LineLoop,
    LineSegments,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    PerspectiveCamera,
    Points,
    PointsMaterial,
    Scene,
    SphereGeometry,
    Sprite,
    SpriteMaterial,
    SRGBColorSpace,
    TorusGeometry,
    Vector2,
    Vector3,
    WebGLRenderer,
    WireframeGeometry,
    type Material,
    type Object3D,
} from "three";

export type OrbitPalette = {
    light: string;
    accent: string;
};

export type ProjectedPoint = {
    x: number;
    y: number;
    depth: number;
};

export type OrbitScene = {
    setPointer(x: number, y: number): void;
    setVisible(visible: boolean): void;
    setHighlight(index: number | null): void;
    setPaused(paused: boolean): void;
    onProject(
        callback: ((points: ProjectedPoint[]) => void) | null,
    ): void;
    resize(): void;
    dispose(): void;
};

type OrbitDefinition = {
    radius: number;
    verticalScale: number;
    tilt: readonly [number, number];
    speed: number;
    phase: number;
};

type Satellite = {
    pivot: Group;
    body: Mesh;
    bodyMaterial: MeshBasicMaterial;
    halo: Sprite;
    haloMaterial: SpriteMaterial;
    shell: LineSegments;
    shellMaterial: LineBasicMaterial;
    nodeRing: Mesh;
    nodeRingMaterial: MeshBasicMaterial;
    orbitMaterial: LineBasicMaterial;
    connector: Line;
    connectorMaterial: LineBasicMaterial;
    radius: number;
    verticalScale: number;
    speed: number;
    phase: number;
    scale: number;
};

const MAX_PIXEL_RATIO = 1.5;
const DUST_COUNT = 520;
const CAMERA_DISTANCE = 7.8;

const ORBITS: OrbitDefinition[] = [
    {
        radius: 1.35,
        verticalScale: 0.78,
        tilt: [1.15, 0.25],
        speed: 0.27,
        phase: 0.2,
    },
    {
        radius: 1.65,
        verticalScale: 0.72,
        tilt: [-0.6, 0.9],
        speed: -0.21,
        phase: 2.1,
    },
    {
        radius: 1.95,
        verticalScale: 0.76,
        tilt: [0.35, -0.7],
        speed: 0.17,
        phase: 4.0,
    },
    {
        radius: 2.15,
        verticalScale: 0.68,
        tilt: [-1.05, -0.3],
        speed: -0.14,
        phase: 5.3,
    },
];

const damp = (
    current: number,
    target: number,
    lambda: number,
    delta: number,
) => current + (target - current) * (1 - Math.exp(-lambda * delta));

function createDiscTexture(): CanvasTexture {
    const canvas = document.createElement("canvas");

    canvas.width = 128;
    canvas.height = 128;

    const context = canvas.getContext("2d");

    if (context) {
        const gradient = context.createRadialGradient(
            64,
            64,
            0,
            64,
            64,
            64,
        );

        gradient.addColorStop(
            0,
            "rgba(255,255,255,1)",
        );

        gradient.addColorStop(
            0.18,
            "rgba(255,255,255,0.85)",
        );

        gradient.addColorStop(
            0.42,
            "rgba(255,255,255,0.25)",
        );

        gradient.addColorStop(
            1,
            "rgba(255,255,255,0)",
        );

        context.fillStyle = gradient;
        context.fillRect(0, 0, 128, 128);
    }

    const texture = new CanvasTexture(canvas);

    texture.colorSpace = SRGBColorSpace;

    return texture;
}

function createWireframe(
    geometry: BufferGeometry,
): BufferGeometry {
    const wireframe = new WireframeGeometry(geometry);

    geometry.dispose();

    return wireframe;
}

function createDust(
    world: Group,
    light: Color,
    texture: CanvasTexture,
) {
    const positions = new Float32Array(DUST_COUNT * 3);

    for (let index = 0; index < DUST_COUNT; index++) {
        const radius = 2.5 + Math.random() * 2.1;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(
            2 * Math.random() - 1,
        );

        positions[index * 3] =
            radius * Math.sin(phi) * Math.cos(theta);

        positions[index * 3 + 1] =
            radius * Math.cos(phi);

        positions[index * 3 + 2] =
            radius * Math.sin(phi) * Math.sin(theta);
    }

    const geometry = new BufferGeometry();

    geometry.setAttribute(
        "position",
        new Float32BufferAttribute(positions, 3),
    );

    const material = new PointsMaterial({
        color: light,
        map: texture,
        size: 0.075,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: AdditiveBlending,
        sizeAttenuation: true,
    });

    const points = new Points(geometry, material);

    world.add(points);

    return points;
}

function createCore(
    world: Group,
    light: Color,
    accent: Color,
    texture: CanvasTexture,
) {
    const core = new Group();

    world.add(core);

    const wireMaterial = new LineBasicMaterial({
        color: light,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
    });

    const wire = new LineSegments(
        createWireframe(
            new IcosahedronGeometry(0.5, 1),
        ),
        wireMaterial,
    );

    core.add(wire);

    const orbMaterial = new MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
    });

    const orb = new Mesh(
        new SphereGeometry(0.19, 32, 24),
        orbMaterial,
    );

    core.add(orb);

    const glowMaterial = new SpriteMaterial({
        map: texture,
        color: accent,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: AdditiveBlending,
    });

    const glow = new Sprite(glowMaterial);

    glow.scale.set(1.65, 1.65, 1);

    core.add(glow);

    const rings: Mesh[] = [];

    const ringConfigurations = [
        {
            radius: 0.61,
            rotation: [1.2, 0.2, 0],
            opacity: 0.26,
        },
        {
            radius: 0.73,
            rotation: [0.4, 1.0, 0.3],
            opacity: 0.17,
        },
        {
            radius: 0.84,
            rotation: [1.0, 0.5, 0.8],
            opacity: 0.12,
        },
    ] as const;

    ringConfigurations.forEach((configuration) => {
        const material = new MeshBasicMaterial({
            color: configuration.radius === 0.61
                ? accent
                : light,
            transparent: true,
            opacity: configuration.opacity,
            depthWrite: false,
            blending: AdditiveBlending,
        });

        const ring = new Mesh(
            new TorusGeometry(
                configuration.radius,
                0.004,
                8,
                120,
            ),
            material,
        );

        ring.rotation.set(
            configuration.rotation[0],
            configuration.rotation[1],
            configuration.rotation[2],
        );

        rings.push(ring);

        core.add(ring);
    });

    return {
        group: core,
        wire,
        wireMaterial,
        orb,
        orbMaterial,
        glow,
        glowMaterial,
        rings,
    };
}

function createSatellite(
    world: Group,
    definition: OrbitDefinition,
    light: Color,
    accent: Color,
    texture: CanvasTexture,
): Satellite {
    const pivot = new Group();

    pivot.rotation.set(
        definition.tilt[0],
        definition.tilt[1],
        0,
    );

    const orbitPoints: Vector3[] = [];

    for (let step = 0; step < 240; step++) {
        const angle =
            (step / 240) * Math.PI * 2;

        orbitPoints.push(
            new Vector3(
                Math.cos(angle) * definition.radius,
                Math.sin(angle) *
                    definition.radius *
                    definition.verticalScale,
                0,
            ),
        );
    }

    const orbitMaterial = new LineBasicMaterial({
        color: light,
        transparent: true,
        opacity: 0.23,
        depthWrite: false,
    });

    const orbit = new LineLoop(
        new BufferGeometry().setFromPoints(orbitPoints),
        orbitMaterial,
    );

    pivot.add(orbit);

    const connectorGeometry = new BufferGeometry();

    connectorGeometry.setAttribute(
        "position",
        new Float32BufferAttribute(
            new Float32Array(6),
            3,
        ),
    );

    const connectorMaterial = new LineBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: AdditiveBlending,
    });

    const connector = new Line(
        connectorGeometry,
        connectorMaterial,
    );

    connector.frustumCulled = false;

    world.add(connector);

    const bodyMaterial = new MeshBasicMaterial({
        color: light,
    });

    const body = new Mesh(
        new SphereGeometry(0.105, 28, 20),
        bodyMaterial,
    );

    const haloMaterial = new SpriteMaterial({
        map: texture,
        color: accent,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        blending: AdditiveBlending,
    });

    const halo = new Sprite(haloMaterial);

    halo.scale.set(0.85, 0.85, 1);

    body.add(halo);

    const shellMaterial = new LineBasicMaterial({
        color: light,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
    });

    const shell = new LineSegments(
        createWireframe(
            new IcosahedronGeometry(0.17, 1),
        ),
        shellMaterial,
    );

    body.add(shell);

    const nodeRingMaterial = new MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
    });

    const nodeRing = new Mesh(
        new TorusGeometry(0.16, 0.004, 8, 48),
        nodeRingMaterial,
    );

    nodeRing.rotation.x = Math.PI / 2.5;

    body.add(nodeRing);

    pivot.add(body);
    world.add(pivot);

    return {
        pivot,
        body,
        bodyMaterial,
        halo,
        haloMaterial,
        shell,
        shellMaterial,
        nodeRing,
        nodeRingMaterial,
        orbitMaterial,
        connector,
        connectorMaterial,
        radius: definition.radius,
        verticalScale: definition.verticalScale,
        speed: definition.speed,
        phase: definition.phase,
        scale: 1,
    };
}

export function createOrbitScene(
    canvas: HTMLCanvasElement,
    palette: OrbitPalette,
    satelliteCount: number,
): OrbitScene {
    const renderer = new WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
        precision: "mediump",
        stencil: false,
        depth: true,
    });

    renderer.setPixelRatio(
        Math.min(
            window.devicePixelRatio || 1,
            MAX_PIXEL_RATIO,
        ),
    );

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = SRGBColorSpace;

    const scene = new Scene();

    const camera = new PerspectiveCamera(
        35,
        1,
        0.1,
        40,
    );

    camera.position.set(
        0,
        0,
        CAMERA_DISTANCE,
    );

    const light = new Color(palette.light);
    const accent = new Color(palette.accent);

    const selectedColor = accent
        .clone()
        .lerp(light, 0.22);

    const texture = createDiscTexture();

    const world = new Group();

    scene.add(world);

    const core = createCore(
        world,
        light,
        accent,
        texture,
    );

    const dust = createDust(
        world,
        light,
        texture,
    );

    const safeCount = MathUtils.clamp(
        Math.floor(satelliteCount),
        0,
        ORBITS.length,
    );

    const satellites = ORBITS
        .slice(0, safeCount)
        .map((definition) =>
            createSatellite(
                world,
                definition,
                light,
                accent,
                texture,
            ),
        );

    const pointer = {
        x: 0,
        y: 0,
    };

    const pointerTarget = {
        x: 0,
        y: 0,
    };

    let highlight: number | null = null;
    let paused = false;
    let visible = false;
    let running = false;
    let disposed = false;

    let elapsed = 0;
    let last = 0;
    let intro = 0;

    let speedFactor = 1;

    let cssWidth = 1;
    let cssHeight = 1;

    let projectCallback:
        | ((points: ProjectedPoint[]) => void)
        | null = null;

    const worldPosition = new Vector3();
    const localPosition = new Vector3();
    const screenPosition = new Vector3();

    const projected: ProjectedPoint[] =
        satellites.map(() => ({
            x: 0,
            y: 0,
            depth: 0.5,
        }));

    function frame(now: number) {
        if (disposed) return;

        const delta = MathUtils.clamp(
            (now - last) / 1000,
            0,
            0.05,
        );

        last = now;

        intro = Math.min(
            1,
            intro + delta / 1.4,
        );

        const introEase =
            1 - Math.pow(1 - intro, 3);

        const smoothing =
            1 - Math.exp(-5.5 * delta);

        speedFactor += (
            (paused ? 0.12 : 1) - speedFactor
        ) * smoothing;

        elapsed += delta * speedFactor;

        pointer.x = damp(
            pointer.x,
            pointerTarget.x,
            3.2,
            delta,
        );

        pointer.y = damp(
            pointer.y,
            pointerTarget.y,
            3.2,
            delta,
        );

        const targetRotationY =
            elapsed * 0.055 +
            pointer.x * 0.17;

        const targetRotationX =
            -0.12 -
            pointer.y * 0.13;

        world.rotation.y = damp(
            world.rotation.y,
            targetRotationY,
            1.9,
            delta,
        );

        world.rotation.x = damp(
            world.rotation.x,
            targetRotationX,
            1.9,
            delta,
        );

        world.scale.setScalar(
            0.78 + introEase * 0.22,
        );

        core.group.rotation.y = elapsed * 0.16;
        core.group.rotation.x = Math.sin(elapsed * 0.22) * 0.12;

        core.wire.rotation.y = elapsed * 0.38;
        core.wire.rotation.x = elapsed * 0.24;

        const pulse =
            0.5 + Math.sin(elapsed * 1.8) * 0.5;

        core.glowMaterial.opacity =
            (0.26 + pulse * 0.17) * introEase;

        core.glow.scale.setScalar(
            1.45 + pulse * 0.22,
        );

        core.orb.scale.setScalar(
            1 + pulse * 0.045,
        );

        core.wireMaterial.opacity =
            (0.42 + pulse * 0.2) * introEase;

        core.rings[0].rotation.z = elapsed * 0.16;
        core.rings[1].rotation.x = elapsed * 0.12;
        core.rings[2].rotation.y = elapsed * 0.09;

        dust.rotation.y = elapsed * 0.025;
        dust.rotation.x = Math.sin(elapsed * 0.1) * 0.03;

        satellites.forEach((satellite, index) => {
            const selected = highlight === index;

            const angle =
                elapsed * satellite.speed +
                satellite.phase;

            satellite.body.position.set(
                Math.cos(angle) * satellite.radius,
                Math.sin(angle) *
                    satellite.radius *
                    satellite.verticalScale,
                0,
            );

            const targetScale = selected
                ? 1.65
                : 1;

            satellite.scale = damp(
                satellite.scale,
                targetScale,
                selected ? 8 : 5,
                delta,
            );

            satellite.body.scale.setScalar(
                satellite.scale,
            );

            satellite.bodyMaterial.color.copy(
                selected ? selectedColor : light,
            );

            satellite.haloMaterial.color.copy(
                selected ? selectedColor : accent,
            );

            satellite.haloMaterial.opacity =
                (selected ? 0.78 : 0.28 + pulse * 0.08) *
                introEase;

            satellite.halo.scale.setScalar(
                selected ? 1.55 : 0.85 + pulse * 0.08,
            );

            satellite.shell.rotation.x = elapsed * 0.24;
            satellite.shell.rotation.y = elapsed * 0.33;

            satellite.shellMaterial.color.copy(
                selected ? selectedColor : light,
            );

            satellite.shellMaterial.opacity =
                (selected ? 0.85 : 0.32) *
                introEase;

            satellite.nodeRing.rotation.z =
                elapsed * (selected ? 1.2 : 0.45);

            satellite.nodeRingMaterial.color.copy(
                selected ? selectedColor : accent,
            );

            satellite.nodeRingMaterial.opacity =
                selected ? 0.95 : 0.56;

            satellite.orbitMaterial.color.copy(
                selected ? selectedColor : light,
            );

            satellite.orbitMaterial.opacity =
                (selected ? 0.78 : 0.2) *
                introEase;

            satellite.connectorMaterial.color.copy(
                selected ? selectedColor : accent,
            );

            satellite.connectorMaterial.opacity =
                (selected ? 0.68 : 0.17) *
                introEase;
        });

        world.updateMatrixWorld(true);

        satellites.forEach((satellite, index) => {
            satellite.body.getWorldPosition(
                worldPosition,
            );

            localPosition.copy(worldPosition);

            world.worldToLocal(localPosition);

            const positionAttribute =
                satellite.connector.geometry.attributes
                    .position as Float32BufferAttribute;

            positionAttribute.setXYZ(
                0,
                0,
                0,
                0,
            );

            positionAttribute.setXYZ(
                1,
                localPosition.x,
                localPosition.y,
                localPosition.z,
            );

            positionAttribute.needsUpdate = true;

            screenPosition
                .copy(worldPosition)
                .project(camera);

            projected[index].x =
                (screenPosition.x * 0.5 + 0.5) *
                cssWidth;

            projected[index].y =
                (-screenPosition.y * 0.5 + 0.5) *
                cssHeight;

            projected[index].depth =
                MathUtils.clamp(
                    0.5 + worldPosition.z / 4.5,
                    0,
                    1,
                );
        });

        projectCallback?.(projected);

        renderer.render(scene, camera);
    }

    function sync() {
        if (disposed) return;

        const shouldRun =
            visible &&
            !document.hidden;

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
        if (disposed) return;

        const width = canvas.clientWidth;
        const height = canvas.clientHeight;

        if (
            width <= 0 ||
            height <= 0
        ) {
            return;
        }

        if (
            width === cssWidth &&
            height === cssHeight &&
            renderer.getSize(new Vector2()).x === width
        ) {
            return;
        }

        cssWidth = width;
        cssHeight = height;

        renderer.setSize(
            cssWidth,
            cssHeight,
            false,
        );

        camera.aspect = cssWidth / cssHeight;

        camera.updateProjectionMatrix();
    }

    resize();

    return {
        setPointer(x, y) {
            pointerTarget.x = MathUtils.clamp(x, -1, 1);
            pointerTarget.y = MathUtils.clamp(y, -1, 1);
        },

        setVisible(next) {
            visible = next;
            sync();
        },

        setHighlight(index) {
            highlight =
                index !== null &&
                index >= 0 &&
                index < satellites.length
                    ? index
                    : null;
        },

        setPaused(next) {
            paused = next;
        },

        onProject(callback) {
            projectCallback = callback;
        },

        resize,

        dispose() {
            if (disposed) return;

            disposed = true;
            visible = false;

            renderer.setAnimationLoop(null);

            running = false;
            projectCallback = null;

            scene.traverse((object: Object3D) => {
                const renderable = object as Object3D & {
                    geometry?: BufferGeometry;
                    material?: Material | Material[];
                };

                renderable.geometry?.dispose();

                if (Array.isArray(renderable.material)) {
                    renderable.material.forEach(
                        (material) => material.dispose(),
                    );
                } else {
                    renderable.material?.dispose();
                }
            });

            texture.dispose();

            renderer.dispose();
            renderer.forceContextLoss();
        },
    };
}
