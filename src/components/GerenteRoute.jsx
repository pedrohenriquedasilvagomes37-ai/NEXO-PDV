import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const GerenteRoute = ({ children }) => {
  const { user, isGerente, loading } = useAuth()

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner"></div>
        <p>Carregando...</p>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" />
  if (!isGerente) return <Navigate to="/pdv" />

  return children
}

export default GerenteRoute