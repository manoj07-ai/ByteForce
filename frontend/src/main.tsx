import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { loadEducation } from './data/education'
import App from './App.tsx'

const root = createRoot(document.getElementById('root')!)
root.render(<p className="p-8">Loading synthetic school results…</p>)
loadEducation().then(() => root.render(
  <StrictMode>
    <App />
  </StrictMode>,
)).catch(() => root.render(<p className="p-8">Cannot load the results. Start the ByteForce API and reload.</p>))
