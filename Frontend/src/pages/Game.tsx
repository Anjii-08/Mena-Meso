import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const TOTAL_ROUNDS = 5
const MAX_WATER = 1000

const makeCode = () => Math.random().toString(36).slice(2, 6).toUpperCase()

export function Game() {
    const navigate = useNavigate()
    const [screen, setScreen] = useState<'lobby' | 'waiting' | 'play' | 'confirmed' | 'result' | 'final'>('lobby')
    const [joinMode, setJoinMode] = useState(false)
    const [room, setRoom] = useState('')
    const [codeInput, setCodeInput] = useState('')
    const [round, setRound] = useState(1)
    const [seconds, setSeconds] = useState(30)
    const [bottle, setBottle] = useState(MAX_WATER)
    const [cup, setCup] = useState(0)
    const [opponentCup, setOpponentCup] = useState(0)
    const [pouring, setPouring] = useState(false)
    const [myWins, setMyWins] = useState(0)
    const [opponentWins, setOpponentWins] = useState(0)

    useEffect(() => {
        if (screen !== 'play') return
        const id = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000)
        return () => window.clearInterval(id)
    }, [screen, round])

    useEffect(() => {
        if (!pouring || screen !== 'play' || bottle === 0) return
        const id = window.setInterval(() => {
            setBottle((value) => Math.max(0, value - 8))
            setCup((value) => Math.min(MAX_WATER, value + 8))
        }, 65)
        return () => window.clearInterval(id)
    }, [pouring, screen, bottle])

    useEffect(() => {
        if (seconds === 0 && screen === 'play') confirm()
    }, [seconds, screen])

    function beginRound() {
        setCup(0)
        setOpponentCup(0)
        setSeconds(30)
        setScreen('play')
    }

    function createRoom() {
        setRoom(makeCode())
        setScreen('waiting')
    }

    function joinRoom() {
        if (codeInput.length < 4) return
        setRoom(codeInput.toUpperCase())
        beginRound()
    }

    function confirm() {
        if (screen !== 'play') return
        setPouring(false)
        setScreen('confirmed')
        window.setTimeout(() => {
            setOpponentCup(Math.round(250 + Math.random() * 650))
            setScreen('result')
        }, 1400)
    }

    function nextRound() {
        const win = cup > opponentCup
        const draw = cup === opponentCup
        const nextMine = myWins + Number(win)
        const nextOpponent = opponentWins + Number(!win && !draw)
        setMyWins(nextMine)
        setOpponentWins(nextOpponent)
        if (round === TOTAL_ROUNDS) {
            setScreen('final')
            return
        }
        setRound((value) => value + 1)
        beginRound()
    }

    const waterHeight = `${Math.max(5, cup * 0.072)}%`
    const wonRound = cup > opponentCup
    const drawRound = cup === opponentCup

    return <main className="relative min-h-dvh overflow-hidden bg-[linear-gradient(180deg,#65d7ec_0%,#a4e8ee_32%,#18a6cf_33%,#0579b9_100%)] px-[clamp(1rem,4vw,4rem)] py-[clamp(1rem,3vw,2rem)] text-white">
        <div className="pointer-events-none absolute inset-x-0 top-[31%] h-[38%] border-y-[clamp(.35rem,1.1vw,.8rem)] border-[#b9f5ff]/70 bg-[#168fca]/75 shadow-[inset_0_12px_25px_rgba(208,255,255,.65),inset_0_-18px_25px_rgba(0,69,136,.3)]" />
        <header className="relative z-10 mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="hidden sm:block"><p className="text-xs font-black tracking-[.16em] text-[#07547f]">YOU</p><p className="font-black text-[#fbd150]">WINS: {myWins}</p></div>
            <div className="rounded-[1.75rem] border-4 border-[#09699b] bg-gradient-to-b from-[#67ddf3] to-[#168bc5] px-[clamp(1rem,4vw,3.5rem)] py-3 text-center shadow-[inset_0_2px_0_#cfffff,0_5px_0_#07557e]"><p className="text-[clamp(1.2rem,4vw,2.6rem)] font-black italic [text-shadow:0_3px_0_#07547e]">MENA <span className="text-[#ffca4f]">MESO!</span></p>{room && <p className="mt-1 text-[10px] font-black tracking-[.2em]">ROOM {room}</p>}</div>
            <div className="hidden text-right sm:block"><p className="text-xs font-black tracking-[.16em] text-[#07547f]">OPPONENT</p><p className="font-black text-[#fbd150]">WINS: {opponentWins}</p></div>
        </header>
        <section className="relative z-10 mx-auto flex max-w-4xl flex-col items-center pt-[clamp(1rem,3vh,2.5rem)]">
            <div className="flex gap-2">{Array.from({ length: TOTAL_ROUNDS }, (_, index) => <span key={index} className={`grid size-8 place-items-center rounded-full border-2 text-xs font-black ${index + 1 === round ? 'border-white bg-[#188dc5]' : 'border-[#2979a0] bg-[#68bdd6]'}`}>R{index + 1}</span>)}</div>
            <div className="mt-3 rounded-xl border-4 border-[#075985] bg-[#0b6295] px-5 py-1 text-[clamp(1.3rem,4vw,2.4rem)] font-black tabular-nums shadow-[0_4px_0_#03456b]">0:{seconds.toString().padStart(2, '0')}</div>
            <p className="mt-2 text-xs font-black tracking-[.2em] text-[#07547f]">ROUND {round} OF 5 · {myWins} : {opponentWins}</p>
            <div className="relative mt-[clamp(1rem,4vh,3rem)] grid w-full max-w-3xl grid-cols-2 items-end gap-[clamp(1rem,7vw,7rem)]">
                <div className={`relative mx-auto h-[clamp(9rem,28vw,16rem)] w-[clamp(4.5rem,15vw,8rem)] origin-bottom transition-transform duration-500 ${pouring ? '-rotate-[58deg]' : '-rotate-[18deg]'}`}><div className="absolute inset-x-[12%] bottom-[6%] h-[78%] rounded-[35%_35%_24%_24%] border-4 border-[#d2faff] bg-[#7ce6f3]/40" /><div className="absolute left-[33%] top-[4%] h-[22%] w-[34%] rounded-t-lg border-x-4 border-t-4 border-[#d2faff]" /><div className="absolute left-[26%] top-0 h-[11%] w-[48%] rounded-md border-4 border-[#075f93] bg-[#1a83bb]" /><div className="absolute inset-x-[17%] bottom-[10%] rounded-b-[20%] bg-[#168ed1]/75 transition-[height] duration-100" style={{ height: `${bottle * .072}%` }} />{pouring && <div className="absolute -right-[35%] top-[17%] h-[clamp(5rem,14vw,9rem)] w-2 origin-top rotate-[58deg] rounded-full bg-[#a4f8ff] shadow-[0_0_12px_#c9ffff]" />}</div>
                <div className="relative mx-auto h-[clamp(10rem,29vw,17rem)] w-[clamp(5rem,17vw,9rem)]"><div className="absolute inset-x-[8%] bottom-0 h-[88%] rounded-b-[24%] border-x-4 border-b-4 border-[#d9fbff] bg-[#d5f9ff]/25 shadow-[inset_10px_0_13px_rgba(255,255,255,.6)]" /><div className="absolute left-[20%] right-[20%] bottom-[8%] rounded-b-[18%] bg-[#168fd0]/75 transition-[height] duration-150" style={{ height: waterHeight }} /><div className="absolute -right-[32%] top-[28%] size-[43%] rounded-full border-4 border-[#d9fbff] border-l-0" /><div className="absolute inset-x-[4%] top-[7%] h-[7%] rounded-full border-4 border-[#d9fbff]" /></div>
            </div>
            <div className="mt-3 flex w-full max-w-xl justify-between text-sm font-black text-[#07547f]"><span>BOTTLE · {Math.round(bottle)} ml</span><span>YOUR CUP · {Math.round(cup)} ml</span></div>
            {screen === 'play' && <div className="mt-5 flex flex-wrap justify-center gap-3"><button onPointerDown={() => setPouring(true)} onPointerUp={() => setPouring(false)} onPointerLeave={() => setPouring(false)} className="rounded-full bg-gradient-to-b from-[#88ec76] to-[#22a842] px-7 py-4 text-lg font-black shadow-[inset_0_0_0_3px_#dcffbd,inset_0_-5px_0_#137a37,0_5px_0_#096c5a]">HOLD TO POUR</button><button onClick={() => { setCup(0); setBottle(MAX_WATER) }} className="rounded-full border-2 border-[#a9effa] bg-[#0a72a9] px-5 py-3 text-sm font-black">DISCARD</button><button disabled={!cup} onClick={confirm} className="rounded-full border-2 border-[#b8f5ff] bg-[#168ed0] px-5 py-3 text-sm font-black disabled:opacity-50">✓ CONFIRM</button></div>}
            {screen === 'confirmed' && <Panel title="POUR CONFIRMED" text="Waiting for your opponent to confirm…" />}
            {screen === 'result' && <Result won={wonRound} draw={drawRound} cup={cup} opponent={opponentCup} onContinue={nextRound} />}
            {screen === 'final' && <Final won={myWins > opponentWins} score={`${myWins} - ${opponentWins}`} onAgain={() => { setRound(1); setMyWins(0); setOpponentWins(0); beginRound() }} onExit={() => navigate('/')} />}
        </section>
        {screen === 'lobby' && <Lobby joinMode={joinMode} code={codeInput} setJoinMode={setJoinMode} setCode={setCodeInput} onCreate={createRoom} onJoin={joinRoom} />}
        {screen === 'waiting' && <Waiting code={room} onDemo={beginRound} onBack={() => setScreen('lobby')} />}
    </main>
}

function Panel({ title, text }: { title: string; text: string }) { return <div className="mt-6 rounded-2xl border-2 border-white/70 bg-[#086da2]/80 px-7 py-4 text-center shadow-lg"><p className="text-lg font-black">{title}</p><p className="mt-1 text-sm">{text}</p><span className="mx-auto mt-3 block size-5 animate-spin rounded-full border-2 border-white border-r-transparent" /></div> }

function Lobby({ joinMode, code, setJoinMode, setCode, onCreate, onJoin }: { joinMode: boolean; code: string; setJoinMode: (value: boolean) => void; setCode: (value: string) => void; onCreate: () => void; onJoin: () => void }) { return <div className="absolute inset-0 z-20 grid place-items-center bg-[#023f65]/55 p-5 backdrop-blur-sm"><div className="w-full max-w-md rounded-[2rem] border-4 border-[#a8f3ff] bg-gradient-to-b from-[#249fd2] to-[#08699f] p-6 text-center shadow-2xl"><p className="text-3xl font-black italic">MENA <span className="text-[#ffca4f]">MESO!</span></p><p className="mt-2 text-sm font-bold">Play a five-round water-pouring match.</p><div className="mt-6 grid grid-cols-2 rounded-xl bg-[#055982] p-1 text-sm font-black"><button onClick={() => setJoinMode(false)} className={`rounded-lg py-3 ${!joinMode ? 'bg-[#75dded] text-[#07547f]' : ''}`}>CREATE ROOM</button><button onClick={() => setJoinMode(true)} className={`rounded-lg py-3 ${joinMode ? 'bg-[#75dded] text-[#07547f]' : ''}`}>JOIN ROOM</button></div>{joinMode ? <><input value={code} maxLength={6} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="ENTER ROOM CODE" className="mt-6 w-full rounded-xl border-2 border-[#aaf5ff] bg-white/15 px-4 py-4 text-center font-black tracking-[.25em] outline-none placeholder:text-white/65" /><button onClick={onJoin} className="mt-3 w-full rounded-xl bg-[#75dded] py-4 font-black text-[#07547f]">JOIN MATCH</button></> : <button onClick={onCreate} className="mt-6 w-full rounded-xl bg-gradient-to-b from-[#8deb73] to-[#22a842] py-4 text-lg font-black">CREATE MATCH</button>}</div></div> }

function Waiting({ code, onDemo, onBack }: { code: string; onDemo: () => void; onBack: () => void }) { return <div className="absolute inset-0 z-20 grid place-items-center bg-[#023f65]/55 p-5 backdrop-blur-sm"><div className="w-full max-w-md rounded-[2rem] border-4 border-[#a8f3ff] bg-gradient-to-b from-[#249fd2] to-[#08699f] p-7 text-center shadow-2xl"><p className="text-sm font-black tracking-[.2em]">YOUR ROOM CODE</p><p className="mt-3 rounded-2xl bg-[#034f78] py-4 text-4xl font-black tracking-[.22em]">{code}</p><p className="mt-6 text-lg font-black">Waiting for an opponent…</p><span className="mx-auto mt-4 block size-8 animate-spin rounded-full border-4 border-white border-r-transparent" /><p className="mt-5 text-xs text-white/80">Share this code to invite another player.</p><button onClick={onDemo} className="mt-6 w-full rounded-xl bg-[#75dded] py-3 text-sm font-black text-[#07547f]">START LOCAL DEMO</button><button onClick={onBack} className="mt-3 text-xs font-bold underline">BACK</button></div></div> }

function Result({ won, draw, cup, opponent, onContinue }: { won: boolean; draw: boolean; cup: number; opponent: number; onContinue: () => void }) { const title = draw ? 'ROUND DRAW!' : won ? 'YOU WIN THE ROUND!' : 'OPPONENT WINS THE ROUND'; return <div className="mt-6 w-full max-w-md overflow-hidden rounded-[1.75rem] border-4 border-white/70 bg-[#086ca2]/90 text-center shadow-2xl"><div className={`p-6 ${won ? 'bg-[#2bb45a]' : draw ? 'bg-[#217ca5]' : 'bg-[#276887]'}`}><p className="text-2xl font-black">{title}</p><p className="mt-2 text-xl">{won ? '✦ ✦ ✦' : 'Keep the tide turning!'}</p></div><div className="grid grid-cols-2 gap-3 p-5"><div>YOUR CUP<p className="text-2xl font-black">{Math.round(cup)} ml</p></div><div>OPPONENT CUP<p className="text-2xl font-black">{Math.round(opponent)} ml</p></div></div><button onClick={onContinue} className="mb-5 rounded-full bg-[#ffca4f] px-7 py-3 font-black text-[#07547f]">NEXT ROUND →</button></div> }

function Final({ won, score, onAgain, onExit }: { won: boolean; score: string; onAgain: () => void; onExit: () => void }) { return <div className="mt-6 w-full max-w-md rounded-[1.75rem] border-4 border-white/70 bg-[#086ca2]/95 p-7 text-center shadow-2xl"><p className="text-4xl">{won ? '🏆' : '🌊'}</p><p className="mt-3 text-3xl font-black">{won ? 'YOU ARE THE CHAMPION!' : 'GOOD GAME!'}</p><p className="mt-2 text-sm">FINAL SCORE</p><p className="text-4xl font-black text-[#ffcf4d]">{score}</p><p className="mt-4 text-sm">{won ? 'Five rounds. One brilliant pourer.' : 'Your opponent took the match. Try another round!'}</p><div className="mt-6 flex justify-center gap-3"><button onClick={onAgain} className="rounded-full bg-[#75dded] px-5 py-3 text-sm font-black text-[#07547f]">PLAY AGAIN</button><button onClick={onExit} className="rounded-full border-2 border-white px-5 py-3 text-sm font-black">HOME</button></div></div> }
