
import {Button} from '../components/Button'
import { useNavigate } from 'react-router-dom';
import { useEffect,useRef } from 'react';

import * as Three from 'three';

export function Home() {
    const threeRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const host = threeRef.current;
        if (!host) return;

        const scene = new Three.Scene();
        const camera = new Three.PerspectiveCamera(90,window.innerWidth/window.innerHeight,0.1,100);
        const renderer = new Three.WebGLRenderer();

        camera.position.z = 10       ;
        
        renderer.setSize(window.innerWidth,window.innerHeight);
        host.appendChild(renderer.domElement);

        const geometry = new Three.BoxGeometry(1,1,11);
        const material = new Three.MeshBasicMaterial({color:0xffffff});
        const cube =  new Three.Mesh(geometry,material);
        scene.add(cube);

        const resize=()=>{
            const width=window.innerWidth
            const height=window.innerHeight

            if(!width || !height) return;

            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height);

            const distance = camera.position.distanceTo(cube.position);
            const visibleHeight =
            2 * Math.tan(Three.MathUtils.degToRad(camera.fov / 2)) * distance;
            const visibleWidth = visibleHeight * camera.aspect;

            const limitingDimension = Math.min(visibleWidth, visibleHeight);
            const radius = geometry.boundingSphere?.radius ?? 0.866;

            // Uses 85% of the smaller visible dimension.
            cube.scale.setScalar(limitingDimension * 0.85 / (2 * radius));
        };

        const observer = new ResizeObserver(resize);
        observer.observe(host);
        resize();

        let frameId=0;
        function animate() {
            frameId=requestAnimationFrame(animate);

            cube.rotation.y += 0.01;
            renderer.render(scene, camera);
        }
        const light = new Three.DirectionalLight(0xffffff, 2);
        light.position.set(5, 10, 7);
        scene.add(light);

        animate();

        return () =>{
            cancelAnimationFrame(frameId);
            observer.disconnect();
            geometry.dispose();
            material.dispose();
            renderer.dispose();
            renderer.domElement.remove();
        }


    },[]);
    const navigate = useNavigate();
    function handleClick(){
        navigate('/play');
    }

    return (
        <main className="relative h-screen overflow-hidden">
    <div ref={threeRef} className="absolute inset-0 z-0" />

    {/* <div className="relative z-10 w-full h-full text-white flex justify-center items-center">
      <div className="bg-red-300 w-1/2 h-1/2 flex flex-col justify-center items-center">
        <div>Mena Meso!</div>
        <div>Welcome</div>
        <Button onClick={handleClick} name="start" />
      </div>
    </div> */}
  </main>
    )

}