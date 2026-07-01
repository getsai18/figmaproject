import { useEffect, useState } from 'react'
import './index.css'
import RootApp from './RootApp.jsx'
import { migrateFromLocalStorage } from './storage'
import { initPrendasCache, seedDefaultCatalogs } from '../data/catalogos.js'

export default function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    migrateFromLocalStorage()
      .then(() => seedDefaultCatalogs())
      .then(() => initPrendasCache())
      .catch(console.warn)
      .then(() => setReady(true))
  }, [])

  if (!ready) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-muted-foreground">Cargando...</span>
        </div>
      </div>
    )
  }

  return <RootApp />
}
