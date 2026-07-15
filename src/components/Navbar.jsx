import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useState } from 'react'

const Navbar = () => {
  const { user, logout, isAdmin, isGerente } = useAuth()
  const { darkMode, toggleDarkMode } = useTheme()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
    setMenuOpen(false)
  }

  return (
    <nav style={{
      background: 'linear-gradient(135deg, #6C5CE7, #5A4BD1)',
      color: '#fff',
      padding: '1rem 2rem',
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <div style={{
        maxWidth: '1400px',
        margin: '0 auto',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <Link to="/" style={{
          color: '#fff',
          textDecoration: 'none',
          fontSize: '1.5rem',
          fontWeight: 'bold',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          🛒 NexoPDV
        </Link>

        <div style={{ display: 'flex', gap: '1.2rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {user ? (
            <>
              <Link to="/pdv" style={linkStyle}>🛒 PDV</Link>

              {isGerente && (
                <>
                  <Link to="/produtos" style={linkStyle}>📦 Produtos</Link>
                  <Link to="/estoque" style={linkStyle}>📊 Estoque</Link>
                  <Link to="/dashboard" style={linkStyle}>📈 Dashboard</Link>
                  <Link to="/funcionarios" style={linkStyle}>👥 Funcionários</Link>
                </>
              )}

              <Link to="/vendas" style={linkStyle}>💰 Vendas</Link>
              <Link to="/caixa" style={linkStyle}>💵 Caixa</Link>

              {isAdmin && (
  <>
    <Link to="/configuracoes" style={linkStyle}>⚙️ Config</Link>
    <Link to="/planos" style={linkStyle}>💎 Planos</Link>
  </>
)}

              <span style={{ color: '#fff', fontSize: '0.9rem', opacity: 0.9 }}>
                👤 {user.nome?.split(' ')[0] || 'Usuário'}
              </span>

              <button onClick={toggleDarkMode} style={iconBtnStyle} title="Mudar tema">
                {darkMode ? '☀️' : '🌙'}
              </button>

              <button onClick={handleLogout} style={btnStyle}>
                Sair
              </button>
            </>
          ) : (
            <>
              <Link to="/planos" style={linkStyle}>💎 Planos</Link>
              <Link to="/login" style={linkStyle}>Login</Link>

              <button onClick={toggleDarkMode} style={iconBtnStyle} title="Mudar tema">
                {darkMode ? '☀️' : '🌙'}
              </button>

              <Link to="/cadastro" style={{
                ...linkStyle,
                background: '#fff',
                color: '#6C5CE7',
                padding: '8px 18px',
                borderRadius: '20px',
                fontWeight: 'bold'
              }}>
                Cadastrar
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}

const linkStyle = {
  color: '#fff',
  textDecoration: 'none',
  fontSize: '0.95rem',
  transition: 'opacity 0.3s'
}

const btnStyle = {
  background: 'rgba(255,255,255,0.2)',
  color: '#fff',
  border: '1px solid rgba(255,255,255,0.3)',
  padding: '8px 18px',
  borderRadius: '20px',
  cursor: 'pointer',
  fontSize: '0.9rem',
  transition: 'all 0.3s'
}

const iconBtnStyle = {
  background: 'rgba(255,255,255,0.15)',
  color: '#fff',
  border: '1px solid rgba(255,255,255,0.2)',
  width: '36px',
  height: '36px',
  borderRadius: '50%',
  cursor: 'pointer',
  fontSize: '1rem',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
}

export default Navbar