

export function Button( {onClick,name}) {

    return (
        <div >
            <button 
                onClick={onClick}
                className="bg-blue-500 text-3xl hover:cursor-pointer hover:bg-blue-700 clicked:bg-green-500 clicked:text-4xl">
                {name}
            </button>
        </div>
    )
}