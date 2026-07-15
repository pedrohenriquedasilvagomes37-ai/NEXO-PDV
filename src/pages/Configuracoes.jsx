import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { configAPI } from '../services/api'
import { playSuccessSound, playErrorSound } from '../utils/sounds'
import './Configuracoes.css'

const Configuracoes = () => {
  const [loading, setLoading] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState(null)
  const [abaAtiva, setAbaAtiva] = useState('loja')

  const [config, setConfig] = useState({
    nome: '',
    endereco: '',
    cidade: '',
    estado: '',
    cnpj: '',
    telefone: '',
    logo: '',
    imprimirCupom: false,
    mensagemCupom: 'Obrigado pela preferência!'
  })

  const { user } = useAuth()

  useEffect(() => {
    carregarConfig()
  }, [])

  const carregarConfig = async () => {
    try {
      const result = await configAPI.buscar()
      if (result.sucesso) {
        setConfig({
          nome: result.dados.nome || '',
          endereco: result.dados.endereco || '',
          cidade: result.dados.cidade || '',
          estado: result.dados.estado || '',
          cnpj: result.dados.cnpj || '',
          telefone: result.dados.telefone || '',
          logo: result.dados.logo || '',
          imprimirCupom: result.dados.imprimirCupom || false,
          mensagemCupom: result.dados.mensagemCupom || 'Obrigado pela preferência!'
        })
      }
    } catch (err) {
      console.error('Erro:', err)
    } finally {
      setLoading(false)
    }
  }

  const mostrarMensagem = (tipo, texto) => {
    setMensagem({ tipo, texto })
    setTimeout(() => setMensagem(null), 3000)
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setConfig({
      ...config,
      [name]: type === 'checkbox' ? checked : value
    })
  }

  const handleSalvar = async (e) => {
  e.preventDefault()

  if (!config.nome) {
    mostrarMensagem('erro', 'Nome da loja é obrigatório!')
    playErrorSound()
    return
  }

  setSalvando(true)

  try {
    // ✨ Salvar config de impressão no localStorage
    localStorage.setItem('nexo_imprimir', config.imprimirCupom ? 'true' : 'false')
    localStorage.setItem('nexo_config', JSON.stringify(config))

    const result = await configAPI.atualizar(config)
    if (result.sucesso) {
      playSuccessSound()
      mostrarMensagem('sucesso', '✅ Configurações salvas com sucesso!')
    } else {
      playErrorSound()
      mostrarMensagem('erro', result.message)
    }
  } catch (err) {
    mostrarMensagem('erro', 'Erro ao salvar.')
  } finally {
    setSalvando(false)
  }
}

  const toggleImprimir = () => {
    setConfig({
      ...config,
      imprimirCupom: !config.imprimirCupom
    })
  }

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner"></div>
        <p>Carregando configurações...</p>
      </div>
    )
  }

  return (
    <div className="config-page">

      {/* TOAST */}
      {mensagem && (
        <div className={`config-toast ${mensagem.tipo}`}>
          {mensagem.texto}
        </div>
      )}

      {/* HEADER */}
      <div className="config-header">
        <div>
          <h1>⚙️ Configurações</h1>
          <p>Personalize sua loja e sistema</p>
        </div>

        <button
          className="btn-salvar-config"
          onClick={handleSalvar}
          disabled={salvando}
        >
          {salvando ? '⏳ Salvando...' : '💾 Salvar Alterações'}
        </button>
      </div>

      {/* ABAS */}
      <div className="config-abas">
        <button
          className={`aba-btn ${abaAtiva === 'loja' ? 'ativo' : ''}`}
          onClick={() => setAbaAtiva('loja')}
        >
          🏪 Dados da Loja
        </button>
        <button
          className={`aba-btn ${abaAtiva === 'impressao' ? 'ativo' : ''}`}
          onClick={() => setAbaAtiva('impressao')}
        >
          🖨️ Impressão
        </button>
        <button
          className={`aba-btn ${abaAtiva === 'sistema' ? 'ativo' : ''}`}
          onClick={() => setAbaAtiva('sistema')}
        >
          🔧 Sistema
        </button>
      </div>

      {/* CONTEÚDO DAS ABAS */}
      <div className="config-conteudo">

        {/* ABA 1: DADOS DA LOJA */}
        {abaAtiva === 'loja' && (
          <div className="config-secao">
            <div className="secao-header">
              <div>
                <h2>🏪 Dados da Loja</h2>
                <p>Informações que aparecerão nos cupons e relatórios</p>
              </div>
            </div>

            <form onSubmit={handleSalvar} className="config-form">

              <div className="form-group">
                <label>📛 Nome da Loja *</label>
                <input
                  type="text"
                  name="nome"
                  placeholder="Ex: Mercadinho do João"
                  value={config.nome}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>📋 CNPJ</label>
                  <input
                    type="text"
                    name="cnpj"
                    placeholder="00.000.000/0000-00"
                    value={config.cnpj}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>📱 Telefone</label>
                  <input
                    type="tel"
                    name="telefone"
                    placeholder="(11) 99999-9999"
                    value={config.telefone}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>📍 Endereço</label>
                <input
                  type="text"
                  name="endereco"
                  placeholder="Rua, número, bairro"
                  value={config.endereco}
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
                    value={config.cidade}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>🗺️ Estado</label>
                  <select
                    name="estado"
                    value={config.estado}
                    onChange={handleChange}
                  >
                    <option value="">Selecione</option>
                    {['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS',
                      'MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC',
                      'SP','SE','TO'].map(uf => (
                      <option key={uf} value={uf}>{uf}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>🖼️ Logo (URL da imagem)</label>
                <input
                  type="text"
                  name="logo"
                  placeholder="https://..."
                  value={config.logo}
                  onChange={handleChange}
                />
                <small style={{ color: 'var(--text3)', fontSize: '0.78rem' }}>
                  💡 Cole a URL de uma imagem online (opcional)
                </small>
              </div>

              {config.logo && (
                <div className="logo-preview">
                  <span>Preview do logo:</span>
                  <img src={config.logo} alt="Logo" onError={(e) => e.target.style.display = 'none'} />
                </div>
              )}

            </form>
          </div>
        )}

        {/* ABA 2: IMPRESSÃO */}
        {abaAtiva === 'impressao' && (
          <div className="config-secao">
            <div className="secao-header">
              <div>
                <h2>🖨️ Impressão de Cupom</h2>
                <p>Configure a impressão automática após vendas</p>
              </div>
            </div>

            {/* TOGGLE PRINCIPAL */}
            <div className="toggle-card">
              <div className="toggle-info">
                <div className="toggle-icon">🖨️</div>
                <div>
                  <h3>Impressão Automática</h3>
                  <p>
                    {config.imprimirCupom
                      ? '✅ Cupom será impresso após cada venda'
                      : '❌ Impressão desativada (recomendado se não tem impressora)'
                    }
                  </p>
                </div>
              </div>

              <button
                className={`toggle-switch ${config.imprimirCupom ? 'ativo' : ''}`}
                onClick={toggleImprimir}
                type="button"
              >
                <span className="toggle-ball"></span>
              </button>
            </div>

            {/* MENSAGEM DO CUPOM */}
            <div className="form-group" style={{ marginTop: '2rem' }}>
              <label>💬 Mensagem do Rodapé do Cupom</label>
              <textarea
                name="mensagemCupom"
                placeholder="Ex: Obrigado pela preferência!"
                value={config.mensagemCupom}
                onChange={handleChange}
                rows="3"
                maxLength="200"
              />
              <small style={{ color: 'var(--text3)', fontSize: '0.78rem' }}>
                📝 Aparecerá no final do cupom impresso ({config.mensagemCupom.length}/200)
              </small>
            </div>

            {/* PREVIEW DO CUPOM */}
            <div className="cupom-preview-section">
              <h3>📄 Preview do Cupom</h3>

              <div className="cupom-preview">
                <div className="cupom-header-preview">
                  {config.logo && (
                    <img src={config.logo} alt="Logo" onError={(e) => e.target.style.display = 'none'} />
                  )}
                  <strong>{config.nome || 'NOME DA LOJA'}</strong>
                  {config.cnpj && <span>CNPJ: {config.cnpj}</span>}
                  {config.endereco && <span>{config.endereco}</span>}
                  {(config.cidade || config.estado) && (
                    <span>{config.cidade}{config.estado && ` - ${config.estado}`}</span>
                  )}
                  {config.telefone && <span>📱 {config.telefone}</span>}
                </div>

                <div className="cupom-divider">- - - - - - - - - - - - - - - -</div>

                <div className="cupom-titulo">CUPOM NÃO FISCAL</div>

                <div className="cupom-divider">- - - - - - - - - - - - - - - -</div>

                <div className="cupom-info">
                  <div>Data: {new Date().toLocaleString('pt-BR')}</div>
                  <div>Vendedor: {user?.nome}</div>
                  <div>Cupom: #EXEMPLO123</div>
                </div>

                <div className="cupom-divider">- - - - - - - - - - - - - - - -</div>

                <div className="cupom-itens">
                  <div className="cupom-item">
                    <span>1x Coca-Cola 2L</span>
                    <span>R$ 8,00</span>
                  </div>
                  <div className="cupom-item">
                    <span>2x Pão Francês</span>
                    <span>R$ 24,00</span>
                  </div>
                </div>

                <div className="cupom-divider">- - - - - - - - - - - - - - - -</div>

                <div className="cupom-totais">
                  <div className="cupom-linha">
                    <span>Subtotal:</span>
                    <span>R$ 32,00</span>
                  </div>
                  <div className="cupom-linha total">
                    <span>TOTAL:</span>
                    <span>R$ 32,00</span>
                  </div>
                  <div className="cupom-linha">
                    <span>Pagamento:</span>
                    <span>PIX</span>
                  </div>
                </div>

                <div className="cupom-divider">- - - - - - - - - - - - - - - -</div>

                <div className="cupom-rodape">
                  {config.mensagemCupom || 'Obrigado pela preferência!'}
                </div>
              </div>

              <div className="cupom-info-box">
                💡 <strong>Dica:</strong> Para impressão automática funcionar,
                você precisa de uma impressora térmica configurada no computador
                (Ex: Bematech, Elgin, Epson).
              </div>
            </div>

          </div>
        )}

        {/* ABA 3: SISTEMA */}
        {abaAtiva === 'sistema' && (
          <div className="config-secao">
            <div className="secao-header">
              <div>
                <h2>🔧 Informações do Sistema</h2>
                <p>Dados e informações técnicas</p>
              </div>
            </div>

            <div className="info-cards">

              <div className="info-card">
                <div className="info-icon">🛒</div>
                <div className="info-content">
                  <h3>NexoPDV</h3>
                  <p>Versão 1.0.0</p>
                  <span>Sistema completo de PDV</span>
                </div>
              </div>

              <div className="info-card">
                <div className="info-icon">👑</div>
                <div className="info-content">
                  <h3>Sua Conta</h3>
                  <p>{user?.nome}</p>
                  <span>{user?.email}</span>
                </div>
              </div>

              <div className="info-card">
                <div className="info-icon">💎</div>
                <div className="info-content">
                  <h3>Plano Atual</h3>
                  <p>{user?.plano || 'Sem plano'}</p>
                  {user?.planoVencimento && (
                    <span>
                      Vence: {new Date(user.planoVencimento).toLocaleDateString('pt-BR')}
                    </span>
                  )}
                </div>
              </div>

              <div className="info-card">
                <div className="info-icon">🌐</div>
                <div className="info-content">
                  <h3>Status</h3>
                  <p style={{ color: 'var(--success)' }}>🟢 Online</p>
                  <span>Sistema funcionando</span>
                </div>
              </div>

            </div>

            <div className="ajuda-section">
              <h3>❓ Precisa de ajuda?</h3>
              <div className="ajuda-cards">
                <a href="#" className="ajuda-card">
                  <span>📖</span>
                  <strong>Documentação</strong>
                  <p>Aprenda a usar o sistema</p>
                </a>

                <a href="#" className="ajuda-card">
                  <span>💬</span>
                  <strong>Suporte</strong>
                  <p>Fale conosco pelo WhatsApp</p>
                </a>

                <a href="#" className="ajuda-card">
                  <span>🎥</span>
                  <strong>Vídeos</strong>
                  <p>Tutoriais em vídeo</p>
                </a>
              </div>
            </div>

            <div className="danger-zone">
              <h3>⚠️ Zona de Perigo</h3>
              <div className="danger-box">
                <div>
                  <strong>Sair da Conta</strong>
                  <p>Você será desconectado do sistema</p>
                </div>
                <button className="btn-perigo" onClick={() => {
                  if (window.confirm('Deseja realmente sair?')) {
                    window.location.href = '/login'
                  }
                }}>
                  🚪 Sair
                </button>
              </div>
            </div>

          </div>
        )}

      </div>

    </div>
  )
}

export default Configuracoes