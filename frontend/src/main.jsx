import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// BrowserRouter permite que la página tenga "direcciones" (rutas) distintas
import { BrowserRouter } from 'react-router-dom'

// Primero las variables (colores) y luego los estilos que las usan
import './styles/variables.css'
import './styles/global.css'
import './styles/fase2.css'
import './styles/fase3.css'

import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)