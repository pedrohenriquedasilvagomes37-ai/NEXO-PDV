import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Auth.css'

// URL padrão do servidor compartilhado
const URL_PADRAO = 'https://script.google.com/macros/s/AKfycbwSIkt2Ptr9RoiJKEjETEsTuEESaxQ76cURBRCZpdOtZZ8yutzaJGwLXCriaZKJy61X_Q/exec'

const RegisterAdmin = () => {
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    telefone: '',
    senha: '',
    confirmarSenha: '',
    nomeLoja: '',
    cnpj: '',
    endereco: '',
    cidade: '',
    estado: '',
    urlServidor: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [testando, setTestando] = useState(false)
  const [urlValida, setUrlValida] = useState(null)

  const { registro } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })

    if (e.target.name === 'urlServidor') {
      setUrlValida(null)
    }
  }

  // PASSO 1 → PASSO 2
  const handleStep1 = (e) => {
    e.preventDefault()
    setError('')

    if (!formData.nome || !formData.email || !formData.telefone || !formData.senha) {
      setError('Preencha todos os campos obrigatórios.')
      return
    }

    if (formData.senha !== formData.confirmarSenha) {
      setError('As senhas não coincidem.')
      return
    }

    if (formData.senha.length < 6) {
      setError('Senha deve ter mínimo 6 caracteres.')
      return
    }

    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!regexEmail.test(formData.email)) {
      setError('Email inválido.')
      return
    }

    setStep(2)
    window.scrollTo(0, 0)
  }

  // PASSO 2 → PASSO 3
  const handleStep2 = (e) => {
    e.preventDefault()
    setError('')

    if (!formData.nomeLoja) {
      setError('Nome da loja é obrigatório.')
      return
    }

    setStep(3)
    window.scrollTo(0, 0)
  }

  // TESTAR URL DO SERVIDOR
  const testarUrl = async () => {
    if (!formData.urlServidor.trim()) {
      setError('Cole a URL do servidor para testar.')
      return
    }

    if (!formData.urlServidor.includes('script.google.com')) {
      setError('URL inválida! Deve ser uma URL do Google Apps Script.')
      setUrlValida(false)
      return
    }

    setTestando(true)
    setError('')
    setUrlValida(null)

    try {
      const response = await fetch(
        `${formData.urlServidor.trim()}?path=planos&action=listar`
      )
      const data = await response.json()

      if (data.sucesso !== undefined) {
        setUrlValida(true)
      } else {
        setUrlValida(false)
        setError('Servidor respondeu com formato inesperado.')
      }
    } catch (err) {
      setUrlValida(false)
      setError('Não foi possível conectar. Verifique a URL.')
    } finally {
      setTestando(false)
    }
  }

  // PASSO 3 → CONCLUIR
  const handleConcluir = async (e) => {
    e.preventDefault()
    setError('')

    if (formData.urlServidor.trim()) {
      if (urlValida === false) {
        setError('A URL do servidor não é válida. Teste antes ou deixe em branco.')
        return
      }

      if (urlValida === null) {
        setError('Clique em "Testar Conexão" antes de concluir, ou deixe em branco.')
        return
      }
    }

    setLoading(true)

    try {
      const urlFinal = formData.urlServidor.trim() || URL_PADRAO
      const isServidorExclusivo = !!formData.urlServidor.trim()

      localStorage.setItem('nexo_server_url', urlFinal)
      localStorage.setItem('nexo_server_tipo', isServidorExclusivo ? 'exclusivo' : 'compartilhado')
      localStorage.setItem('nexo_server_configurado', 'true')

      await registro(formData)

      navigate('/pdv')
    } catch (err) {
      setError(err.message || 'Erro ao criar conta.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card auth-card-wide">

        {/* STEPS HEADER */}
        <div className="steps-header">
          <div className={`step ${step >= 1 ? 'ativo' : ''}`}>
            <div className="step-numero">1</div>
            <span>Seus dados</span>
          </div>
          <div className="step-linha"></div>
          <div className={`step ${step >= 2 ? 'ativo' : ''}`}>
            <div className="step-numero">2</div>
            <span>Sua loja</span>
          </div>
          <div className="step-linha"></div>
          <div className={`step ${step >= 3 ? 'ativo' : ''}`}>
            <div className="step-numero">3</div>
            <span>Servidor</span>
          </div>
        </div>

        <div className="auth-logo">🛒</div>

        {/* ========== PASSO 1 ========== */}
        {step === 1 && (
          <>
            <h2>Criar Conta NexoPDV</h2>
            <p className="auth-subtitle">Passo 1 — Seus dados pessoais</p>

            <div className="info-box">
              ✨ <strong>7 dias grátis</strong> para testar todas as funcionalidades!
            </div>

            {error && <div className="auth-error">⚠️ {error}</div>}

            <form onSubmit={handleStep1}>
              <div className="form-group">
                <label>👤 Nome completo *</label>
                <input
                  type="text"
                  name="nome"
                  placeholder="Nome do responsável"
                  value={formData.nome}
                  onChange={handleChange}
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label>📧 Email *</label>
                <input
                  type="email"
                  name="email"
                  placeholder="seu@email.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>📱 Telefone *</label>
                <input
                  type="tel"
                  name="telefone"
                  placeholder="(11) 99999-9999"
                  value={formData.telefone}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>🔐 Senha *</label>
                  <input
                    type="password"
                    name="senha"
                    placeholder="Mínimo 6 caracteres"
                    value={formData.senha}
                    onChange={handleChange}
                    required
                    minLength={6}
                  />
                </div>

                <div className="form-group">
                  <label>🔐 Confirmar *</label>
                  <input
                    type="password"
                    name="confirmarSenha"
                    placeholder="Repita a senha"
                    value={formData.confirmarSenha}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="auth-btn">
                Próximo →
              </button>
            </form>
          </>
        )}

        {/* ========== PASSO 2 ========== */}
        {step === 2 && (
          <>
            <h2>Sua Loja</h2>
            <p className="auth-subtitle">Passo 2 — Dados do seu negócio</p>

            {error && <div className="auth-error">⚠️ {error}</div>}

            <form onSubmit={handleStep2}>
              <div className="form-group">
                <label>🏪 Nome da loja *</label>
                <input
                  type="text"
                  name="nomeLoja"
                  placeholder="Ex: Mercadinho do João"
                  value={formData.nomeLoja}
                  onChange={handleChange}
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label>📋 CNPJ (opcional)</label>
                <input
                  type="text"
                  name="cnpj"
                  placeholder="00.000.000/0000-00"
                  value={formData.cnpj}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label>📍 Endereço</label>
                <input
                  type="text"
                  name="endereco"
                  placeholder="Rua, número, bairro"
                  value={formData.endereco}
                  onChange={handleChange}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>🏙️ Cidade</label>
                  <input
                    type="text"
                    name="cidade"
                    placeholder="Sua cidade"
                    value={formData.cidade}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>🗺️ Estado</label>
                  <select
                    name="estado"
                    value={formData.estado}
                    onChange={handleChange}
                  >
                    <option value="">UF</option>
                    {['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS',
                      'MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC',
                      'SP','SE','TO'].map(uf => (
                      <option key={uf} value={uf}>{uf}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-btns">
                <button
                  type="button"
                  className="auth-btn-secondary"
                  onClick={() => setStep(1)}
                >
                  ← Voltar
                </button>
                <button type="submit" className="auth-btn">
                  Próximo →
                </button>
              </div>
            </form>
          </>
        )}

        {/* ========== PASSO 3 ========== */}
        {step === 3 && (
          <>
            <h2>🔗 Servidor</h2>
            <p className="auth-subtitle">Passo 3 — Configuração do servidor</p>

            {error && <div className="auth-error">⚠️ {error}</div>}

            <form onSubmit={handleConcluir}>

              <div className="info-box">
                💡 Se você <strong>adquiriu um servidor exclusivo</strong>,
                cole a URL abaixo. Caso contrário, apenas clique em
                <strong> "Concluir"</strong> para usar nosso servidor padrão.
              </div>

              <div className="form-group">
                <label>🔗 URL do Servidor (opcional)</label>
                <input
                  type="text"
                  name="urlServidor"
                  placeholder="https://script.google.com/macros/s/.../exec"
                  value={formData.urlServidor}
                  onChange={handleChange}
                />
              </div>

              {/* BOTÃO TESTAR */}
              {formData.urlServidor.trim() && (
                <button
                  type="button"
                  onClick={testarUrl}
                  disabled={testando}
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: 'var(--info)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    cursor: testando ? 'wait' : 'pointer',
                    fontWeight: '600',
                    fontSize: '0.95rem',
                    marginBottom: '1rem',
                    transition: 'all 0.3s',
                    opacity: testando ? 0.7 : 1
                  }}
                >
                  {testando ? '⏳ Testando conexão...' : '🔍 Testar Conexão'}
                </button>
              )}

              {/* RESULTADO DO TESTE */}
              {urlValida === true && (
                <div className="auth-success">
                  ✅ Conexão estabelecida! Servidor válido.
                </div>
              )}

              {urlValida === false && formData.urlServidor.trim() && (
                <div className="auth-error">
                  ❌ Não foi possível conectar. Verifique a URL.
                </div>
              )}

              {/* RESUMO */}
              <div style={{
                background: 'var(--bg3)',
                borderRadius: '12px',
                padding: '1.2rem',
                marginTop: '1rem',
                marginBottom: '1rem',
                borderLeft: '4px solid var(--primary)'
              }}>
                <h4 style={{ color: 'var(--text)', marginBottom: '0.8rem', fontSize: '0.95rem' }}>
                  📋 Resumo do seu cadastro:
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.88rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text2)' }}>
                    <span>👤 Nome:</span>
                    <strong style={{ color: 'var(--text)' }}>{formData.nome}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text2)' }}>
                    <span>📧 Email:</span>
                    <strong style={{ color: 'var(--text)' }}>{formData.email}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text2)' }}>
                    <span>🏪 Loja:</span>
                    <strong style={{ color: 'var(--text)' }}>{formData.nomeLoja}</strong>
                  </div>
                  {formData.cnpj && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text2)' }}>
                      <span>📋 CNPJ:</span>
                      <strong style={{ color: 'var(--text)' }}>{formData.cnpj}</strong>
                    </div>
                  )}
                  {formData.cidade && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text2)' }}>
                      <span>📍 Local:</span>
                      <strong style={{ color: 'var(--text)' }}>
                        {formData.cidade}{formData.estado ? ` - ${formData.estado}` : ''}
                      </strong>
                    </div>
                  )}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: 'var(--text2)',
                    paddingTop: '0.5rem',
                    borderTop: '1px solid var(--border)',
                    marginTop: '0.3rem'
                  }}>
                    <span>🔗 Servidor:</span>
                    <strong style={{
                      color: formData.urlServidor.trim() ? 'var(--success)' : 'var(--info)',
                      fontSize: '0.85rem'
                    }}>
                      {formData.urlServidor.trim()
                        ? '🔒 Exclusivo'
                        : '🌐 Compartilhado (padrão)'
                      }
                    </strong>
                  </div>
                </div>
              </div>

              <div className="form-btns">
                <button
                  type="button"
                  className="auth-btn-secondary"
                  onClick={() => setStep(2)}
                >
                  ← Voltar
                </button>
                <button
                  type="submit"
                  className="auth-btn"
                  disabled={loading || (formData.urlServidor.trim() && urlValida !== true)}
                >
                  {loading ? (
                    <span className="btn-loading">
                      <span className="btn-spinner"></span> Criando conta...
                    </span>
                  ) : (
                    '✅ Concluir Cadastro'
                  )}
                </button>
              </div>
            </form>
          </>
        )}

        <p className="auth-footer" style={{ marginTop: '1.5rem' }}>
          Já tem conta? <Link to="/login">Faça login</Link>
        </p>
      </div>
    </div>
  )
}

export default RegisterAdmin