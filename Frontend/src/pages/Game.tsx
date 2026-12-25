import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PourStage } from '../components/PourStage';
import { ResultCup } from '../components/ResultCup';
import { pourAudio } from '../utils/pourAudio';

type LobbyState = {
  lobbyCode?: string;
  lobby?: { players?: Array<{ id: string; displayName: string }> };
};

const TOTAL_ROUNDS = 5;
const ROUND_SECONDS = 30;
const POUR_RATE_ML_PER_SEC = 280;

export function Game() {
  const location = useLocation();
  const navigate = useNavigate();
  const lobbyState = location.state as LobbyState | null;
  const roomCode = lobbyState?.lobbyCode ?? 'JJK-402';

  const players = useMemo(
    () =>
      lobbyState?.lobby?.players?.length
        ? lobbyState.lobby.players
        : [
            { id: '1', displayName: 'You' },
            { id: '2', displayName: 'Satoru_99' },
            { id: '3', displayName: 'Megumi_F' },
            { id: '4', displayName: 'Nobara_K' },
          ],
    [lobbyState]
  );

  const [phase, setPhase] = useState<'play' | 'reveal' | 'final'>('play');
  const [round, setRound] = useState(1);
  const [seconds, setSeconds] = useState(ROUND_SECONDS);
  const [remaining, setRemaining] = useState(1000);
  const [roundStartRemaining, setRoundStartRemaining] = useState(1000);
  const [cupAmount, setCupAmount] = useState(0);
  const [pouring, setPouring] = useState(false);
  const [streamFlowing, setStreamFlowing] = useState(false);
  const [muted, setMuted] = useState(false);
  const [wins, setWins] = useState<number[]>(() => Array(players.length).fill(0));
  const [roundWinner, setRoundWinner] = useState(0);
  const [roundAmounts, setRoundAmounts] = useState<number[]>([]);
  const [roundHistory, setRoundHistory] = useState<Array<{ round: number; winnerName: string; amount: number }>>([]);
  const [totalUsed, setTotalUsed] = useState<number[]>(() => Array(players.length).fill(0));

  const rulesDialogRef = useRef<HTMLDialogElement>(null);
  const remainingRef = useRef(1000);
  const cupAmountRef = useRef(0);
  const pouringRef = useRef(false);
  const flowingRef = useRef(false);
  const lastSecondTickRef = useRef(ROUND_SECONDS);

  const opponents = useMemo(
    () =>
      players.slice(1).map((_, index) => {
        const base = 160 + ((round * 83 + index * 97) % 210);
        return Math.min(360, base);
      }),
    [players, round]
  );

  const finishRound = useCallback(() => {
    pouringRef.current = false;
    flowingRef.current = false;
    setPouring(false);
    setStreamFlowing(false);
    pourAudio.stopPour();

    const myAmount = Math.round(cupAmountRef.current);
    const amounts = [myAmount, ...opponents];
    const max = Math.max(...amounts);
    const winner = amounts.findIndex((amount) => amount === max);

    setRoundAmounts(amounts);
    setRoundWinner(winner);
    setWins((prev) => prev.map((count, index) => (index === winner ? count + 1 : count)));
    setTotalUsed((prev) => prev.map((used, index) => used + (amounts[index] ?? 0)));
    setRoundHistory((prev) => [
      ...prev,
      { round, winnerName: players[winner]?.displayName ?? 'Tie', amount: max },
    ]);
    setPhase('reveal');
  }, [opponents, players, round]);

  // Countdown timer — updates only the numeric state without remounting the timer bar
  useEffect(() => {
    if (phase !== 'play') return;

    const deadline = Date.now() + ROUND_SECONDS * 1000;
    lastSecondTickRef.current = ROUND_SECONDS;

    const timer = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      if (next !== lastSecondTickRef.current) {
        lastSecondTickRef.current = next;
        setSeconds(next);
        if (next > 0 && next <= 5) {
          pourAudio.playTick(next <= 3);
        }
      }
      if (next <= 0) {
        window.clearInterval(timer);
        finishRound();
      }
    }, 120);

    return () => window.clearInterval(timer);
  }, [phase, round, finishRound]);

  // Smooth continuous pouring loop driven by requestAnimationFrame
  useEffect(() => {
    if (phase !== 'play') return;

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (pouringRef.current && flowingRef.current) {
        if (remainingRef.current <= 0 || cupAmountRef.current >= 1000) {
          pouringRef.current = false;
          flowingRef.current = false;
          setPouring(false);
          setStreamFlowing(false);
          pourAudio.stopPour();
          return;
        }
        const delta = Math.min(POUR_RATE_ML_PER_SEC * dt, remainingRef.current, 1000 - cupAmountRef.current);
        remainingRef.current = Math.max(0, remainingRef.current - delta);
        cupAmountRef.current = Math.min(1000, cupAmountRef.current + delta);
        setRemaining(remainingRef.current);
        setCupAmount(cupAmountRef.current);
        pourAudio.updatePourPitch(cupAmountRef.current / 1000);

        if (remainingRef.current <= 0 || cupAmountRef.current >= 1000) {
          pouringRef.current = false;
          flowingRef.current = false;
          setPouring(false);
          setStreamFlowing(false);
          pourAudio.stopPour();
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      pourAudio.stopPour();
    };
  }, [phase]);

  const handleActivePourChange = useCallback((actuallyFlowing: boolean) => {
    flowingRef.current = actuallyFlowing;
    setStreamFlowing(actuallyFlowing);
    if (actuallyFlowing && pouringRef.current) {
      pourAudio.startPour(cupAmountRef.current / 1000);
    } else {
      pourAudio.stopPour();
    }
  }, []);

  const startPour = () => {
    if (phase !== 'play') return;
    if (remainingRef.current <= 0 || cupAmountRef.current >= 1000) return;
    pouringRef.current = true;
    setPouring(true);
  };

  const stopPour = () => {
    if (!pouringRef.current && !flowingRef.current) return;
    pouringRef.current = false;
    flowingRef.current = false;
    setPouring(false);
    setStreamFlowing(false);
    pourAudio.stopPour();
  };

  const discard = () => {
    stopPour();
    if (cupAmountRef.current <= 0) return;
    const reclaimed = cupAmountRef.current;
    remainingRef.current = Math.min(1000, remainingRef.current + reclaimed);
    cupAmountRef.current = 0;
    setRemaining(remainingRef.current);
    setCupAmount(0);
    pourAudio.playDiscard();
  };

  const confirmWater = () => {
    if (phase !== 'play') return;
    pourAudio.playConfirm();
    finishRound();
  };

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      pourAudio.setMuted(next);
      return next;
    });
  };

  useEffect(() => {
    if (phase !== 'reveal') return;
    const timer = window.setTimeout(() => {
      if (round >= TOTAL_ROUNDS) {
        setPhase('final');
      } else {
        setRound((value) => value + 1);
        setSeconds(ROUND_SECONDS);
        cupAmountRef.current = 0;
        setCupAmount(0);
        setRoundStartRemaining(Math.round(remainingRef.current));
        setPhase('play');
      }
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [phase, round]);

  const ranking = useMemo(
    () =>
      players
        .map((player, index) => ({
          ...player,
          wins: wins[index] ?? 0,
          used: Math.round(totalUsed[index] ?? 0),
          left: Math.max(0, 1000 - Math.round(totalUsed[index] ?? 0)),
        }))
        .sort((a, b) => (b.wins !== a.wins ? b.wins - a.wins : b.left - a.left)),
    [players, wins, totalUsed]
  );

  const cupMlDisplay = Math.round(cupAmount);
  const bottleLDisplay = (remaining / 1000).toFixed(2);
  const cupLDisplay = (cupMlDisplay / 1000).toFixed(2);
  const timerColor = seconds <= 5 ? 'text-rose-400' : seconds <= 10 ? 'text-amber-300' : 'text-cyan-300';

  if (phase === 'final') {
    const winner = ranking[0];
    return (
      <main className="relative min-h-screen overflow-hidden bg-[#060b14] text-cyan-50">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(56,189,248,0.2),transparent_42%),radial-gradient(circle_at_15%_85%,rgba(99,102,241,0.16),transparent_40%),linear-gradient(160deg,#0f172a,#060b14)]" />
        <section className="relative z-10 mx-auto max-w-5xl px-5 py-8 text-center">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-cyan-300/80">
            Match Complete • {TOTAL_ROUNDS} / {TOTAL_ROUNDS} Rounds • Room #{roomCode}
          </p>
          <h1 className="mt-4 bg-gradient-to-b from-white via-cyan-100 to-sky-400 bg-clip-text text-6xl font-black uppercase italic text-transparent sm:text-8xl">
            Victory!
          </h1>
          <p className="mt-2 text-lg font-bold text-amber-300">
            Match Winner: <span className="text-white">{winner?.displayName ?? 'Unknown'}</span>
          </p>

          <div className="mt-10 flex flex-wrap items-end justify-center gap-4">
            {[ranking[1], ranking[0], ranking[2]].filter(Boolean).map((player, slot) => {
              const place = slot === 1 ? 1 : slot === 0 ? 2 : 3;
              const styleMap: Record<number, string> = {
                1: 'h-72 border-amber-300/80 bg-gradient-to-b from-amber-400/25 to-slate-950/90 shadow-[0_0_40px_rgba(251,191,36,0.25)]',
                2: 'h-56 border-slate-300/70 bg-gradient-to-b from-slate-300/20 to-slate-950/90',
                3: 'h-48 border-orange-400/70 bg-gradient-to-b from-orange-500/20 to-slate-950/90',
              };
              return (
                <div key={player.id} className={`podium-step flex w-56 flex-col justify-between rounded-t-2xl border p-5 ${styleMap[place]}`}>
                  <div>
                    <p className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-200/80">#{place} Place</p>
                    <p className="mt-2 truncate text-xl font-black text-white">{player.displayName}</p>
                  </div>
                  <div>
                    <p className="text-2xl font-black text-amber-300">{player.wins} {player.wins === 1 ? 'Win' : 'Wins'}</p>
                    <p className="mt-1 font-mono text-xs text-cyan-100/75">
                      Used {(player.used / 1000).toFixed(2)} L • Left {(player.left / 1000).toFixed(2)} L
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {roundHistory.length > 0 && (
            <div className="mx-auto mt-8 max-w-2xl overflow-hidden rounded-xl border border-cyan-300/25 bg-slate-950/70">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-cyan-300/20 bg-slate-900/80 text-xs uppercase tracking-wider text-cyan-200/80">
                  <tr>
                    <th className="px-4 py-2.5">Round</th>
                    <th className="px-4 py-2.5">Winner</th>
                    <th className="px-4 py-2.5 text-right">Winning Pour</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cyan-300/10 font-mono">
                  {roundHistory.map((item) => (
                    <tr key={item.round} className="hover:bg-cyan-400/5">
                      <td className="px-4 py-2 text-cyan-300">R{item.round}</td>
                      <td className="px-4 py-2 font-sans font-semibold text-white">{item.winnerName}</td>
                      <td className="px-4 py-2 text-right text-amber-300">{(item.amount / 1000).toFixed(2)} L</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-8 flex justify-center gap-4">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="cursor-pointer rounded-lg border border-cyan-200/80 bg-cyan-600/90 px-8 py-3 font-black uppercase tracking-wider text-white shadow-[0_0_24px_rgba(34,211,238,0.35)] transition hover:bg-cyan-500"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={() => navigate('/play')}
              className="cursor-pointer rounded-lg border border-rose-400/60 bg-rose-950/70 px-8 py-3 font-black uppercase tracking-wider text-rose-100 transition hover:bg-rose-900/80"
            >
              Return to Lobby
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#060b14] text-cyan-50">
      {/* Subtle layered ambient background */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_-8%,rgba(56,189,248,0.22),transparent_42%),radial-gradient(circle_at_85%_90%,rgba(99,102,241,0.16),transparent_42%),linear-gradient(160deg,#0f172a,#060b14)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(103,232,249,.22)_1px,transparent_1px),linear-gradient(90deg,rgba(103,232,249,.22)_1px,transparent_1px)] [background-size:64px_64px]" />

      {/* Rules Modal */}
      <dialog
        ref={rulesDialogRef}
        onClick={(e) => {
          if (e.target === rulesDialogRef.current) rulesDialogRef.current.close();
        }}
        className="m-auto w-full max-w-md rounded-2xl border border-cyan-300/40 bg-[#0b1322] p-6 text-left text-cyan-50 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-cyan-300/20 pb-3">
          <h2 className="text-lg font-black uppercase tracking-wider text-cyan-200">Game Rules</h2>
          <button
            type="button"
            onClick={() => rulesDialogRef.current?.close()}
            className="cursor-pointer rounded-md px-2 py-1 text-sm text-cyan-300/80 hover:bg-cyan-500/15 hover:text-white"
          >
            ✕
          </button>
        </div>
        <ul className="mt-4 space-y-2.5 text-sm text-cyan-100/90">
          <li>• <strong>{TOTAL_ROUNDS} rounds</strong>, {ROUND_SECONDS} seconds each.</li>
          <li>• You start the match with a single <strong>1.00 L water bottle</strong> (no refills).</li>
          <li>• <strong>Hold POUR</strong> to tilt the bottle and fill your cup.</li>
          <li>• Highest pour in the cup wins the round (+1 point).</li>
          <li>• Press <strong>DISCARD</strong> before confirming to pour water back into your bottle.</li>
          <li>• Tie-breaker: most water remaining in your bottle.</li>
        </ul>
        <button
          type="button"
          onClick={() => rulesDialogRef.current?.close()}
          className="mt-5 w-full cursor-pointer rounded-lg border border-cyan-300/50 bg-cyan-600/80 py-2 text-sm font-bold uppercase tracking-wider text-white hover:bg-cyan-500"
        >
          Got It
        </button>
      </dialog>

      {phase === 'play' ? (
        <section className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-4 sm:px-6">
          {/* Header with fixed non-bouncing timer */}
          <header className="relative flex flex-col items-center justify-center">
            <div className="absolute right-0 top-1 flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                title={muted ? 'Unmute audio' : 'Mute audio'}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="cursor-pointer rounded-lg border border-cyan-300/30 bg-slate-900/75 px-3 py-1.5 text-xs font-bold text-cyan-100 transition hover:border-cyan-300/70 hover:bg-slate-800"
              >
                {muted ? '🔇 Muted' : '🔊 Sound'}
              </button>
              <button
                type="button"
                onClick={() => rulesDialogRef.current?.showModal()}
                className="cursor-pointer rounded-lg border border-cyan-300/30 bg-slate-900/75 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-cyan-100 transition hover:border-cyan-300/70 hover:bg-slate-800"
              >
                Rules
              </button>
            </div>

            <h1 className="bg-gradient-to-b from-white via-cyan-100 to-sky-400 bg-clip-text text-3xl font-black uppercase tracking-wider text-transparent sm:text-5xl">
              Mena Meso
            </h1>

            {/* Fixed-layout timer: only digits animate inside a tabular-nums box */}
            <div className="mt-2 flex items-center gap-4 rounded-full border border-cyan-300/25 bg-slate-950/75 px-5 py-1.5 text-sm font-bold tracking-wider backdrop-blur-md sm:text-base">
              <span className="text-cyan-100">
                ROUND <span className="font-mono tabular-nums text-white">{round}</span> / {TOTAL_ROUNDS}
              </span>
              <span className="h-4 w-px bg-cyan-300/30" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5 text-cyan-200/90">
                <span>TIMER</span>
                <span className={`inline-flex w-[4.4ch] justify-end font-mono text-base font-black tabular-nums sm:text-lg ${timerColor}`}>
                  <span>00:</span>
                  <span key={seconds} className="timer-digit-tick inline-block w-[2ch] text-right">
                    {seconds.toString().padStart(2, '0')}
                  </span>
                </span>
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.22em] text-cyan-300/60">
              Room #{roomCode} • {players.length} Players
            </p>
          </header>

          {/* Main Game Grid */}
          <div className="mt-4 grid flex-1 items-center gap-5 lg:grid-cols-[270px_1fr_270px]">
            {/* Left Panel: Your Bottle & Cup Metrics */}
            <aside className="rounded-2xl border border-cyan-300/30 bg-slate-950/70 p-5 shadow-xl backdrop-blur-md">
              <h2 className="text-center text-xs font-black uppercase tracking-[0.22em] text-cyan-200">
                Your Bottle &amp; Cup
              </h2>

              <div className="mt-4 rounded-xl border border-cyan-300/20 bg-slate-900/60 p-3.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-cyan-200/75">Bottle Left</span>
                  <span className="font-mono text-lg font-black tabular-nums text-cyan-300">{bottleLDisplay} L</span>
                </div>
                <div className="relative mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-800/90 ring-1 ring-cyan-300/20">
                  <div
                    className="gauge-shimmer relative h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-cyan-200 transition-[width] duration-75"
                    style={{ width: `${Math.max(0, Math.min(100, (remaining / 1000) * 100))}%` }}
                  />
                </div>
                <p className="mt-1.5 font-mono text-[11px] text-cyan-200/55">
                  Round start: {(roundStartRemaining / 1000).toFixed(2)} L
                </p>
              </div>

              <div className="mt-3 rounded-xl border border-cyan-300/20 bg-slate-900/60 p-3.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-cyan-200/75">In Cup</span>
                  <span className="font-mono text-lg font-black tabular-nums text-amber-300">{cupLDisplay} L</span>
                </div>
                <div className="relative mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-800/90 ring-1 ring-amber-300/20">
                  <div
                    className="gauge-shimmer relative h-full rounded-full bg-gradient-to-r from-cyan-500 via-sky-300 to-amber-300 transition-[width] duration-75"
                    style={{ width: `${Math.max(0, Math.min(100, (cupAmount / 1000) * 100))}%` }}
                  />
                </div>
                <p className="mt-1.5 font-mono text-[11px] text-cyan-200/55">
                  {cupMlDisplay} ml poured
                </p>
              </div>

              <p className="mt-4 text-center text-xs leading-relaxed text-cyan-200/70">
                Hold <span className="font-bold text-white">POUR</span> (or <kbd className="rounded border border-cyan-300/30 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px]">Space</kbd>) to tilt &amp; fill your cup.
              </p>
            </aside>

            {/* Center: Realistic 3D Bottle, Cup & Pouring Animation */}
            <div className="relative flex flex-col items-center">
              <div className="relative w-full overflow-hidden rounded-2xl border border-cyan-300/25 bg-[radial-gradient(circle_at_50%_75%,rgba(14,116,144,0.2),rgba(2,6,23,0.75)_70%)] shadow-[inset_0_0_60px_rgba(6,182,212,0.08)]">
                <PourStage
                  remaining={remaining}
                  cupAmount={cupAmount}
                  pouring={pouring}
                  onActivePourChange={handleActivePourChange}
                />

                {/* Subtle status pill */}
                <div className="pointer-events-none absolute left-4 top-3 flex items-center gap-2 rounded-full border border-cyan-300/25 bg-slate-950/70 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-200/90 backdrop-blur-sm">
                  <span className={`h-2 w-2 rounded-full ${streamFlowing ? 'bg-cyan-300 shadow-[0_0_8px_#67e8f9]' : 'bg-slate-500'}`} />
                  {remaining <= 0 ? 'Bottle Empty' : streamFlowing ? 'Pouring…' : pouring ? 'Tilting…' : 'Ready to Pour'}
                </div>
              </div>

              {/* Action Controls */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={remaining <= 0 || cupAmount >= 1000}
                  onPointerDown={startPour}
                  onPointerUp={stopPour}
                  onPointerCancel={stopPour}
                  onPointerLeave={stopPour}
                  onKeyDown={(event) => {
                    if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) startPour();
                  }}
                  onKeyUp={(event) => {
                    if (event.key === ' ' || event.key === 'Enter') stopPour();
                  }}
                  className="cursor-pointer select-none touch-none rounded-xl border border-cyan-200/80 bg-gradient-to-b from-cyan-500 to-sky-700 px-9 py-3 text-sm font-black uppercase tracking-widest text-white shadow-[0_0_24px_rgba(34,211,238,0.45)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
                >
                  {pouring ? 'Pouring…' : 'Hold to Pour'}
                </button>
                <button
                  type="button"
                  disabled={cupAmount <= 0}
                  onClick={discard}
                  className="cursor-pointer rounded-xl border border-rose-400/60 bg-rose-950/75 px-6 py-3 text-sm font-black uppercase tracking-wider text-rose-100 transition hover:bg-rose-900/80 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={confirmWater}
                  className="cursor-pointer rounded-xl border border-emerald-300/70 bg-gradient-to-b from-teal-500 to-cyan-800 px-8 py-3 text-sm font-black uppercase tracking-wider text-white shadow-[0_0_20px_rgba(45,212,191,0.3)] transition hover:brightness-110 active:scale-[0.98]"
                >
                  Confirm Water
                </button>
              </div>
            </div>

            {/* Right Panel: Active Sorcerers */}
            <aside className="rounded-2xl border border-cyan-300/30 bg-slate-950/70 p-4 shadow-xl backdrop-blur-md">
              <h2 className="mb-3 text-center text-xs font-black uppercase tracking-[0.22em] text-cyan-200">
                Active Sorcerers
              </h2>
              <div className="space-y-2.5">
                {players.map((player, index) => {
                  const isYou = index === 0;
                  const status = isYou ? (streamFlowing ? 'POURING…' : pouring ? 'TILTING…' : 'DECIDING') : 'READY ✓';
                  return (
                    <div
                      key={player.id}
                      className={`flex items-center gap-3 rounded-xl border p-2.5 transition ${
                        isYou
                          ? 'border-cyan-300/75 bg-cyan-950/50 shadow-[0_0_14px_rgba(56,189,248,0.18)]'
                          : 'border-cyan-300/20 bg-slate-900/55'
                      }`}
                    >
                      <img
                        src={`/Profiles/char${(index % 18) + 1}.webp`}
                        alt=""
                        className="character-idle h-11 w-11 rounded-lg object-cover ring-1 ring-cyan-200/30"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-white">
                          {player.displayName} {isYou && <span className="text-[10px] font-mono text-cyan-300">(YOU)</span>}
                        </p>
                        <p className={`text-[11px] font-bold tracking-wider ${isYou && pouring ? 'text-cyan-300' : isYou ? 'text-amber-300' : 'text-emerald-300'}`}>
                          {status}
                        </p>
                        <div className="mt-1 flex gap-1" aria-label={`${wins[index] ?? 0} round wins`}>
                          {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => (
                            <span
                              key={i}
                              className={`h-1.5 w-3.5 rounded-sm ${i < (wins[index] ?? 0) ? 'bg-amber-300 shadow-[0_0_6px_rgba(252,211,77,0.7)]' : 'bg-slate-700/80'}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>
          </div>
        </section>
      ) : (
        <section className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col items-center justify-center px-5 py-8 text-center">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-cyan-300/80">
            Round {round} Resolved • Results
          </p>
          <h2 className="mt-2 bg-gradient-to-b from-white via-cyan-100 to-sky-400 bg-clip-text text-5xl font-black uppercase italic text-transparent sm:text-6xl">
            Round {round} Results
          </h2>
          <p className="mt-3 rounded-full border border-amber-300/60 bg-amber-300/15 px-5 py-1.5 text-sm font-black uppercase tracking-wider text-amber-200">
            Round Winner: {players[roundWinner]?.displayName ?? 'Tie'}
          </p>

          <div className="mt-10 flex flex-wrap items-end justify-center gap-4 sm:gap-7">
            {(roundAmounts.length ? roundAmounts : [cupMlDisplay, ...opponents]).map((amount, index) => {
              const isWinner = index === roundWinner;
              return (
                <div
                  key={players[index]?.id ?? index}
                  className={`flex flex-col items-center rounded-2xl border p-4 backdrop-blur-md transition ${
                    isWinner
                      ? 'cup-winner-glow border-amber-300/80 bg-amber-500/10 shadow-[0_0_32px_rgba(250,204,21,0.25)]'
                      : 'border-cyan-300/25 bg-slate-950/65'
                  }`}
                >
                  <div className="mb-2 flex items-center gap-2">
                    <span className={`grid h-7 w-7 place-items-center rounded-full font-mono text-xs font-black ${isWinner ? 'bg-amber-300 text-slate-950' : 'border border-cyan-300/40 bg-slate-900 text-cyan-200'}`}>
                      {index + 1}
                    </span>
                    <span className="max-w-[110px] truncate text-sm font-bold text-white">
                      {players[index]?.displayName}
                    </span>
                  </div>
                  <ResultCup amount={amount} winner={isWinner} />
                  <p className={`mt-2 font-mono text-xl font-black tabular-nums ${isWinner ? 'text-amber-300' : 'text-cyan-200'}`}>
                    {(amount / 1000).toFixed(2)} L
                  </p>
                  <p className="font-mono text-[11px] text-cyan-100/60">
                    {amount} ml • {wins[index] ?? 0} {(wins[index] ?? 0) === 1 ? 'win' : 'wins'}
                  </p>
                </div>
              );
            })}
          </div>

          <p className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-cyan-200/75">
            {round >= TOTAL_ROUNDS ? 'Calculating final match results…' : `Preparing Round ${round + 1}…`}
          </p>
        </section>
      )}
    </main>
  );
}
