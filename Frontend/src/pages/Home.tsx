
import {Button} from '../components/Button'
import { useNavigate } from 'react-router-dom';

export function Home() {

    const navigate = useNavigate();
    function handleClick(){
        navigate('/play');
    }

    return (
        <div className="w-full h-screen
        text-white  flex justify-center items-center">
            <div className="bg-red-300 w-1/2 h-1/2 flex-col flex justify-center items-center">
                    <div className="">
                        Mena Meso!
                    </div>
                    <div className="">
                        Welcome
                    </div>
                <div className="">
                    <Button onClick={handleClick} name="start"/>
                </div>
            </div>
        </div>
    )

}