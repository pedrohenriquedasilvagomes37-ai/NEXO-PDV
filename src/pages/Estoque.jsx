import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { produtosAPI } from '../services/api'
import { playSuccessSound, playErrorSound } from '../utils/sounds'
import './Estoque.css'

const Estoque = () => {
  const [produtos, setProdutos] = useState([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('todos')

  const [modalAberto, setModalAberto] = useState(false)
  const [produtoSelecionado, setProdutoSelecionado] = useState(null)
  const [tipoMovimento, setTipoMovimento] = useState('entrada')
  const [quantidade, setQuantidade] = useState('')
  const [motivo, setMotivo] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  const { isGerente } = useAuth()

  useEffect(() => {
    carregarProdutos()
  }, [])

  const carregarProdutos = async () => {
    try {
      const result = await produtosAPI.listar()
      if (result.sucesso) {
        setProdutos(result.dados)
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

  const abrirModal = (produto, tipo) => {
    setProdutoSelecionado(produto)
    setTipoMovimento(tipo)
    setQuantidade('')
    setMotivo('')
    setModalAberto(true)
  }

  const fecharModal = () => {
    setModalAberto(false)
    setProdutoSelecionado(null)
    setQuantidade('')
    setMotivo('')
  }

  const handleSalvar = async (e) => {
    e.preventDefault()

    if (!quantidade || Number(quantidade) <= 0) {
      mostrarMensagem('erro', 'Quantidade deve ser maior que zero!')
      playErrorSound()
      return
    }

    if (tipoMovimento === 'saida' && Number(quantidade) > produtoSelecionado.estoque) {
      mostrarMensagem('erro', `Estoque insuficiente! Disponível: ${produtoSelecionado.estoque}`)
      playErrorSound()
      return
    }

    setSalvando(true)

    try {
      const result = await produtosAPI.ajustarEstoque({
        id: produtoSelecionado.id,
        quantidade: Number(quantidade),
        tipo: tipoMovimento,
        motivo: motivo
      })

      if (result.sucesso) {
        playSuccessSound()
        mostrarMensagem('sucesso',
          tipoMovimento === 'entrada'
            ? `✅ ${quantidade} un. adicionadas! Novo estoque: ${result.novoEstoque}`
            : `✅ ${quantidade} un. removidas! Novo estoque: ${result.novoEstoque}`
        )
        fecharModal()
        carregarProdutos()
      } else {
        playErrorSound()
        mostrarMensagem('erro', result.message)
      }
    } catch (err) {
      mostrarMensagem('erro', 'Erro ao ajustar estoque.')
    } finally {
      setSalvando(false)
    }
  }

  // FILTROS
  const produtosFiltrados = produtos.filter(p => {
    if (busca.trim()) {
      const termo = busca.toLowerCase().trim()
      if (!p.nome.toLowerCase().includes(termo) &&
          !String(p.codigoBarras || '').includes(termo)) {
        return false
      }
    }

    if (filtro === 'baixo') {
      return p.estoque <= p.estoqueMinimo && p.estoqueMinimo > 0
    } else if (filtro === 'sem') {
      return p.estoque <= 0
    } else if (filtro === 'ok') {
      return p.estoque > p.estoqueMinimo || p.estoqueMinimo === 0
    }

    return true
  })

  // ESTATÍSTICAS
  const totalProdutos = produtos.length
  const estoqueBaixo = produtos.filter(p => p.estoque <= p.estoqueMinimo && p.estoqueMinimo > 0 && p.estoque > 0).length
  const semEstoque = produtos.filter(p => p.estoque <= 0).length
  const valorTotalEstoque = produtos.reduce((s, p) => s + (p.preco * p.estoque), 0)
  const valorCustoEstoque = produtos.reduce((s, p) => s + (p.precoCusto * p.estoque), 0)
  const totalUnidades = produtos.reduce((s, p) => s + p.estoque, 0)

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner"></div>
        <p>Carregando estoque...</p>
      </div>
    )
  }

  return (
    <div className="estoque-page">

      {/* TOAST */}
      {mensagem && (
        <div className={`estoque-toast ${mensagem.tipo}`}>
          {mensagem.texto}
        </div>
      )}

      {/* HEADER */}
      <div className="estoque-header">
        <div>
          <h1>📊 Controle de Estoque</h1>
          <p>Gerencie entradas e saídas de produtos</p>
        </div>
      </div>

      {/* CARDS DE ESTATÍSTICAS */}
      <div className="estoque-stats">
        <div className="stat-card" style={{ borderTopColor: 'var(--info)' }}>
          <div className="stat-icon">📦</div>
          <div className="stat-info">
            <div className="stat-valor">{totalProdutos}</div>
            <div className="stat-label">Total de Produtos</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: 'var(--primary)' }}>
          <div className="stat-icon">🏷️</div>
          <div className="stat-info">
            <div className="stat-valor">{totalUnidades}</div>
            <div className="stat-label">Total Unidades</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: 'var(--warning)' }}>
          <div className="stat-icon">⚠️</div>
          <div className="stat-info">
            <div className="stat-valor">{estoqueBaixo}</div>
            <div className="stat-label">Estoque Baixo</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: 'var(--danger)' }}>
          <div className="stat-icon">❌</div>
          <div className="stat-info">
            <div className="stat-valor">{semEstoque}</div>
            <div className="stat-label">Sem Estoque</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: 'var(--success)' }}>
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <div className="stat-valor">R$ {valorTotalEstoque.toFixed(2).replace('.', ',')}</div>
            <div className="stat-label">Valor de Venda</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: '#74b9ff' }}>
          <div className="stat-icon">💵</div>
          <div className="stat-info">
            <div className="stat-valor">R$ {valorCustoEstoque.toFixed(2).replace('.', ',')}</div>
            <div className="stat-label">Valor de Custo</div>
          </div>
        </div>
      </div>

      {/* FILTROS */}
      <div className="estoque-filtros">
        <input
          type="text"
          placeholder="🔍 Buscar produto..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="filtro-busca"
        />

        <div className="filtro-tabs">
          <button
            className={`filtro-tab ${filtro === 'todos' ? 'ativo' : ''}`}
            onClick={() => setFiltro('todos')}
          >
            📊 Todos ({produtos.length})
          </button>
          <button
            className={`filtro-tab ${filtro === 'ok' ? 'ativo' : ''}`}
            onClick={() => setFiltro('ok')}
          >
            ✅ Normal ({produtos.filter(p => p.estoque > p.estoqueMinimo || p.estoqueMinimo === 0).length})
          </button>
          <button
            className={`filtro-tab ${filtro === 'baixo' ? 'ativo' : ''}`}
            onClick={() => setFiltro('baixo')}
          >
            ⚠️ Baixo ({estoqueBaixo})
          </button>
          <button
            className={`filtro-tab ${filtro === 'sem' ? 'ativo' : ''}`}
            onClick={() => setFiltro('sem')}
          >
            ❌ Sem estoque ({semEstoque})
          </button>
        </div>
      </div>

      {/* ALERTA DE ESTOQUE BAIXO */}
      {(estoqueBaixo > 0 || semEstoque > 0) && filtro === 'todos' && (
        <div className="alerta-estoque">
          <div className="alerta-icon">⚠️</div>
          <div className="alerta-info">
            <strong>Atenção!</strong>
            <p>
              {semEstoque > 0 && `${semEstoque} produto(s) sem estoque. `}
              {estoqueBaixo > 0 && `${estoqueBaixo} produto(s) com estoque baixo.`}
            </p>
          </div>
          <button className="alerta-btn" onClick={() => setFiltro('baixo')}>
            Ver produtos →
          </button>
        </div>
      )}

      {/* LISTA */}
      {produtosFiltrados.length === 0 ? (
        <div className="estoque-vazio">
          <span>📊</span>
          <h3>Nenhum produto encontrado</h3>
          <p>Tente ajustar os filtros</p>
        </div>
      ) : (
        <div className="estoque-tabela-wrapper">
          <table className="estoque-tabela">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Categoria</th>
                <th>Estoque</th>
                <th>Mínimo</th>
                <th>Valor Total</th>
                <th>Status</th>
                {isGerente && <th>Ações</th>}
              </tr>
            </thead>
            <tbody>
              {produtosFiltrados.map(produto => {
                const semEst = produto.estoque <= 0
                const baixo = produto.estoque <= produto.estoqueMinimo && produto.estoqueMinimo > 0 && !semEst
                const valorTotal = produto.preco * produto.estoque

                return (
                  <tr key={produto.id} className={semEst ? 'sem-estoque' : baixo ? 'estoque-baixo' : ''}>
                    <td>
                      <div className="produto-info-cel">
                        <strong>{produto.nome}</strong>
                        {produto.codigoBarras && (
                          <span className="produto-cod">🏷️ {produto.codigoBarras}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="categoria-badge">
                        {produto.categoria || 'Geral'}
                      </span>
                    </td>
                    <td>
                      <div className="estoque-celula">
                        <span className="estoque-numero">{produto.estoque}</span>
                        <span className="estoque-un">un.</span>
                      </div>
                    </td>
                    <td>
                      <span className="estoque-minimo-cel">
                        {produto.estoqueMinimo || '-'}
                      </span>
                    </td>
                    <td>
                      <strong className="valor-total-cel">
                        R$ {valorTotal.toFixed(2).replace('.', ',')}
                      </strong>
                    </td>
                    <td>
                      {semEst ? (
                        <span className="status-badge sem">❌ Sem estoque</span>
                      ) : baixo ? (
                        <span className="status-badge baixo">⚠️ Baixo</span>
                      ) : (
                        <span className="status-badge ok">✅ Normal</span>
                      )}
                    </td>
                    {isGerente && (
                      <td>
                        <div className="acoes-cel">
                          <button
                            className="btn-entrada"
                            onClick={() => abrirModal(produto, 'entrada')}
                            title="Adicionar estoque"
                          >
                            ⬆️ Entrada
                          </button>
                          <button
                            className="btn-saida"
                            onClick={() => abrirModal(produto, 'saida')}
                            title="Remover estoque"
                            disabled={produto.estoque <= 0}
                          >
                            ⬇️ Saída
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL DE MOVIMENTAÇÃO */}
      {modalAberto && produtoSelecionado && (
        <div className="estoque-modal-overlay" onClick={(e) => {
          if (e.target === e.currentTarget) fecharModal()
        }}>
          <div className="estoque-modal">
            <div className={`estoque-modal-header ${tipoMovimento}`}>
              <h2>
                {tipoMovimento === 'entrada' ? '⬆️ Entrada de Estoque' : '⬇️ Saída de Estoque'}
              </h2>
              <button className="modal-fechar" onClick={fecharModal}>✕</button>
            </div>

            <div className="estoque-modal-body">

              {/* INFO DO PRODUTO */}
              <div className="produto-modal-info">
                <strong>{produtoSelecionado.nome}</strong>
                {produtoSelecionado.codigoBarras && (
                  <span>🏷️ {produtoSelecionado.codigoBarras}</span>
                )}
                <div className="estoque-atual">
                  Estoque atual: <strong>{produtoSelecionado.estoque} un.</strong>
                </div>
              </div>

              <form onSubmit={handleSalvar}>

                <div className="form-group">
                  <label>Quantidade *</label>
                  <input
                    type="number"
                    min="1"
                    max={tipoMovimento === 'saida' ? produtoSelecionado.estoque : undefined}
                    value={quantidade}
                    onChange={(e) => setQuantidade(e.target.value)}
                    placeholder="0"
                    required
                    autoFocus
                    className="quantidade-input"
                  />
                </div>

                <div className="form-group">
                  <label>Motivo (opcional)</label>
                  <select
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                  >
                    <option value="">Selecione...</option>
                    {tipoMovimento === 'entrada' ? (
                      <>
                        <option value="compra">📦 Compra de fornecedor</option>
                        <option value="devolucao">↩️ Devolução de cliente</option>
                        <option value="ajuste">🔧 Ajuste de inventário</option>
                        <option value="transferencia">🚚 Transferência</option>
                      </>
                    ) : (
                      <>
                        <option value="perda">💔 Perda/Quebra</option>
                        <option value="vencimento">📅 Vencimento</option>
                        <option value="ajuste">🔧 Ajuste de inventário</option>
                        <option value="transferencia">🚚 Transferência</option>
                        <option value="uso_proprio">🏠 Uso próprio</option>
                      </>
                    )}
                  </select>
                </div>

                {/* PREVIEW */}
                {quantidade && Number(quantidade) > 0 && (
                  <div className={`preview-movimento ${tipoMovimento}`}>
                    <div className="preview-linha">
                      <span>Estoque atual:</span>
                      <strong>{produtoSelecionado.estoque} un.</strong>
                    </div>
                    <div className="preview-linha">
                      <span>{tipoMovimento === 'entrada' ? '+ Adicionar:' : '- Remover:'}</span>
                      <strong>{quantidade} un.</strong>
                    </div>
                    <div className="preview-linha total">
                      <span>Novo estoque:</span>
                      <strong className="novo-estoque">
                        {tipoMovimento === 'entrada'
                          ? produtoSelecionado.estoque + Number(quantidade)
                          : produtoSelecionado.estoque - Number(quantidade)
                        } un.
                      </strong>
                    </div>
                  </div>
                )}

                <div className="modal-acoes">
                  <button type="button" className="btn-cancelar-modal" onClick={fecharModal}>
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className={`btn-confirmar ${tipoMovimento}`}
                    disabled={salvando || !quantidade}
                  >
                    {salvando ? '⏳ Salvando...' : `✅ Confirmar ${tipoMovimento === 'entrada' ? 'Entrada' : 'Saída'}`}
                  </button>
                </div>

              </form>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default Estoque