import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// 鎖住縮放：iPhone 的 Safari 會忽略 viewport 的 user-scalable=no，兩指縮放要另外擋。
document.addEventListener('gesturestart', (event) => event.preventDefault())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
