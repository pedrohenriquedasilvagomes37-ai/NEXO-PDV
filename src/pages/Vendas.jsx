import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { vendasAPI } from '../services/api'
import { playSuccessSound, playErrorSound } from '../utils/sounds'
import './Vendas.css'

const Vendas = () => {
  const [vendas, setVendas] = useState([])
  const [loading, setLoading] = useState(true)
  const [periodo, setPeriodo] = useState('mes')
  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('todos')
  const [filtroPagamento, setFiltroPagamento] = useState('todos')

  const [vendaSelecionada, setVendaSelecionada] = useState(null)
  const [mensagem, setMensagem] = useState(null)
  const [cancelando, setCancelando] = useState(false)

  const { isGerente } = useAuth()

  useEffect(() => {
    carregarVendas()
  }, [periodo])

  const carregarVendas = async () => {
    setLoading(true)
    try {
      const result = await vendasAPI.listar(periodo)
      if (result.sucesso) {
        setVendas(result.dados)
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

  const verDetalhes = (venda) => {
    setVendaSelecionada(venda)
  }

  const fecharDetalhes = () => {
    setVendaSelecionada(null)
  }

  const handleCancelar = async (vendaId) => {
    if (!window.confirm('⚠️ Tem certeza que deseja CANCELAR esta venda?\n\nO estoque será devolvido aos produtos.')) {
      return
    }

    setCancelando(true)
    try {
      const result = await vendasAPI.cancelar(vendaId)
      if (result.sucesso) {
        playSuccessSound()
        mostrarMensagem('sucesso', '✅ Venda cancelada e estoque devolvido!')
        fecharDetalhes()
        carregarVendas()
      } else {
        playErrorSound()
        mostrarMensagem('erro', result.message)
      }
    } catch (err) {
      mostrarMensagem('erro', 'Erro ao cancelar venda.')
    } finally {
      setCancelando(false)
    }
  }

  const formatCurrency = (val) => {
    return `R$ ${Number(val || 0).toFixed(2).replace('.', ',')}`
  }

  const formatDateTime = (dateStr) => {
    if (!dateStr) return ''
    const d = new Date(dateStr)
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr + 'T12:00:00').toLocaleDateString('pt-BR')
  }

  const getIconePagamento = (forma) => {
    if (forma === 'PIX') return '📱'
    if (forma === 'Dinheiro') return '💵'
    if (forma === 'Cartão') return '💳'
    return '💰'
  }

  // FILTROS
  const vendasFiltradas = vendas.filter(v => {
    // Busca
    if (busca.trim()) {
      const termo = busca.toLowerCase().trim()
      const matchVendedor = (v.vendedorNome || '').toLowerCase().includes(termo)
      const matchId = String(v.id || '').toLowerCase().includes(termo)
      if (!matchVendedor && !matchId) return false
    }

    // Status
    if (filtroStatus !== 'todos' && v.status !== filtroStatus) return false

    // Pagamento
    if (filtroPagamento !== 'todos' && v.formaPagamento !== filtroPagamento) return false

    return true
  })

  // ESTATÍSTICAS
  const totalVendas = vendas.length
  const vendasConcluidas = vendas.filter(v => v.status === 'concluida')
  const vendasCanceladas = vendas.filter(v => v.status === 'cancelada')
  const faturamento = vendasConcluidas.reduce((s, v) => s + v.total, 0)
  const ticketMedio = vendasConcluidas.length > 0 ? faturamento / vendasConcluidas.length : 0
  const totalItens = vendasConcluidas.reduce((s, v) => s + (v.qtdItens || 0), 0)

  // FORMAS DE PAGAMENTO (estatística)
  const porPagamento = {
    PIX: vendasConcluidas.filter(v => v.formaPagamento === 'PIX'),
    Dinheiro: vendasConcluidas.filter(v => v.formaPagamento === 'Dinheiro'),
    Cartão: vendasConcluidas.filter(v => v.formaPagamento === 'Cartão')
  }

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner"></div>
        <p>Carregando vendas...</p>
      </div>
    )
  }

  return (
    <div className="vendas-page">

      {/* TOAST */}
      {mensagem && (
        <div className={`vendas-toast ${mensagem.tipo}`}>
          {mensagem.texto}
        </div>
      )}

      {/* HEADER */}
      <div className="vendas-header">
        <div>
          <h1>💰 Histórico de Vendas</h1>
          <p>Todas as vendas realizadas</p>
        </div>

        {/* PERÍODO */}
        <div className="periodo-tabs">
          {[
            { id: 'dia', label: 'Hoje' },
            { id: 'semana', label: 'Semana' },
            { id: 'mes', label: 'Mês' },
            { id: 'ano', label: 'Ano' }
          ].map(p => (
            <button
              key={p.id}
              className={`periodo-btn ${periodo === p.id ? 'ativo' : ''}`}
              onClick={() => setPeriodo(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* CARDS DE ESTATÍSTICAS */}
      <div className="vendas-stats">
        <div className="stat-card" style={{ borderTopColor: 'var(--primary)' }}>
          <div className="stat-icon">📊</div>
          <div className="stat-info">
            <div className="stat-valor">{totalVendas}</div>
            <div className="stat-label">Total de Vendas</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: 'var(--success)' }}>
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <div className="stat-valor">{formatCurrency(faturamento)}</div>
            <div className="stat-label">Faturamento</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: 'var(--info)' }}>
          <div className="stat-icon">🎫</div>
          <div className="stat-info">
            <div className="stat-valor">{formatCurrency(ticketMedio)}</div>
            <div className="stat-label">Ticket Médio</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: 'var(--secondary)' }}>
          <div className="stat-icon">📦</div>
          <div className="stat-info">
            <div className="stat-valor">{totalItens}</div>
            <div className="stat-label">Itens Vendidos</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: 'var(--danger)' }}>
          <div className="stat-icon">❌</div>
          <div className="stat-info">
            <div className="stat-valor">{vendasCanceladas.length}</div>
            <div className="stat-label">Canceladas</div>
          </div>
        </div>
      </div>

      {/* FORMAS DE PAGAMENTO */}
      <div className="pagamentos-stats">
        <h3>💳 Vendas por Forma de Pagamento</h3>
        <div className="pagamentos-grid">
          {Object.entries(porPagamento).map(([forma, vendas]) => {
            const total = vendas.reduce((s, v) => s + v.total, 0)
            const percent = faturamento > 0 ? (total / faturamento * 100).toFixed(1) : 0

            return (
              <div key={forma} className="pagamento-card">
                <div className="pagamento-icon">{getIconePagamento(forma)}</div>
                <div className="pagamento-info">
                  <strong>{forma}</strong>
                  <span>{vendas.length} venda(s)</span>
                </div>
                <div className="pagamento-valor">
                  <div className="pagamento-total">{formatCurrency(total)}</div>
                  <div className="pagamento-percent">{percent}%</div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* FILTROS */}
      <div className="vendas-filtros">
        <input
          type="text"
          placeholder="🔍 Buscar por vendedor ou ID da venda..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="filtro-busca"
        />

        <select
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value)}
          className="filtro-select"
        >
          <option value="todos">📊 Todos status</option>
          <option value="concluida">✅ Concluídas</option>
          <option value="cancelada">❌ Canceladas</option>
        </select>

        <select
          value={filtroPagamento}
          onChange={(e) => setFiltroPagamento(e.target.value)}
          className="filtro-select"
        >
          <option value="todos">💳 Todos pagamentos</option>
          <option value="PIX">📱 PIX</option>
          <option value="Dinheiro">💵 Dinheiro</option>
          <option value="Cartão">💳 Cartão</option>
        </select>
      </div>

      {/* LISTA DE VENDAS */}
      {vendasFiltradas.length === 0 ? (
        <div className="vendas-vazio">
          <span>📭</span>
          <h3>Nenhuma venda encontrada</h3>
          <p>{vendas.length === 0 ? 'Não há vendas no período selecionado' : 'Tente ajustar os filtros'}</p>
        </div>
      ) : (
        <div className="vendas-lista">
          {vendasFiltradas.map(venda => (
            <div
              key={venda.id}
              className={`venda-card ${venda.status === 'cancelada' ? 'cancelada' : ''}`}
              onClick={() => verDetalhes(venda)}
            >
              <div className="venda-icone-forma">
                {getIconePagamento(venda.formaPagamento)}
              </div>

              <div className="venda-info-main">
                <div className="venda-info-top">
                  <strong>{venda.vendedorNome}</strong>
                  <span className="venda-id">#{String(venda.id).substring(0, 8)}</span>
                </div>
                <div className="venda-info-detalhes">
                  <span>📦 {venda.qtdItens} item(s)</span>
                  <span>💳 {venda.formaPagamento}</span>
                  <span>🕐 {formatDateTime(venda.dataCriacao)}</span>
                </div>
              </div>

              <div className="venda-info-valores">
                {venda.desconto > 0 && (
                  <div className="venda-desconto">
                    Desconto: {formatCurrency(venda.desconto)}
                  </div>
                )}
                <div className="venda-total">
                  {formatCurrency(venda.total)}
                </div>
              </div>

              <div className="venda-status">
                {venda.status === 'concluida' ? (
                  <span className="status-ok">✅ Concluída</span>
                ) : (
                  <span className="status-cancelada">❌ Cancelada</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL DE DETALHES */}
      {vendaSelecionada && (
        <div className="venda-modal-overlay" onClick={(e) => {
          if (e.target === e.currentTarget) fecharDetalhes()
        }}>
          <div className="venda-modal">
            <div className="venda-modal-header">
              <div>
                <h2>📋 Detalhes da Venda</h2>
                <span className="venda-modal-id">#{String(vendaSelecionada.id).substring(0, 8)}</span>
              </div>
              <button className="modal-fechar" onClick={fecharDetalhes}>✕</button>
            </div>

            <div className="venda-modal-body">

              {/* INFO BÁSICA */}
              <div className="venda-modal-info">
                <div className="info-linha">
                  <span>👤 Vendedor:</span>
                  <strong>{vendaSelecionada.vendedorNome}</strong>
                </div>
                <div className="info-linha">
                  <span>🕐 Data/Hora:</span>
                  <strong>{formatDateTime(vendaSelecionada.dataCriacao)}</strong>
                </div>
                <div className="info-linha">
                  <span>💳 Pagamento:</span>
                  <strong>
                    {getIconePagamento(vendaSelecionada.formaPagamento)} {vendaSelecionada.formaPagamento}
                  </strong>
                </div>
                <div className="info-linha">
                  <span>📊 Status:</span>
                  <strong>
                    {vendaSelecionada.status === 'concluida'
                      ? '✅ Concluída'
                      : '❌ Cancelada'
                    }
                  </strong>
                </div>
              </div>

              {/* ITENS */}
              <div className="itens-section">
                <h3>📦 Itens Vendidos</h3>
                <div className="itens-tabela">
                  <div className="itens-header">
                    <span>Produto</span>
                    <span>Qtd</span>
                    <span>Preço</span>
                    <span>Total</span>
                  </div>
                  {vendaSelecionada.itens && vendaSelecionada.itens.length > 0 ? (
                    vendaSelecionada.itens.map((item, i) => (
                      <div key={i} className="item-linha">
                        <span>{item.nome}</span>
                        <span>{item.quantidade}x</span>
                        <span>{formatCurrency(item.preco)}</span>
                        <strong>{formatCurrency(item.preco * item.quantidade)}</strong>
                      </div>
                    ))
                  ) : (
                    <p className="sem-itens">Nenhum item registrado</p>
                  )}
                </div>
              </div>

              {/* RESUMO FINANCEIRO */}
              <div className="resumo-financeiro">
                <div className="resumo-linha">
                  <span>Subtotal:</span>
                  <strong>{formatCurrency(vendaSelecionada.subtotal)}</strong>
                </div>
                {vendaSelecionada.desconto > 0 && (
                  <div className="resumo-linha desconto">
                    <span>Desconto:</span>
                    <strong>- {formatCurrency(vendaSelecionada.desconto)}</strong>
                  </div>
                )}
                <div className="resumo-linha total">
                  <span>TOTAL:</span>
                  <strong>{formatCurrency(vendaSelecionada.total)}</strong>
                </div>
              </div>

              {/* AÇÕES */}
              {isGerente && vendaSelecionada.status === 'concluida' && (
                <div className="modal-acoes">
                  <button
                    className="btn-cancelar-venda"
                    onClick={() => handleCancelar(vendaSelecionada.id)}
                    disabled={cancelando}
                  >
                    {cancelando ? '⏳ Cancelando...' : '❌ Cancelar Venda'}
                  </button>
                </div>
              )}

              {vendaSelecionada.status === 'cancelada' && (
                <div className="aviso-cancelada">
                  ⚠️ Esta venda foi cancelada e o estoque foi devolvido aos produtos.
                </div>
              )}

            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default Vendas