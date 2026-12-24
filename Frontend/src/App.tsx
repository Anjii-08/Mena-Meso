import './App.css'

import {Routes,Route} from 'react-router-dom'
import { Home } from './pages/Home'
import { Lobby } from './pages/Lobby'
import { Game } from './pages/Game'

function App() {

  return (
      <div className="w-full h-screen ">
        
        <Routes>
          <Route path='/' element={<Home/>}/>
          <Route path='/play' element={<Lobby/>}/>
          <Route path='/game' element={<Game/>}/>
        </Routes>
      </div>

  )
}

export default App
