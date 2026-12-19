
import {Button} from '../components/Button'
import { useNavigate } from 'react-router-dom';
import {useRef,useEffect} from 'react'

import * as Three from 'three';


export function Home() {

    const divRef= useRef<HTMLDivElement>(null);
    const navigate=useNavigate();

    useEffect(()=>{
        const host = divRef.current;
        if(!host) return;

        const scene = new Three.Scene();
        scene.background = new Three.Color(0x78c9dc);
        const camera = new Three.PerspectiveCamera(75, 1, 0.1, 1000);
        const renderer = new Three.WebGLRenderer({antialias: true, alpha: false});
        
        camera.position.z=5;

        host.appendChild(renderer.domElement);

        const geometry=new Three.PlaneGeometry(24,10,120,50);
        const material=new Three.MeshPhongMaterial({
            color:0x167fa0,
            specular:0xcaf4ff,
            shininess:85,
            side:Three.DoubleSide
        });
        const plane=new Three.Mesh(geometry,material);

        const oceanLight = new Three.DirectionalLight(0xffffff,2);
        oceanLight.position.set(-4,8,10);
        scene.add(oceanLight);
        scene.add(new Three.AmbientLight(0x78c9dc,0.75));

        scene.add(plane);

        const positions = geometry.attributes.position;
        const basePositions = Float32Array.from(positions.array);

        const resizeHandler=()=>{
            const width = host.clientWidth;
            const height = host.clientHeight;
            if (!width || !height) return;

            camera.aspect=width/height;
            camera.updateProjectionMatrix();
            renderer.setSize(width,height);

            const distance = camera.position.distanceTo(plane.position);
            const visibleHeight =
            2 * Math.tan(Three.MathUtils.degToRad(camera.fov / 2)) * distance;
            const visibleWidth = visibleHeight * camera.aspect;

            plane.scale.set(visibleWidth / 24, visibleHeight * 0.48 / 10, 1);
            plane.position.y = visibleHeight * -0.3;
        }

        const resizeObserver = new ResizeObserver(resizeHandler);
        resizeObserver.observe(host);
        resizeHandler();

        let frameId = 0;
        const clock = new Three.Clock();
        function animate(){
            frameId = requestAnimationFrame(animate);
            const time = clock.getElapsedTime();

            for (let i = 0; i < positions.count; i++) {
                const x = basePositions[i * 3];
                const y = basePositions[i * 3 + 1];
                positions.setY(
                    i,
                    y +
                    Math.sin(x * 0.65 + time * 1.15) * 0.16 +
                    Math.sin(y * 0.85 + time * 0.72) * 0.09
                );
                positions.setZ(
                    i,
                    Math.sin(x * 0.48 + y * 0.36 + time * 1.4) * 0.18
                );
            }

            positions.needsUpdate = true;
            geometry.computeVertexNormals();
            renderer.render(scene,camera);
        }
        animate();

        return ()=>{
            cancelAnimationFrame(frameId);
            resizeObserver.disconnect();
            geometry.dispose();
            material.dispose();
            renderer.dispose();
            renderer.domElement.remove();
        }
    },[]);

    function handleClick(){
        navigate('/play');
    }

    return (
        <main className="relative w-full h-screen overflow-hidden">
            <div ref={divRef} className="fixed inset-0 z-0 pointer-events-none"></div>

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

            <div className="relative z-30 flex h-full w-full items-center justify-center px-6">
                <div className="flex w-full max-w-xl flex-col items-center rounded-[2rem] border border-cyan-100/30 bg-sky-950/70 px-8 py-12 text-center shadow-2xl backdrop-blur-md">
                    <p className="mb-4 text-sm font-semibold uppercase tracking-[0.35em] text-cyan-100/80">
                        Welcome
                    </p>
                    <h1 className="text-5xl font-black leading-tight tracking-tight sm:text-7xl">
                        <span className="text-sky-300">Mena</span>{' '}
                        <span className="text-amber-300">Meso!</span>
                    </h1>
                    <div className="mt-9">
                        <Button onClick={handleClick} name="Start"/>
                    </div>
                </div>
            </div>
        </main>
    )

}