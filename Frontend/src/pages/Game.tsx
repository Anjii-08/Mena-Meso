import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

type LobbyState = {
    lobbyCode?: string;
    lobby?: {
        players?: Array<{ id: string; displayName: string }>;
    };
    currentPlayerId?: string;
};

type BottleSpriteProps = {
    fillPercent: number;
    pouring: boolean;
};

function BottleSprite({ fillPercent, pouring }: BottleSpriteProps) {
    return (
        <div className={`relative h-72 w-28 ${pouring ? 'origin-bottom -rotate-12 animate-[bottle-pour_700ms_ease-in-out]' : ''}`}>
            <svg viewBox="0 0 120 300" className="h-full w-full drop-shadow-[0_18px_18px_rgba(8,47,73,0.35)]" role="img" aria-label="One litre Japanese bottle">
                <path d="M43 8h34v48c0 12 27 25 27 58v147c0 17-13 31-30 31H46c-17 0-30-14-30-31V114c0-33 27-46 27-58z" fill="#edf9f7" stroke="#18394a" strokeWidth="5" />
                <path d="M38 8h44v18H38z" fill="#173b50" />
                <path d="M38 26h44v10H38z" fill="#eab91d" />
                <clipPath id="bottleClip"><path d="M43 70c0 12 27 25 27 58v133c0 10-8 18-18 18H54c-10 0-18-8-18-18V128c0-33-27-46-27-58z" /></clipPath>
                <rect x="18" y={292 - (222 * fillPercent / 100)} width="84" height={222 * fillPercent / 100} fill="#79d6e2" opacity="0.88" clipPath="url(#bottleClip)" />
                <path d="M31 70c17 9 57 9 58 0" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="5" />
            </svg>
        </div>
    );
}

function CupSprite({ amountPercent }: { amountPercent: number }) {
    return (
        <div className="relative h-52 w-36">
            <svg viewBox="0 0 150 220" className="h-full w-full drop-shadow-[0_16px_16px_rgba(8,47,73,0.28)]" role="img" aria-label="Glass cup">
                <path d="M20 35h110l-13 160H33z" fill="#edfafa" fillOpacity="0.42" stroke="#17394a" strokeWidth="5" />
                <clipPath id="cupClip"><path d="M24 50h102l-12 140H36z" /></clipPath>
                <rect x="24" y={190 - (140 * amountPercent / 100)} width="102" height={140 * amountPercent / 100} fill="#63cfdc" opacity="0.82" clipPath="url(#cupClip)" />
                <ellipse cx="75" cy="35" rx="55" ry="12" fill="#dff7f6" fillOpacity="0.8" stroke="#17394a" strokeWidth="5" />
            </svg>
        </div>
    );
}

export function Game() {
    const location = useLocation();
    const lobbyState = location.state as LobbyState | null;
    const players = useMemo(
        () => lobbyState?.lobby?.players?.length
            ? lobbyState.lobby.players
            : [{ id: '1', displayName: 'You' }, { id: '2', displayName: 'Opponent' }],
        [lobbyState]
    );
    const playerCount = players.length;

    const [round, setRound] = useState(1);
    const [roundResults, setRoundResults] = useState<Array<'won' | 'lost' | null>>(Array(5).fill(null));
    const [seconds, setSeconds] = useState(30);
    const [wins, setWins] = useState(0);
    const [bottleRemaining, setBottleRemaining] = useState(1000);
    const [cupAmount, setCupAmount] = useState(0);
    const [phase, setPhase] = useState<'play' | 'waiting' | 'reveal'>('play');
    const [confirmed, setConfirmed] = useState(0);
    const [action, setAction] = useState<'pour' | 'discard' | null>(null);
    const pourInterval = useRef<number | null>(null);

    const bottlePercent = Math.max(0, bottleRemaining / 10);
    const cupPercent = Math.min(100, cupAmount / 10);
    const opposingAmounts = useMemo(
        () => players.slice(1).map((_, index) => 280 + index * 110 + round * 35),
        [players, round]
    );

    useEffect(() => {
        if (phase !== 'play') return;
        if (seconds <= 0) {
            setPhase('waiting');
            setConfirmed(1);
            window.setTimeout(() => setPhase('reveal'), 900);
            return;
        }
        const timer = window.setTimeout(() => setSeconds(value => value - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [seconds, phase]);

    useEffect(() => () => {
        if (pourInterval.current) window.clearInterval(pourInterval.current);
    }, []);

    const pour = () => {
        if (phase !== 'play' || bottleRemaining <= 0) return;
        setAction('pour');
        const amount = bottleRemaining >= 50 ? 50 : bottleRemaining;
        setBottleRemaining(value => Math.max(0, value - amount));
        setCupAmount(value => value + amount);
        window.setTimeout(() => setAction(null), 700);
    };

    const startPour = () => {
        pour();
        if (pourInterval.current) window.clearInterval(pourInterval.current);
        pourInterval.current = window.setInterval(pour, 500);
    };

    const stopPour = () => {
        if (pourInterval.current) {
            window.clearInterval(pourInterval.current);
            pourInterval.current = null;
        }
    };

    const discard = () => {
        if (phase !== 'play' || cupAmount <= 0) return;
        setAction('discard');
        setBottleRemaining(value => Math.min(1000, value + cupAmount));
        setCupAmount(0);
        window.setTimeout(() => setAction(null), 700);
    };

    const confirm = () => {
        if (phase !== 'play') return;
        setPhase('waiting');
        setConfirmed(1);
        window.setTimeout(() => {
            setConfirmed(playerCount);
            setPhase('reveal');
        }, 900);
    };

    useEffect(() => {
        if (phase !== 'reveal') return;

        const localWon = cupAmount >= Math.max(cupAmount, ...opposingAmounts);
        if (localWon) setWins(value => value + 1);
        setRoundResults(previous => {
            const next = [...previous];
            next[round - 1] = localWon ? 'won' : 'lost';
            return next;
        });

        const reset = window.setTimeout(() => {
            setCupAmount(0);
            setConfirmed(0);
            setSeconds(30);
            if (round < 5) setRound(value => value + 1);
            setPhase(round === 5 ? 'play' : 'play');
        }, 3000);
        return () => window.clearTimeout(reset);
    }, [phase, cupAmount, opposingAmounts, round]);

    const revealAmounts = [cupAmount, ...opposingAmounts];
    const revealPlayers = [players[0]?.displayName ?? 'You', ...players.slice(1).map(player => player.displayName)];
    const revealMax = Math.max(...revealAmounts, 1);

    return (
        <main className="relative min-h-screen overflow-hidden bg-[#78c9dc] text-slate-950">
            <div className="absolute inset-x-0 bottom-0 h-[38%] bg-[linear-gradient(180deg,#167fa0,#075985)]" />

            {phase !== 'reveal' ? (
                <section className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col items-center px-5 py-6">
                    <div className="flex items-center gap-3">
                        {[1, 2, 3, 4, 5].map(item => (
                            <div
                                key={item}
                                className={`grid h-12 w-12 place-items-center rounded-full border-2 text-sm font-black ${
                                    item === round
                                        ? 'scale-110 border-amber-300 bg-sky-950 text-amber-300'
                                        : roundResults[item - 1] === 'won'
                                            ? 'border-amber-200 bg-amber-300 text-sky-950'
                                            : roundResults[item - 1] === 'lost'
                                                ? 'border-slate-950 bg-slate-950 text-white'
                                                : 'border-sky-950/40 bg-cyan-50/70'
                                }`}
                            >
                                R{item}
                            </div>
                        ))}
                    </div>

                    <div className="mt-7 flex w-full max-w-3xl items-center gap-4 self-start">
                        <img
                            className="h-20 w-20 rounded-full border-4 border-amber-300 bg-cyan-100 object-cover"
                            src="https://api.dicebear.com/9.x/adventurer/svg?seed=MenaMeso"
                            alt=""
                        />
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.25em] text-sky-950/60">Player</p>
                            <p className="text-2xl font-black">{players[0]?.displayName ?? 'You'}</p>
                        </div>
                    </div>

                    <div className="mt-5 flex gap-8">
                        <div className="grid h-24 w-24 place-items-center rounded-full border-4 border-amber-300 bg-sky-950 text-3xl font-black text-cyan-50">
                            {seconds}
                        </div>
                        <div className="grid h-24 w-24 place-items-center rounded-full border-4 border-cyan-100 bg-amber-300 text-center text-sky-950">
                            <div>
                                <p className="text-3xl font-black">{wins}</p>
                                <p className="text-xs font-bold uppercase">Wins</p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-3 flex items-end gap-10">
                        <BottleSprite fillPercent={bottlePercent} pouring={action === 'pour'} />
                        <CupSprite amountPercent={cupPercent} />
                    </div>

                    <div className="mt-4 flex gap-3">
                        <button type="button" onPointerDown={startPour} onPointerUp={stopPour} onPointerLeave={stopPour} className="rounded-full bg-amber-300 px-6 py-3 font-black uppercase tracking-widest text-sky-950">Pour</button>
                        <button type="button" onClick={discard} className="rounded-full bg-cyan-100 px-6 py-3 font-black uppercase tracking-widest text-sky-950">Discard</button>
                        <button type="button" onClick={confirm} className="rounded-full bg-sky-950 px-6 py-3 font-black uppercase tracking-widest text-cyan-50">Confirm</button>
                    </div>
                </section>
            ) : (
                <section className="relative z-20 flex min-h-screen items-end justify-center gap-3 px-4 pb-16 sm:gap-8">
                    {revealAmounts.map((amount, index) => {
                        const isWinner = amount >= revealMax;
                        return (
                            <div key={index} className="relative flex flex-col items-center">
                                {isWinner && <div className="absolute -top-16 animate-pulse text-5xl">✦</div>}
                                <p className="mb-2 font-black text-sky-950">{revealPlayers[index]}</p>
                                <p className="mb-1 rounded-full bg-sky-950 px-3 py-1 text-sm font-bold text-cyan-50">{amount} ml</p>
                                <div className={isWinner ? 'drop-shadow-[0_0_22px_rgba(253,224,71,0.95)]' : ''}>
                                    <CupSprite amountPercent={Math.min(100, amount / 10)} />
                                </div>
                            </div>
                        );
                    })}
                </section>
            )}

            {phase === 'waiting' && (
                <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 backdrop-blur-sm">
                    <div className="rounded-[2rem] border border-cyan-100/30 bg-sky-950 px-8 py-7 text-center text-cyan-50">
                        <p className="text-lg font-bold">Waiting for players</p>
                        <p className="mt-2 text-amber-300">{confirmed}/{playerCount} confirmed</p>
                    </div>
                </div>
            )}
        </main>
    );
}
