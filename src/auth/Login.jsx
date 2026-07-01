import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'

export function Login({ onLogin, usuarios = [], areas = [] }) {
  const [showPassword, setShowPassword] = useState(false)
  const [showRecovery, setShowRecovery] = useState(false)
  const [loginError, setLoginError] = useState('')

  const { register, handleSubmit, formState: { errors } } = useForm()

  const onSubmit = (data) => {
    const emailLower = data.email.toLowerCase().trim()

    // 1. Soporte de Respaldo para el Super Administrador
    if (emailLower === 'admin@uniformespro.com' && data.password === '12345a') {
      setLoginError('')
      onLogin('admin', null)
      return
    }

    // 2. Validación dinámica sobre los usuarios creados en PouchDB
    const match = usuarios.find(u => u.email.toLowerCase().trim() === emailLower)
    
    if (!match || match.password !== data.password) {
      setLoginError('Correo o contraseña incorrectos.')
      return
    }

    if (match.estado === 'inactivo') {
      setLoginError('Este usuario ha sido desactivado por el administrador.')
      return
    }

    // 3. Deducción automática de Rol de acuerdo a las especificaciones de tu Área
    const areaAsignada = areas.find(a => a.id === match.areaId)
    const nombreArea = areaAsignada ? areaAsignada.nombre : ''

    let role = 'empleado'
    
    if (nombreArea === 'Gestion de Ordenes') {
      role = 'gestor'
    } else if (!match.areaId) {
      role = 'admin' // Si el admin lo crea sin área explícita, es otro administrador
    }

    setLoginError('')
    onLogin(role, nombreArea)
  }

  const handleRecoverySubmit = (e) => {
    e.preventDefault()
    setShowRecovery(false)
  }

  if (showRecovery) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-card border border-border rounded-lg p-8 shadow-lg">
            <div className="text-center mb-8">
              <h1 className="mb-2">Recuperar Contraseña</h1>
              <p className="text-muted-foreground">
                Ingresa tu correo electrónico y te enviaremos las instrucciones
              </p>
            </div>
            <form onSubmit={handleRecoverySubmit} className="space-y-6">
              <div>
                <label htmlFor="recovery-email" className="block mb-2">Correo Electrónico</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input id="recovery-email" required type="email" placeholder="tu@email.com" className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border bg-input-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowRecovery(false)} className="flex-1 bg-secondary text-secondary-foreground py-2.5 rounded-lg hover:opacity-90 transition-opacity">Cancelar</button>
                <button type="submit" className="flex-1 bg-primary text-primary-foreground py-2.5 rounded-lg hover:opacity-90 transition-opacity">Enviar</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-card border border-border rounded-lg p-8 shadow-lg">
          <div className="text-center mb-8">
            <h1 className="mb-2">UniformPro Manager</h1>
            <p className="text-muted-foreground">Inicia sesión para acceder al panel de control</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label htmlFor="email" className="block mb-2">Correo Electrónico</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  id="email"
                  {...register('email', { 
                    required: 'El correo es requerido',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Correo inválido' }
                  })}
                  type="email"
                  placeholder="tu@email.com"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-lg border bg-input-background text-sm focus:outline-none focus:ring-2 focus:ring-ring ${errors.email ? 'border-destructive' : 'border-border'}`}
                />
              </div>
              {errors.email && <p className="text-destructive text-sm mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block mb-2">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  id="password"
                  {...register('password', { required: 'La contraseña es requerida' })}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className={`w-full pl-10 pr-12 py-2.5 rounded-lg border bg-input-background text-sm focus:outline-none focus:ring-2 focus:ring-ring ${errors.password ? 'border-destructive' : 'border-border'}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && <p className="text-destructive text-sm mt-1">{errors.password.message}</p>}
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded border-border bg-input-background" />
                <span className="text-sm">Recordarme</span>
              </label>
              <button type="button" onClick={() => setShowRecovery(true)} className="text-sm text-primary hover:underline">
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            {loginError && <p className="text-destructive text-sm text-center -mt-2">{loginError}</p>}

            <button type="submit" className="w-full bg-primary text-primary-foreground py-2.5 rounded-lg hover:opacity-90 transition-opacity">
              Iniciar Sesión
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            <p>© 2026 UniformesPro. Todos los derechos reservados.</p>
          </div>
        </div>
      </div>
    </div>
  )
}  