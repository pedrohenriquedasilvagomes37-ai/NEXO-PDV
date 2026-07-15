import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Auth.css'

const Login = () => {
  const [formData, setFormData] = useState({ email: '', senha: '' })
  const [error, setError] = useState('')
  const [planoInativo, setPlanoInativo] = useState(false)
  const [loading, setLoading] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setPlanoInativo(false)
    setLoading(true)

    try {
      await login(formData.email, formData.senha)
      navigate('/pdv')
    } catch (err) {
      setError(err.message || 'Erro ao fazer login.')
      if (err.planoInativo) setPlanoInativo(true)
    } finally {
      setLoading(false)
    }
  }

  const handleReconfigurar = () => {
    if (window.confirm('Deseja reconfigurar o servidor?\n\nVocê será redirecionado para o cadastro.')) {
      localStorage.removeItem('nexo_server_url')
      localStorage.removeItem('nexo_server_tipo')
      localStorage.removeItem('nexo_server_configurado')
      navigate('/cadastro')
    }
  }

  const tipoServidor = localStorage.getItem('nexo_server_tipo')

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-logo">🛒</div>
        <h2>Bem-vindo de volta!</h2>
        <p className="auth-subtitle">Acesse sua conta NexoPDV</p>

        {error && (
          <div className="auth-error">
            ⚠️ {error}
            {planoInativo && (
              <div style={{ marginTop: '0.8rem' }}>
                <Link to="/planos" style={{
                  background: '#fff',
                  color: 'var(--danger)',
                  padding: '8px 16px',
                  borderRadius: '20px',
                  textDecoration: 'none',
                  fontWeight: 'bold',
                  fontSize: '0.85rem',
                  display: 'inline-block'
                }}>
                  💎 Ver Planos
                </Link>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              placeholder="seu@email.com"
              value={formData.email}
              onChange={handleChange}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>Senha</label>
            <input
              type="password"
              name="senha"
              placeholder="Sua senha"
              value={formData.senha}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? (
              <span className="btn-loading">
                <span className="btn-spinner"></span> Entrando...
              </span>
            ) : (
              '🔓 Entrar'
            )}
          </button>
        </form>

        <div className="auth-divider">ou</div>

        <p className="auth-footer">
          Ainda não tem conta?{' '}
          <Link to="/cadastro">📝 Cadastre sua loja</Link>
        </p>

        <p className="auth-footer" style={{ marginTop: '0.5rem' }}>
          <Link to="/planos">💎 Ver planos disponíveis</Link>
        </p>

        {/* TIPO DE SERVIDOR */}
        <div style={{
          textAlign: 'center',
          marginTop: '1.5rem',
          padding: '10px 14px',
          background: 'var(--bg3)',
          borderRadius: '10px',
          fontSize: '0.78rem',
          color: 'var(--text3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem'
        }}>
          <span>
            {tipoServidor === 'exclusivo'
              ? '🔒 Servidor Exclusivo'
              : '🌐 Servidor Compartilhado'
            }
          </span>
          <button
            onClick={handleReconfigurar}
            style={{
              background: 'transparent',
              border: '1px solid var(--border)',
              color: 'var(--primary)',
              cursor: 'pointer',
              padding: '4px 10px',
              borderRadius: '6px',
              fontSize: '0.75rem',
              fontWeight: '600',
              transition: 'all 0.3s'
            }}
          >
            ⚙️ Alterar
          </button>
        </div>
      </div>
    </div>
  )
}

export default Login