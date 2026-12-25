import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { Button } from '../components/Button';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';

type LobbyPlayer = {
    id: string;
    displayName: string;
    connected: boolean;
};

type LobbyRoom = {
    room: {
        code: string;
        hostPlayerId: string;
    };
    players: LobbyPlayer[];
};

type Modal = 'createName' | 'joinCode' | 'joinName' | null;

export function Lobby() {
    const navigate = useNavigate();
    const sceneRef = useRef<HTMLDivElement>(null);
    const [modal, setModal] = useState<Modal>(null);
    const [displayName, setDisplayName] = useState('');
    const [joinCode, setJoinCode] = useState('');
    const [error, setError] = useState('');
    const [lobbyCode, setLobbyCode] = useState('');
    const [lobby, setLobby] = useState<LobbyRoom | null>(null);
    const [currentPlayerId, setCurrentPlayerId] = useState('');
    const [chatMessage, setChatMessage] = useState('');
    const [chatMessages, setChatMessages] = useState([
        { name: 'System', text: 'All players can enter the domain.' },
    ]);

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

    useEffect(() => {
        if (!lobbyCode) return;

        let active = true;
        const refreshLobby = async () => {
            try {
                const response = await fetch(`${API_URL}/rooms/${lobbyCode}`);
                if (!response.ok) return;
                const data = await response.json();
                if (active) setLobby(data);
            } catch {
                // Lobby will retry on the next poll.
            }
        };

        refreshLobby();
        const interval = window.setInterval(refreshLobby, 2000);
        return () => {
            active = false;
            window.clearInterval(interval);
        };
    }, [lobbyCode]);

    const openCreate = () => {
        setDisplayName('');
        setError('');
        setModal('createName');
    };

    const openJoin = () => {
        setJoinCode('');
        setError('');
        setModal('joinCode');
    };

    const createRoom = async () => {
        setError('');
        if (!displayName.trim()) {
            setError('Enter your name.');
            return;
        }

        const response = await fetch(`${API_URL}/rooms`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ displayName: displayName.trim(), maxPlayers: 8 }),
        });
        if (!response.ok) {
            setError('Could not create room.');
            return;
        }

        const data = await response.json();
        setLobbyCode(data.room.code);
        setLobby({ room: data.room, players: [data.host] });
        setCurrentPlayerId(data.host.id);
        sessionStorage.setItem('mena-meso-player', data.host.id);
        sessionStorage.setItem('mena-meso-token', data.host.sessionToken);
        setModal(null);
    };

    const validateJoinCode = async () => {
        setError('');
        const code = joinCode.trim().toUpperCase();
        if (!code) {
            setError('Enter a room code.');
            return;
        }

        const response = await fetch(`${API_URL}/rooms/${code}`);
        if (!response.ok) {
            setError('Room code not found.');
            return;
        }
        setJoinCode(code);
        setDisplayName('');
        setModal('joinName');
    };

    const joinRoom = async () => {
        setError('');
        if (!displayName.trim()) {
            setError('Enter your name.');
            return;
        }

        const response = await fetch(`${API_URL}/rooms/${joinCode}/join`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ displayName: displayName.trim() }),
        });
        if (!response.ok) {
            setError('Could not join room.');
            return;
        }

        const data = await response.json();
        setLobbyCode(data.room.code);
        setLobby({ room: data.room, players: [data.player] });
        setCurrentPlayerId(data.player.id);
        sessionStorage.setItem('mena-meso-player', data.player.id);
        sessionStorage.setItem('mena-meso-token', data.player.sessionToken);
        setModal(null);
    };

    const closeModal = () => {
        setModal(null);
        setError('');
    };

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

            {!lobbyCode ? (
                <div className="relative z-30 flex h-full w-full items-center justify-center px-6 animate-[pop-up_600ms_ease-out_1_both]">
                    <div className="flex w-full max-w-xl flex-col items-center rounded-[2rem] border border-cyan-100/30 bg-sky-950/70 px-8 py-12 text-center shadow-2xl backdrop-blur-md">
                        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.35em] text-cyan-100/80">Welcome</p>
                        <h1 className="text-5xl font-black leading-tight tracking-tight sm:text-7xl">
                            <span className="text-sky-300">Mena</span>{' '}
                            <span className="text-amber-300">Meso!</span>
                        </h1>
                        <div className="mt-9 flex flex-wrap justify-center gap-4">
                            <Button onClick={openCreate} name="Create Room" />
                            <Button onClick={openJoin} name="Join Room" />
                        </div>
                    </div>
                </div>
            ) : (
                <div className="relative z-30 h-full overflow-y-auto px-4 py-5 text-cyan-50 sm:px-8">
                    <header className="mx-auto max-w-[1180px] text-center">
                        <h1 className="text-4xl font-black uppercase italic tracking-tight sm:text-6xl">
                            <span className="text-cyan-50">Mena </span><span className="text-amber-300">Meso</span>
                        </h1>
                        <p className="mt-2 text-xs font-bold uppercase tracking-[0.28em] text-cyan-100/80">
                            Multiplayer Lobby <span className="text-cyan-300">• Room #{lobbyCode}</span>
                        </p>
                    </header>
                    <div className="mx-auto mt-5 grid max-w-[1180px] gap-4 lg:grid-cols-[270px_minmax(420px,1fr)_300px]">
                        <aside className="rounded-sm border-2 border-amber-100/70 bg-[#f6edcf]/95 p-5 text-sky-950 shadow-[8px_8px_0_rgba(8,47,73,0.55)]">
                            <h2 className="border-b-2 border-sky-950/30 pb-3 text-center text-sm font-black uppercase">Game Rules & Protocol</h2>
                            <ul className="mt-4 space-y-4 text-xs font-bold">
                                <li>5 rounds • 30 seconds each</li>
                                <li>1 litre bottle • no refills</li>
                                <li>Pour to your cup • most water wins</li>
                                <li>Discard only to reclaim water</li>
                                <li>Most round wins takes the match</li>
                            </ul>
                        </aside>
                        <section>
                            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                {(lobby?.players ?? []).map((player, index) => (
                                    <article key={player.id} className="rounded-lg border-2 border-cyan-300/60 bg-sky-950/75 p-3 text-center shadow-[0_0_24px_rgba(34,211,238,0.18)]">
                                        <div className="mx-auto h-24 w-24 rounded border-2 border-cyan-200/50 bg-cyan-950/60 p-1">
                                            <img src={`/Profiles/char${(index % 18) + 1}.webp`} alt="" className="character-idle h-full w-full object-cover" />
                                        </div>
                                        <p className="mt-3 truncate text-sm font-black uppercase">{player.displayName}</p>
                                        <p className="mt-2 rounded bg-cyan-300 px-2 py-1 text-xs font-black text-sky-950">
                                            {lobby?.room.hostPlayerId === player.id ? 'HOST' : 'READY'}
                                        </p>
                                    </article>
                                ))}
                            </div>
                            <div className="mt-8 text-center">
                                <p className="text-lg font-black uppercase">Players ready</p>
                                <p className="mt-1 text-sm text-cyan-100/75">Host starts when the party is complete</p>
                                {lobby?.room.hostPlayerId === currentPlayerId ? (
                                    <button type="button" onClick={() => navigate('/game', { state: { lobbyCode, lobby, currentPlayerId } })} className="mt-5 rounded border-2 border-cyan-100 bg-cyan-600 px-10 py-4 text-lg font-black uppercase shadow-[0_0_24px_rgba(34,211,238,0.7)]">
                                        Enter the Domain
                                    </button>
                                ) : <p className="mt-5 text-sm font-bold text-amber-300">Waiting for the host...</p>}
                            </div>
                        </section>
                        <aside className="flex min-h-[350px] flex-col rounded-lg border-2 border-cyan-300/50 bg-sky-950/80 p-4">
                            <h2 className="border-b border-cyan-100/20 pb-3 text-sm font-black uppercase">Cursed Chat / Room Feed</h2>
                            <div className="flex-1 space-y-3 overflow-y-auto py-4 text-sm">
                                {chatMessages.map((message, index) => (
                                    <p key={`${message.name}-${index}`}><strong className={message.name === 'System' ? 'text-cyan-300' : 'text-amber-300'}>{message.name}: </strong>{message.text}</p>
                                ))}
                            </div>
                            <form className="flex gap-2" onSubmit={(event) => {
                                event.preventDefault();
                                if (!chatMessage.trim()) return;
                                setChatMessages((messages) => [...messages, { name: 'You', text: chatMessage.trim() }]);
                                setChatMessage('');
                            }}>
                                <input value={chatMessage} onChange={(event) => setChatMessage(event.target.value)} className="min-w-0 flex-1 rounded border border-cyan-100/30 bg-cyan-950 px-3 py-2 text-sm outline-none" placeholder="Message..." />
                                <button type="submit" className="rounded bg-cyan-300 px-3 font-black text-sky-950">›</button>
                            </form>
                        </aside>
                    </div>
                </div>
            )}

            {modal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-6 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-[2rem] border border-cyan-100/30 bg-sky-950 px-7 py-8 text-cyan-50 shadow-2xl">
                        {modal === 'joinCode' ? (
                            <>
                                <h2 className="text-2xl font-bold">Enter room code</h2>
                                <input
                                    value={joinCode}
                                    onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                                    className="mt-5 w-full rounded-xl border border-cyan-100/30 bg-cyan-950/60 px-4 py-3 text-center text-xl font-bold tracking-[0.3em] outline-none focus:ring-2 focus:ring-amber-300"
                                    placeholder="CODE"
                                />
                            </>
                        ) : (
                            <>
                                <h2 className="text-2xl font-bold">{modal === 'createName' ? 'Create room' : 'Join room'}</h2>
                                <input
                                    value={displayName}
                                    onChange={(event) => setDisplayName(event.target.value)}
                                    className="mt-5 w-full rounded-xl border border-cyan-100/30 bg-cyan-950/60 px-4 py-3 outline-none focus:ring-2 focus:ring-amber-300"
                                    placeholder="Your name"
                                />
                            </>
                        )}
                        {error && <p className="mt-3 text-sm text-amber-300">{error}</p>}
                        <div className="mt-6 flex justify-end gap-3">
                            <button type="button" onClick={closeModal} className="rounded-full px-5 py-3 text-cyan-100">Cancel</button>
                            <Button
                                onClick={modal === 'joinCode' ? validateJoinCode : modal === 'createName' ? createRoom : joinRoom}
                                name={modal === 'joinCode' ? 'Continue' : modal === 'createName' ? 'Create' : 'Join'}
                            />
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
