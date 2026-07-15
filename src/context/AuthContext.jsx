import { createContext, useState, useContext, useEffect } from 'react'
import { authAPI } from '../services/api'

const AuthContext = createContext()

const normalizarCargo = (cargo) => {
  const c = String(cargo || '').toLowerCase()
  if (c === 'admin' || c === 'dono') return 'admin'
  if (c === 'gerente') return 'gerente'
  return 'vendedor'
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('nexo_token')
    const savedUser = localStorage.getItem('nexo_user')
    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser))
      } catch (e) {
        localStorage.removeItem('nexo_token')
        localStorage.removeItem('nexo_user')
      }
    }
    setLoading(false)
  }, [])

  const login = async (email, senha) => {
    const result = await authAPI.login({ email, senha })
    if (!result.sucesso) {
      const error = new Error(result.message)
      error.planoInativo = result.planoInativo || false
      throw error
    }

    result.usuario.cargo = normalizarCargo(result.usuario.cargo)

    localStorage.setItem('nexo_token', result.token)
    localStorage.setItem('nexo_user', JSON.stringify(result.usuario))
    setUser(result.usuario)
    return result.usuario
  }

  const registro = async (dados) => {
    const result = await authAPI.registroAdmin(dados)
    if (!result.sucesso) throw new Error(result.message)

    result.usuario.cargo = normalizarCargo(result.usuario.cargo)

    localStorage.setItem('nexo_token', result.token)
    localStorage.setItem('nexo_user', JSON.stringify(result.usuario))
    setUser(result.usuario)
    return result.usuario
  }

  const logout = () => {
    localStorage.removeItem('nexo_token')
    localStorage.removeItem('nexo_user')
    setUser(null)
  }

  const atualizarUser = (novosDados) => {
    const updated = { ...user, ...novosDados }
    localStorage.setItem('nexo_user', JSON.stringify(updated))
    setUser(updated)
  }

  const isAdmin = user?.cargo === 'admin'
  const isGerente = user?.cargo === 'gerente' || user?.cargo === 'admin'
  const isVendedor = !!user

  return (
    <AuthContext.Provider value={{
      user,
      login,
      registro,
      logout,
      atualizarUser,
      loading,
      isAdmin,
      isGerente,
      isVendedor
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)