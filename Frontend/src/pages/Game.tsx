import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Button } from '../components/Button';

export function Game() {
    const sceneRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const host = sceneRef.current;
        if (!host) return;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x78c9dc);
        const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
        camera.position.z = 5;

        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        host.appendChild(renderer.domElement);

        const oceanGeometry = new THREE.PlaneGeometry(24, 10, 120, 50);
        const oceanMaterial = new THREE.MeshPhongMaterial({
            color: 0x167fa0,
            specular: 0xcaf4ff,
            shininess: 85,
            side: THREE.DoubleSide,
        });
        const ocean = new THREE.Mesh(oceanGeometry, oceanMaterial);
        scene.add(ocean);

        scene.add(new THREE.HemisphereLight(0xcaf4ff, 0x0b4f63, 1.8));
        const sunlight = new THREE.DirectionalLight(0xffffff, 2);
        sunlight.position.set(-4, 8, 10);
        scene.add(sunlight);

        const oceanPositions = oceanGeometry.attributes.position;
        const oceanBasePositions = Float32Array.from(oceanPositions.array);

        const bottleGroup = new THREE.Group();
        bottleGroup.position.set(-3.4, -0.55, 1);
        bottleGroup.rotation.z = -0.12;
        bottleGroup.scale.setScalar(0.85);

        const bottleProfile = [
            new THREE.Vector2(0, -1.35),
            new THREE.Vector2(0.38, -1.35),
            new THREE.Vector2(0.43, -1.15),
            new THREE.Vector2(0.43, 0.25),
            new THREE.Vector2(0.34, 0.7),
            new THREE.Vector2(0.25, 0.92),
            new THREE.Vector2(0.22, 1.3),
            new THREE.Vector2(0, 1.3),
        ];
        const bottleGeometry = new THREE.LatheGeometry(bottleProfile, 64);
        const bottleMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x8ed9e8,
            roughness: 0.12,
            transmission: 0.72,
            transparent: true,
            opacity: 0.78,
            thickness: 0.16,
            ior: 1.46,
        });
        bottleGroup.add(new THREE.Mesh(bottleGeometry, bottleMaterial));

        const bottleCap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.24, 0.22, 32),
            new THREE.MeshStandardMaterial({ color: 0x075985, roughness: 0.35 })
        );
        bottleCap.position.y = 1.41;
        bottleGroup.add(bottleCap);
        scene.add(bottleGroup);

        const cupGroup = new THREE.Group();
        cupGroup.position.set(3.35, -0.78, 1);

        const cupSide = new THREE.Mesh(
            new THREE.CylinderGeometry(0.55, 0.42, 1.25, 64, 1, true),
            new THREE.MeshPhysicalMaterial({
                color: 0xd7f3ef,
                roughness: 0.18,
                transmission: 0.48,
                transparent: true,
                opacity: 0.82,
                side: THREE.DoubleSide,
            })
        );
        cupGroup.add(cupSide);

        const cupBottom = new THREE.Mesh(
            new THREE.CircleGeometry(0.42, 64),
            new THREE.MeshPhysicalMaterial({
                color: 0xc9ebe8,
                roughness: 0.22,
                transparent: true,
                opacity: 0.85,
                side: THREE.DoubleSide,
            })
        );
        cupBottom.rotation.x = -Math.PI / 2;
        cupBottom.position.y = -0.625;
        cupGroup.add(cupBottom);

        const cupRim = new THREE.Mesh(
            new THREE.TorusGeometry(0.55, 0.045, 16, 64),
            new THREE.MeshPhysicalMaterial({ color: 0xf0ffff, roughness: 0.16, clearcoat: 1 })
        );
        cupRim.rotation.x = Math.PI / 2;
        cupRim.position.y = 0.625;
        cupGroup.add(cupRim);
        scene.add(cupGroup);

        const resizeHandler = () => {
            const width = host.clientWidth;
            const height = host.clientHeight;
            if (!width || !height) return;

            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height);

            const visibleHeight =
                2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) *
                camera.position.distanceTo(ocean.position);
            const visibleWidth = visibleHeight * camera.aspect;

            ocean.scale.set(visibleWidth / 24, visibleHeight * 0.48 / 10, 1);
            ocean.position.y = -visibleHeight * 0.3;
        };

        const resizeObserver = new ResizeObserver(resizeHandler);
        resizeObserver.observe(host);
        resizeHandler();

        let frameId = 0;
        const clock = new THREE.Clock();
        const bottleBaseY = bottleGroup.position.y;
        const cupBaseY = cupGroup.position.y;
        const animate = () => {
            frameId = requestAnimationFrame(animate);
            const time = clock.getElapsedTime();

            for (let i = 0; i < oceanPositions.count; i++) {
                const x = oceanBasePositions[i * 3];
                const y = oceanBasePositions[i * 3 + 1];
                oceanPositions.setY(
                    i,
                    y +
                    Math.sin(x * 0.65 + time * 1.15) * 0.16 +
                    Math.sin(y * 0.85 + time * 0.72) * 0.09
                );
                oceanPositions.setZ(
                    i,
                    Math.sin(x * 0.48 + y * 0.36 + time * 1.4) * 0.18
                );
            }
            oceanPositions.needsUpdate = true;
            oceanGeometry.computeVertexNormals();

            const oceanBob = Math.sin(time * 1.15) * 0.13;
            bottleGroup.position.y = bottleBaseY + oceanBob;
            cupGroup.position.y = cupBaseY + oceanBob;
            bottleGroup.rotation.z = -0.12 + Math.sin(time * 0.55) * 0.035;
            bottleGroup.rotation.y = Math.sin(time * 0.55) * 0.12;
            renderer.render(scene, camera);
        };
        animate();

        return () => {
            cancelAnimationFrame(frameId);
            resizeObserver.disconnect();
            scene.traverse((object) => {
                if (object instanceof THREE.Mesh) {
                    object.geometry.dispose();
                    const materials = Array.isArray(object.material)
                        ? object.material
                        : [object.material];
                    materials.forEach((material) => material.dispose());
                }
            });
            renderer.dispose();
            renderer.domElement.remove();
        };
    }, []);

    const handleCreateRoom = () => console.log('Create Room');
    const handleJoinRoom = () => console.log('Join Room');

    return (
        <main className="relative h-screen w-full overflow-hidden">
            <div ref={sceneRef} className="fixed inset-0 z-0 pointer-events-none" />

            <div
                className="sun-rays pointer-events-none fixed z-10 opacity-10 animate-[sun-rays-spin_24s_linear_infinite]"
                style={{
                    left: 'calc(100% - 96px)',
                    top: '96px',
                    width: '200vmax',
                    height: '200vmax',
                    background:
                        'repeating-conic-gradient(rgba(255,248,190,0.9) 0deg 2deg, transparent 2deg 9deg)',
                }}
            />
            <div className="pointer-events-none fixed right-8 top-8 z-20 h-32 w-32">
                <div className="h-full w-full rounded-full bg-yellow-300 shadow-[0_0_35px_rgba(253,224,71,0.95),0_0_90px_rgba(251,191,36,0.7)]" />
            </div>

            <div className="relative z-30 flex h-full w-full items-center justify-center px-6 animate-[pop-up_600ms_ease-out_1_both]">
                <div className="flex w-full max-w-xl flex-col items-center rounded-[2rem] border border-cyan-100/30 bg-sky-950/70 px-8 py-12 text-center shadow-2xl backdrop-blur-md">
                    <p className="mb-4 text-sm font-semibold uppercase tracking-[0.35em] text-cyan-100/80">
                        Welcome
                    </p>
                    <h1 className="text-5xl font-black leading-tight tracking-tight sm:text-7xl">
                        <span className="text-sky-300">Mena</span>{' '}
                        <span className="text-amber-300">Meso!</span>
                    </h1>
                    <div className="mt-9 flex gap-4">
                        <Button onClick={handleCreateRoom} name="Create Room" />
                        <Button onClick={handleJoinRoom} name="Join Room" />
                    </div>
                </div>
            </div>
        </main>
    );
}
