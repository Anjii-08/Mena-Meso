import './App.css'

import {Routes,Route} from 'react-router-dom'
import { Home } from './pages/Home'
import {Game } from "./pages/Game"

function App() {

  return (
      <div className="w-full h-screen ">
        
        <Routes>
          <Route path='/' element={<Home/>}/>
          <Route path='/play' element={<Game/>}/>
        </Routes>
      </div>

  )
}

export default App
