
export function Button( {onClick,name}) {

    return (
        <button
            type="button"
            onClick={onClick}
            className="rounded-full border border-amber-200/70 bg-amber-300 px-10 py-3 text-lg font-bold uppercase tracking-[0.2em] text-sky-950 shadow-[0_10px_30px_rgba(251,191,36,0.35)] transition duration-300 hover:-translate-y-1 hover:bg-amber-200 hover:shadow-[0_14px_38px_rgba(251,191,36,0.45)] active:translate-y-0 focus:outline-none focus:ring-4 focus:ring-amber-200/50"
        >
            {name}
        </button>
    )
}