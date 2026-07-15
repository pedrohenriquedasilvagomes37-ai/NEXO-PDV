import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { caixaAPI } from '../services/api'
import { playSuccessSound, playErrorSound } from '../utils/sounds'
import './Caixa.css'

const Caixa = () => {
  const [caixaAtual, setCaixaAtual] = useState(null)
  const [historico, setHistorico] = useState([])
  const [loading, setLoading] = useState(true)

  const [modalAbrir, setModalAbrir] = useState(false)
  const [modalFechar, setModalFechar] = useState(false)
  const [modalDetalhes, setModalDetalhes] = useState(null)

  const [valorInicial, setValorInicial] = useState('')
  const [valorFinal, setValorFinal] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  const { user, isGerente } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    carregarDados()
  }, [])

  const carregarDados = async () => {
    setLoading(true)
    try {
      const [statusResult, historicoResult] = await Promise.all([
        caixaAPI.status(),
        caixaAPI.historico()
      ])

      if (statusResult.sucesso) {
        setCaixaAtual(statusResult.dados.aberto ? statusResult.dados.caixa : null)
      }

      if (historicoResult.sucesso) {
        setHistorico(historicoResult.dados)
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

  // ABRIR CAIXA
  const handleAbrirCaixa = async (e) => {
    e.preventDefault()
    setSalvando(true)

    try {
      const result = await caixaAPI.abrir({
        valorInicial: Number(valorInicial) || 0
      })

      if (result.sucesso) {
        playSuccessSound()
        mostrarMensagem('sucesso', '✅ Caixa aberto com sucesso!')
        setModalAbrir(false)
        setValorInicial('')
        carregarDados()
      } else {
        playErrorSound()
        mostrarMensagem('erro', result.message)
      }
    } catch (err) {
      mostrarMensagem('erro', 'Erro ao abrir caixa.')
    } finally {
      setSalvando(false)
    }
  }

  // FECHAR CAIXA
  const handleFecharCaixa = async (e) => {
    e.preventDefault()

    if (!valorFinal && valorFinal !== '0') {
      mostrarMensagem('erro', 'Informe o valor final em caixa!')
      playErrorSound()
      return
    }

    setSalvando(true)

    try {
      const result = await caixaAPI.fechar({
        caixaId: caixaAtual.id,
        valorFinal: Number(valorFinal),
        observacoes: observacoes
      })

      if (result.sucesso) {
        playSuccessSound()

        // Mostrar resumo do fechamento
        const r = result.resumo
        const msg = `✅ Caixa fechado!\n\n` +
          `💵 Valor inicial: R$ ${r.valorInicial.toFixed(2)}\n` +
          `🛒 Total vendas: R$ ${r.totalVendas.toFixed(2)}\n` +
          `📊 Esperado: R$ ${r.valorEsperado.toFixed(2)}\n` +
          `💰 Valor final: R$ ${r.valorFinal.toFixed(2)}\n` +
          `📈 Diferença: R$ ${r.diferenca.toFixed(2)} ${r.diferenca >= 0 ? '✅' : '⚠️'}`

        alert(msg)
        setModalFechar(false)
        setValorFinal('')
        setObservacoes('')
        carregarDados()
      } else {
        playErrorSound()
        mostrarMensagem('erro', result.message)
      }
    } catch (err) {
      mostrarMensagem('erro', 'Erro ao fechar caixa.')
    } finally {
      setSalvando(false)
    }
  }

  const formatCurrency = (val) => {
    return `R$ ${Number(val || 0).toFixed(2).replace('.', ',')}`
  }

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const calcularTempoAberto = (dataAbertura) => {
    if (!dataAbertura) return ''
    const inicio = new Date(dataAbertura)
    const agora = new Date()
    const diff = Math.floor((agora - inicio) / 1000 / 60) // minutos

    if (diff < 60) return `${diff} min`
    const horas = Math.floor(diff / 60)
    const min = diff % 60
    return `${horas}h ${min}min`
  }

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner"></div>
        <p>Carregando caixa...</p>
      </div>
    )
  }

  return (
    <div className="caixa-page">

      {/* TOAST */}
      {mensagem && (
        <div className={`caixa-toast ${mensagem.tipo}`}>
          {mensagem.texto}
        </div>
      )}

      {/* HEADER */}
      <div className="caixa-header">
        <div>
          <h1>💵 Controle de Caixa</h1>
          <p>Gerencie abertura e fechamento de caixas</p>
        </div>
      </div>

      {/* STATUS DO CAIXA */}
      {caixaAtual ? (
        <div className="caixa-aberto-card">
          <div className="caixa-status-icon">🟢</div>
          <div className="caixa-status-info">
            <h2>Caixa Aberto</h2>
            <p>Aberto há <strong>{calcularTempoAberto(caixaAtual.dataAbertura)}</strong></p>
            <span className="caixa-data">{formatDateTime(caixaAtual.dataAbertura)}</span>
          </div>

          <div className="caixa-status-valores">
            <div className="valor-box">
              <span>Valor Inicial</span>
              <strong>{formatCurrency(caixaAtual.valorInicial)}</strong>
            </div>
            <div className="valor-box destaque">
              <span>Vendas Realizadas</span>
              <strong>{caixaAtual.qtdVendas || 0}</strong>
            </div>
            <div className="valor-box success">
              <span>Total de Vendas</span>
              <strong>{formatCurrency(caixaAtual.totalVendas)}</strong>
            </div>
            <div className="valor-box primary">
              <span>Esperado em Caixa</span>
              <strong>
                {formatCurrency(Number(caixaAtual.valorInicial) + Number(caixaAtual.totalVendas))}
              </strong>
            </div>
          </div>

          <div className="caixa-acoes">
            <button
              className="btn-pdv"
              onClick={() => navigate('/pdv')}
            >
              🛒 Ir para PDV
            </button>
            <button
              className="btn-fechar"
              onClick={() => {
                setValorFinal('')
                setObservacoes('')
                setModalFechar(true)
              }}
            >
              🔒 Fechar Caixa
            </button>
          </div>
        </div>
      ) : (
        <div className="caixa-fechado-card">
          <div className="caixa-status-icon">🔴</div>
          <div>
            <h2>Caixa Fechado</h2>
            <p>Você precisa abrir um caixa para realizar vendas</p>
          </div>
          <button className="btn-abrir" onClick={() => setModalAbrir(true)}>
            🔓 Abrir Caixa
          </button>
        </div>
      )}

      {/* HISTÓRICO */}
      <div className="historico-section">
        <h3>📊 Histórico de Caixas</h3>

        {historico.length === 0 ? (
          <div className="historico-vazio">
            <span>📭</span>
            <p>Nenhum caixa no histórico</p>
          </div>
        ) : (
          <div className="historico-lista">
            {historico.map(caixa => {
              const aberto = caixa.status === 'aberto'
              return (
                <div
                  key={caixa.id}
                  className={`historico-item ${aberto ? 'aberto' : ''}`}
                  onClick={() => setModalDetalhes(caixa)}
                >
                  <div className="hist-icon">
                    {aberto ? '🟢' : '⚫'}
                  </div>

                  <div className="hist-info">
                    <div className="hist-top">
                      <strong>{caixa.usuarioNome || 'Vendedor'}</strong>
                      <span className={`hist-status ${caixa.status}`}>
                        {aberto ? '🟢 Aberto' : '⚫ Fechado'}
                      </span>
                    </div>
                    <div className="hist-datas">
                      <span>🕐 {formatDateTime(caixa.dataAbertura)}</span>
                      {!aberto && caixa.dataFechamento && (
                        <span>→ {formatDateTime(caixa.dataFechamento)}</span>
                      )}
                    </div>
                  </div>

                  <div className="hist-valores">
                    <div className="hist-valor-item">
                      <span>Vendas</span>
                      <strong className="success">
                        {formatCurrency(caixa.totalVendas)}
                      </strong>
                    </div>
                    {!aberto && (
                      <div className="hist-valor-item">
                        <span>Diferença</span>
                        <strong className={caixa.diferenca >= 0 ? 'success' : 'danger'}>
                          {caixa.diferenca >= 0 ? '+' : ''}{formatCurrency(caixa.diferenca)}
                        </strong>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* MODAL ABRIR CAIXA */}
      {modalAbrir && (
        <div className="caixa-modal-overlay" onClick={(e) => {
          if (e.target === e.currentTarget) setModalAbrir(false)
        }}>
          <div className="caixa-modal">
            <div className="caixa-modal-header abrir">
              <h2>🔓 Abrir Caixa</h2>
              <button className="modal-fechar" onClick={() => setModalAbrir(false)}>✕</button>
            </div>

            <form onSubmit={handleAbrirCaixa} className="caixa-modal-body">
              <p style={{ color: 'var(--text2)', marginBottom: '1rem' }}>
                Informe o valor inicial em dinheiro que está no caixa:
              </p>

              <div className="form-group">
                <label>💵 Valor Inicial (R$) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0,00"
                  value={valorInicial}
                  onChange={(e) => setValorInicial(e.target.value)}
                  required
                  autoFocus
                  className="valor-input-grande"
                />
                <small style={{ color: 'var(--text3)', marginTop: '0.5rem', display: 'block' }}>
                  💡 Inclua moedas e cédulas para troco
                </small>
              </div>

              <div className="modal-acoes">
                <button type="button" className="btn-cancelar-modal" onClick={() => setModalAbrir(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-confirmar-abrir" disabled={salvando}>
                  {salvando ? '⏳ Abrindo...' : '✅ Abrir Caixa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL FECHAR CAIXA */}
      {modalFechar && caixaAtual && (
        <div className="caixa-modal-overlay" onClick={(e) => {
          if (e.target === e.currentTarget) setModalFechar(false)
        }}>
          <div className="caixa-modal">
            <div className="caixa-modal-header fechar">
              <h2>🔒 Fechar Caixa</h2>
              <button className="modal-fechar" onClick={() => setModalFechar(false)}>✕</button>
            </div>

            <form onSubmit={handleFecharCaixa} className="caixa-modal-body">

              {/* RESUMO */}
              <div className="fechamento-resumo">
                <h3>📊 Resumo do Caixa</h3>
                <div className="resumo-linhas">
                  <div className="resumo-linha-fech">
                    <span>💵 Valor Inicial:</span>
                    <strong>{formatCurrency(caixaAtual.valorInicial)}</strong>
                  </div>
                  <div className="resumo-linha-fech">
                    <span>🛒 Vendas Realizadas:</span>
                    <strong>{caixaAtual.qtdVendas || 0}</strong>
                  </div>
                  <div className="resumo-linha-fech">
                    <span>💰 Total de Vendas:</span>
                    <strong className="success">{formatCurrency(caixaAtual.totalVendas)}</strong>
                  </div>
                  <div className="resumo-linha-fech total">
                    <span>📊 Valor Esperado em Caixa:</span>
                    <strong>
                      {formatCurrency(Number(caixaAtual.valorInicial) + Number(caixaAtual.totalVendas))}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label>💰 Valor Final em Caixa (R$) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0,00"
                  value={valorFinal}
                  onChange={(e) => setValorFinal(e.target.value)}
                  required
                  autoFocus
                  className="valor-input-grande"
                />
                <small style={{ color: 'var(--text3)', marginTop: '0.5rem', display: 'block' }}>
                  💡 Conte todo dinheiro físico no caixa agora
                </small>
              </div>

              {/* DIFERENÇA EM TEMPO REAL */}
              {valorFinal && (
                <div className={`fechamento-diferenca ${
                  (Number(valorFinal) - (Number(caixaAtual.valorInicial) + Number(caixaAtual.totalVendas))) >= 0
                    ? 'positiva'
                    : 'negativa'
                }`}>
                  <span>📈 Diferença:</span>
                  <strong>
                    {(Number(valorFinal) - (Number(caixaAtual.valorInicial) + Number(caixaAtual.totalVendas))) >= 0 ? '+' : ''}
                    {formatCurrency(Number(valorFinal) - (Number(caixaAtual.valorInicial) + Number(caixaAtual.totalVendas)))}
                  </strong>
                </div>
              )}

              <div className="form-group">
                <label>📝 Observações (opcional)</label>
                <textarea
                  placeholder="Ex: Falta de troco, sangria realizada..."
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  rows="3"
                />
              </div>

              <div className="modal-acoes">
                <button type="button" className="btn-cancelar-modal" onClick={() => setModalFechar(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-confirmar-fechar" disabled={salvando}>
                  {salvando ? '⏳ Fechando...' : '🔒 Confirmar Fechamento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE DETALHES */}
      {modalDetalhes && (
        <div className="caixa-modal-overlay" onClick={(e) => {
          if (e.target === e.currentTarget) setModalDetalhes(null)
        }}>
          <div className="caixa-modal">
            <div className="caixa-modal-header detalhes">
              <h2>📋 Detalhes do Caixa</h2>
              <button className="modal-fechar" onClick={() => setModalDetalhes(null)}>✕</button>
            </div>

            <div className="caixa-modal-body">

              <div className="detalhes-grid">
                <div className="detalhe-card">
                  <span>👤 Operador</span>
                  <strong>{modalDetalhes.usuarioNome || '—'}</strong>
                </div>

                <div className="detalhe-card">
                  <span>📊 Status</span>
                  <strong>
                    {modalDetalhes.status === 'aberto' ? '🟢 Aberto' : '⚫ Fechado'}
                  </strong>
                </div>

                <div className="detalhe-card">
                  <span>🕐 Abertura</span>
                  <strong>{formatDateTime(modalDetalhes.dataAbertura)}</strong>
                </div>

                {modalDetalhes.dataFechamento && (
                  <div className="detalhe-card">
                    <span>🔒 Fechamento</span>
                    <strong>{formatDateTime(modalDetalhes.dataFechamento)}</strong>
                  </div>
                )}
              </div>

              <div className="detalhes-financeiro">
                <h3>💰 Valores</h3>

                <div className="detalhe-linha">
                  <span>💵 Valor Inicial:</span>
                  <strong>{formatCurrency(modalDetalhes.valorInicial)}</strong>
                </div>

                <div className="detalhe-linha">
                  <span>🛒 Total de Vendas:</span>
                  <strong className="success">
                    {formatCurrency(modalDetalhes.totalVendas)}
                  </strong>
                </div>

                {modalDetalhes.status === 'fechado' && (
                  <>
                    <div className="detalhe-linha">
                      <span>📊 Esperado:</span>
                      <strong>
                        {formatCurrency(Number(modalDetalhes.valorInicial) + Number(modalDetalhes.totalVendas))}
                      </strong>
                    </div>

                    <div className="detalhe-linha">
                      <span>💰 Valor Final:</span>
                      <strong>{formatCurrency(modalDetalhes.valorFinal)}</strong>
                    </div>

                    <div className={`detalhe-linha diferenca ${modalDetalhes.diferenca >= 0 ? 'positiva' : 'negativa'}`}>
                      <span>📈 Diferença:</span>
                      <strong>
                        {modalDetalhes.diferenca >= 0 ? '+' : ''}
                        {formatCurrency(modalDetalhes.diferenca)}
                      </strong>
                    </div>
                  </>
                )}
              </div>

              {modalDetalhes.observacoes && (
                <div className="detalhes-observacoes">
                  <h3>📝 Observações</h3>
                  <p>{modalDetalhes.observacoes}</p>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default Caixa