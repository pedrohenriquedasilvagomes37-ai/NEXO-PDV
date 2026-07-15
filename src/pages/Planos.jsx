import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { planosAPI, pagamentoAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { playSuccessSound, playErrorSound } from '../utils/sounds'
import './Planos.css'

const Planos = () => {
  const [planos, setPlanos] = useState([])
  const [historico, setHistorico] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingPix, setLoadingPix] = useState(false)
  const [pixData, setPixData] = useState(null)
  const [planoSelecionado, setPlanoSelecionado] = useState(null)
  const [pagamentoStatus, setPagamentoStatus] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [erro, setErro] = useState('')
  const [mostrarHistorico, setMostrarHistorico] = useState(false)

  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    carregarDados()
  }, [])

  const carregarDados = async () => {
    try {
      const planosResult = await planosAPI.listar()
      if (planosResult.sucesso) setPlanos(planosResult.dados)

      if (isAdmin) {
        const histResult = await pagamentoAPI.historico()
        if (histResult.sucesso) setHistorico(histResult.dados)
      }
    } catch (err) {
      console.error('Erro:', err)
    } finally {
      setLoading(false)
    }
  }

  // Verificar pagamento a cada 5 segundos
  useEffect(() => {
    if (!pixData) return

    const interval = setInterval(async () => {
      try {
        const result = await pagamentoAPI.verificar(pixData.pagamentoId)

        if (result.sucesso && result.status === 'aprovado') {
          clearInterval(interval)
          setPagamentoStatus('aprovado')
          playSuccessSound()

          // Recarregar histórico
          const histResult = await pagamentoAPI.historico()
          if (histResult.sucesso) setHistorico(histResult.dados)

          setTimeout(() => {
            navigate('/pdv')
            window.location.reload() // Recarrega pra pegar novo plano
          }, 3000)
        }
      } catch (err) {
        console.error('Erro:', err)
      }
    }, 5000)

    const timeout = setTimeout(() => {
      clearInterval(interval)
      if (pagamentoStatus !== 'aprovado') {
        setErro('QR Code expirado. Tente novamente.')
        setPixData(null)
        setPlanoSelecionado(null)
      }
    }, 30 * 60 * 1000)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [pixData])

  const handleSelecionarPlano = async (plano) => {
    if (!user) {
      navigate('/cadastro')
      return
    }

    if (!isAdmin) {
      setErro('Apenas administradores podem assinar planos.')
      playErrorSound()
      return
    }

    setErro('')
    setLoadingPix(true)
    setPlanoSelecionado(plano)
    setPixData(null)
    setPagamentoStatus('')
    setCopiado(false)

    try {
      const result = await pagamentoAPI.gerarPix({
        planoId: plano.id,
        planoNome: plano.nome,
        valor: Number(plano.preco),
        meses: Number(plano.meses) || 1
      })

      if (!result.sucesso) throw new Error(result.message)
      setPixData(result)
    } catch (err) {
      setErro(err.message || 'Erro ao gerar PIX.')
      setPlanoSelecionado(null)
      playErrorSound()
    } finally {
      setLoadingPix(false)
    }
  }

  const handleCopiarPix = () => {
    if (!pixData?.pixCopiaECola) return

    navigator.clipboard.writeText(pixData.pixCopiaECola)
      .then(() => {
        setCopiado(true)
        setTimeout(() => setCopiado(false), 3000)
      })
      .catch(() => {
        const input = document.createElement('textarea')
        input.value = pixData.pixCopiaECola
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
        setCopiado(true)
        setTimeout(() => setCopiado(false), 3000)
      })
  }

  const handleFecharPix = () => {
    if (pagamentoStatus === 'aprovado') return
    setPixData(null)
    setPlanoSelecionado(null)
    setPagamentoStatus('')
  }

  const handleVerificarManual = async () => {
    if (!pixData?.pagamentoId) return

    try {
      const result = await pagamentoAPI.verificar(pixData.pagamentoId)
      if (result.sucesso && result.status === 'aprovado') {
        setPagamentoStatus('aprovado')
        playSuccessSound()
        setTimeout(() => {
          navigate('/pdv')
          window.location.reload()
        }, 3000)
      } else {
        setErro('Pagamento ainda não confirmado.')
        setTimeout(() => setErro(''), 5000)
      }
    } catch (err) {
      setErro('Erro ao verificar.')
    }
  }

  const getRecursos = (recursosStr) => {
    if (!recursosStr) return []
    return String(recursosStr).split('|')
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('pt-BR')
  }

  const formatPreco = (val) => {
    return Number(val).toFixed(2).replace('.', ',')
  }

  const getStatusPagamento = (status) => {
    const info = {
      aprovado: { cor: '#00B894', emoji: '✅', label: 'Aprovado' },
      pendente: { cor: '#FDCB6E', emoji: '⏳', label: 'Pendente' },
      cancelado: { cor: '#FF7675', emoji: '❌', label: 'Cancelado' }
    }
    return info[status] || { cor: '#888', emoji: '❓', label: status }
  }

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner"></div>
        <p>Carregando planos...</p>
      </div>
    )
  }

  return (
    <div className="planos-page">

      {/* HERO */}
      <div className="planos-hero">
        <div className="hero-content">
          <div className="hero-badge">🎉 7 dias grátis para testar</div>
          <h1>💎 Escolha seu Plano</h1>
          <p>Todos os planos com todas as funcionalidades!</p>
          <p className="hero-subtitle">A diferença é apenas o tempo de acesso</p>

          {user && isAdmin && user.plano && (
            <div className="plano-atual-hero">
              <span>Seu plano atual:</span>
              <strong>{user.plano}</strong>
              {user.planoVencimento && (
                <span>• Vence: <strong>{formatDate(user.planoVencimento)}</strong></span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="planos-container">

        {erro && <div className="planos-erro">⚠️ {erro}</div>}

        {/* TOGGLE HISTÓRICO */}
        {isAdmin && historico.length > 0 && (
          <div className="historico-toggle-area">
            <button
              className="historico-toggle"
              onClick={() => setMostrarHistorico(!mostrarHistorico)}
            >
              📊 {mostrarHistorico ? 'Ocultar' : 'Ver'} Histórico de Pagamentos ({historico.length})
            </button>
          </div>
        )}

        {/* HISTÓRICO */}
        {mostrarHistorico && isAdmin && (
          <div className="historico-section">
            <h3>📋 Histórico de Pagamentos</h3>
            <div className="historico-wrapper">
              <table className="historico-tabela">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Plano</th>
                    <th>Meses</th>
                    <th>Valor</th>
                    <th>Status</th>
                    <th>Vencimento</th>
                  </tr>
                </thead>
                <tbody>
                  {historico.map((p, i) => {
                    const statusInfo = getStatusPagamento(p.status)
                    return (
                      <tr key={p.id || i}>
                        <td>{formatDate(p.dataCriacao)}</td>
                        <td><strong>{p.planoNome}</strong></td>
                        <td>{p.meses || 1}</td>
                        <td className="valor-cell">R$ {formatPreco(p.valor)}</td>
                        <td>
                          <span
                            className="hist-status"
                            style={{
                              background: statusInfo.cor + '25',
                              color: statusInfo.cor
                            }}
                          >
                            {statusInfo.emoji} {statusInfo.label}
                          </span>
                        </td>
                        <td>{p.status === 'aprovado' ? formatDate(p.dataVencimento) : '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODAL PIX */}
        {(loadingPix || pixData) && (
          <div className="pix-overlay" onClick={(e) => {
            if (e.target === e.currentTarget) handleFecharPix()
          }}>
            <div className="pix-modal">

              {loadingPix && !pixData && (
                <div className="pix-loading">
                  <div className="spinner"></div>
                  <p>Gerando seu PIX...</p>
                  <span>Conectando com Mercado Pago</span>
                </div>
              )}

              {pixData && pagamentoStatus !== 'aprovado' && (
                <>
                  <button className="pix-fechar" onClick={handleFecharPix}>✕</button>

                  <div className="pix-header">
                    <h3>💳 Pagar com PIX</h3>
                    <p>Plano <strong>{planoSelecionado?.nome}</strong></p>
                    {pixData.meses > 1 && (
                      <p className="pix-periodo">
                        🎁 Acesso por {pixData.meses} meses
                      </p>
                    )}
                    <div className="pix-valor">
                      R$ {formatPreco(pixData.valor)}
                    </div>
                  </div>

                  <div className="pix-qrcode">
                    {pixData.qrCodeBase64 ? (
                      <img
                        src={`data:image/png;base64,${pixData.qrCodeBase64}`}
                        alt="QR Code PIX"
                      />
                    ) : (
                      <div className="qrcode-placeholder">
                        <span>📱</span>
                        <p>Use o código abaixo</p>
                      </div>
                    )}
                  </div>

                  <div className="pix-instrucoes">
                    <div className="pix-passo">
                      <span className="passo-num">1</span>
                      <span>Abra o app do seu banco</span>
                    </div>
                    <div className="pix-passo">
                      <span className="passo-num">2</span>
                      <span>Escaneie o QR Code ou copie o código</span>
                    </div>
                    <div className="pix-passo">
                      <span className="passo-num">3</span>
                      <span>Confirme o pagamento</span>
                    </div>
                  </div>

                  {pixData.pixCopiaECola && (
                    <div className="pix-copiacola">
                      <label>PIX Copia e Cola</label>
                      <div className="pix-copiacola-box">
                        <input
                          type="text"
                          value={pixData.pixCopiaECola}
                          readOnly
                          className="pix-input"
                          onClick={handleCopiarPix}
                        />
                        <button
                          className={`pix-copiar-btn ${copiado ? 'copiado' : ''}`}
                          onClick={handleCopiarPix}
                        >
                          {copiado ? '✅ Copiado!' : '📋 Copiar'}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="pix-verificando">
                    <div className="verificando-dot"></div>
                    <span>Aguardando confirmação...</span>
                  </div>

                  <button
                    className="pix-verificar-btn"
                    onClick={handleVerificarManual}
                  >
                    🔄 Já paguei, verificar agora
                  </button>

                  <p className="pix-validade">⏱ QR Code válido por 30 minutos</p>
                </>
              )}

              {pagamentoStatus === 'aprovado' && (
                <div className="pix-aprovado">
                  <div className="aprovado-icon">✅</div>
                  <h3>Pagamento Confirmado!</h3>
                  <p>Plano <strong>{planoSelecionado?.nome}</strong> ativado!</p>
                  <p className="aprovado-detalhe">
                    Válido por {planoSelecionado?.meses || 1} mês{(planoSelecionado?.meses || 1) > 1 ? 'es' : ''}.
                  </p>
                  <span>Redirecionando...</span>
                  <div className="aprovado-spinner"></div>
                </div>
              )}

            </div>
          </div>
        )}

        {/* CARDS DOS PLANOS */}
        <div className="planos-grid">
          {planos.map(plano => {
            const destaque = plano.destaque === true ||
              plano.destaque === 'TRUE' ||
              plano.destaque === 'true'
            const recursos = getRecursos(plano.recursos)
            const isPlanoAtual = user?.plano === plano.nome
            const meses = Number(plano.meses) || 1
            const precoMensal = Number(plano.precoMensalEquivalente || plano.preco)
            const economia = Number(plano.economia || 0)

            return (
              <div
                key={plano.id}
                className={`plano-card ${destaque ? 'destaque' : ''} ${isPlanoAtual ? 'atual' : ''}`}
              >
                {destaque && !isPlanoAtual && (
                  <div className="plano-badge">⭐ Mais Popular</div>
                )}
                {isPlanoAtual && (
                  <div className="plano-badge atual-badge">✅ Seu Plano Atual</div>
                )}

                {/* PERÍODO */}
                <div className="plano-periodo-badge">
                  {plano.periodo || 'Mensal'}
                </div>

                <div className="plano-header">
                  <h2>{plano.nome}</h2>
                  <p>{plano.descricao}</p>

                  <div className="plano-preco">
                    <span className="preco-cifrao">R$</span>
                    <span className="preco-valor">
                      {formatPreco(precoMensal)}
                    </span>
                    <span className="preco-periodo">/mês</span>
                  </div>

                  {meses > 1 && (
                    <div className="plano-preco-info">
                      <div className="preco-total">
                        💳 R$ {formatPreco(plano.preco)} por {meses} meses
                      </div>
                      {economia > 0 && (
                        <div className="preco-economia">
                          💰 Economize R$ {formatPreco(economia)}
                        </div>
                      )}
                    </div>
                  )}

                  {meses === 1 && (
                    <div className="plano-preco-info">
                      <div className="preco-total mensal">
                        🔄 Cobrança mensal
                      </div>
                    </div>
                  )}
                </div>

                <div className="plano-recursos">
                  <p className="recursos-titulo">✨ Tudo incluído:</p>
                  {recursos.map((recurso, i) => (
                    <div key={i} className="plano-recurso">
                      <span className="recurso-check">✓</span>
                      <span>{recurso}</span>
                    </div>
                  ))}
                </div>

                <div className="plano-footer">
                  {user && isAdmin ? (
                    <button
                      className={`plano-btn ${destaque ? 'btn-destaque' : ''}`}
                      onClick={() => handleSelecionarPlano(plano)}
                      disabled={loadingPix}
                    >
                      {loadingPix && planoSelecionado?.id === plano.id
                        ? '⏳ Gerando PIX...'
                        : isPlanoAtual
                          ? '🔄 Renovar Plano'
                          : '💳 Assinar com PIX'
                      }
                    </button>
                  ) : user && !isAdmin ? (
                    <div className="plano-btn-info">
                      ✂️ Plano gerenciado pelo administrador
                    </div>
                  ) : (
                    <button
                      onClick={() => navigate('/cadastro')}
                      className={`plano-btn ${destaque ? 'btn-destaque' : ''}`}
                    >
                      Começar Agora
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* INFO PIX */}
        <div className="planos-pix-info">
          <div className="pix-info-icon">⚡</div>
          <div>
            <h4>Pagamento via PIX INSTANTÂNEO</h4>
            <p>Aprovação em segundos! Seu plano é ativado automaticamente.</p>
          </div>
        </div>

        {/* FAQ */}
        <div className="planos-faq">
          <h2>Perguntas Frequentes</h2>
          <div className="faq-grid">
            {[
              { q: 'Como funciona o pagamento?', r: 'Geramos um PIX dinâmico via Mercado Pago. Após pagar, seu plano é ativado automaticamente!' },
              { q: 'Todos os planos têm as mesmas funcionalidades?', r: 'Sim! A única diferença é o tempo de acesso. Planos trimestrais e anuais tem desconto no valor mensal.' },
              { q: 'Posso cancelar quando quiser?', r: 'Sim! Você pode cancelar a renovação. O plano ficará ativo até o vencimento.' },
              { q: 'Como funciona o período grátis?', r: 'Você tem 7 dias para testar tudo. Sem cartão de crédito, sem cobrança.' },
              { q: 'Os funcionários pagam separado?', r: 'Não! O plano cobre toda a loja. Adicione quantos funcionários quiser.' },
              { q: 'E se o pagamento não confirmar?', r: 'Aguarde alguns minutos. Se persistir, entre em contato pelo suporte.' }
            ].map((item, i) => (
              <div key={i} className="faq-item">
                <h4>❓ {item.q}</h4>
                <p>{item.r}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}

export default Planos