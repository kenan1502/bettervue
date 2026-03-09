import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import BetterVue from './BetterVue'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BetterVue />
  </StrictMode>,
)
