import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/tokens.css'
import { Tasks } from './Tasks'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Tasks />
  </StrictMode>,
)
