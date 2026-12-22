import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import {BrowserRouter} from "react-router"
import {Toaster} from "react-hot-toast"
import AuthProvider from './context/AuthProvider.jsx'

// apply the saved theme before the first render to avoid a flash
document.documentElement.dataset.theme = localStorage.getItem("theme") || "lemonade"

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
    <AuthProvider>
    <App />
    <Toaster/>
    </AuthProvider>
    </BrowserRouter>
    
  </StrictMode>,
)
