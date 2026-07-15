import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { produtosAPI } from '../services/api'
import { playSuccessSound, playErrorSound } from '../utils/sounds'
import './Produtos.css'

const Produtos = () => {
  const [produtos, setProdutos] = useState([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [filtroCategoria, setFiltroCategoria] = useState('todas')
  const [filtroEstoque, setFiltroEstoque] = useState('todos')

  const [modalAberto, setModalAberto] = useState(false)
  const [modoEdicao, setModoEdicao] = useState(false)
  const [produtoEditando, setProdutoEditando] = useState(null)
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  const [formData, setFormData] = useState({
    nome: '',
    codigoBarras: '',
    preco: '',
    precoCusto: '',
    estoque: '',
    estoqueMinimo: '',
    categoria: '',
    descricao: ''
  })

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

  const abrirModalNovo = () => {
    setModoEdicao(false)
    setProdutoEditando(null)
    setFormData({
      nome: '',
      codigoBarras: '',
      preco: '',
      precoCusto: '',
      estoque: '',
      estoqueMinimo: '',
      categoria: '',
      descricao: ''
    })
    setModalAberto(true)
  }

  const abrirModalEditar = (produto) => {
    setModoEdicao(true)
    setProdutoEditando(produto)
    setFormData({
      nome: produto.nome || '',
      codigoBarras: produto.codigoBarras || '',
      preco: produto.preco || '',
      precoCusto: produto.precoCusto || '',
      estoque: produto.estoque || '',
      estoqueMinimo: produto.estoqueMinimo || '',
      categoria: produto.categoria || '',
      descricao: produto.descricao || ''
    })
    setModalAberto(true)
  }

  const fecharModal = () => {
    setModalAberto(false)
    setProdutoEditando(null)
    setFormData({
      nome: '', codigoBarras: '', preco: '', precoCusto: '',
      estoque: '', estoqueMinimo: '', categoria: '', descricao: ''
    })
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSalvar = async (e) => {
    e.preventDefault()

    if (!formData.nome || !formData.preco) {
      mostrarMensagem('erro', 'Nome e preço são obrigatórios!')
      playErrorSound()
      return
    }

    if (Number(formData.preco) <= 0) {
      mostrarMensagem('erro', 'Preço deve ser maior que zero!')
      playErrorSound()
      return
    }

    setSalvando(true)

    try {
      let result
      if (modoEdicao) {
        result = await produtosAPI.atualizar({
          id: produtoEditando.id,
          ...formData
        })
      } else {
        result = await produtosAPI.criar(formData)
      }

      if (result.sucesso) {
        playSuccessSound()
        mostrarMensagem('sucesso', modoEdicao ? '✅ Produto atualizado!' : '✅ Produto cadastrado!')
        fecharModal()
        carregarProdutos()
      } else {
        playErrorSound()
        mostrarMensagem('erro', result.message || 'Erro ao salvar.')
      }
    } catch (err) {
      mostrarMensagem('erro', 'Erro ao salvar produto.')
    } finally {
      setSalvando(false)
    }
  }

  const handleExcluir = async (produto) => {
    if (!window.confirm(`Excluir "${produto.nome}"?\n\nEsta ação não pode ser desfeita!`)) return

    try {
      const result = await produtosAPI.deletar(produto.id)
      if (result.sucesso) {
        playSuccessSound()
        mostrarMensagem('sucesso', '✅ Produto excluído!')
        carregarProdutos()
      } else {
        playErrorSound()
        mostrarMensagem('erro', result.message)
      }
    } catch (err) {
      mostrarMensagem('erro', 'Erro ao excluir.')
    }
  }

  // FILTROS
  const categorias = [...new Set(produtos.map(p => p.categoria).filter(Boolean))]

  const produtosFiltrados = produtos.filter(p => {
    // Busca
    if (busca.trim()) {
      const termo = busca.toLowerCase().trim()
      if (!p.nome.toLowerCase().includes(termo) &&
          !String(p.codigoBarras || '').includes(termo)) {
        return false
      }
    }

    // Categoria
    if (filtroCategoria !== 'todas' && p.categoria !== filtroCategoria) {
      return false
    }

    // Estoque
    if (filtroEstoque === 'baixo') {
      if (p.estoque > p.estoqueMinimo || p.estoqueMinimo === 0) return false
    } else if (filtroEstoque === 'sem') {
      if (p.estoque > 0) return false
    }

    return true
  })

  // ESTATÍSTICAS
  const totalProdutos = produtos.length
  const totalEstoqueBaixo = produtos.filter(p => p.estoque <= p.estoqueMinimo && p.estoqueMinimo > 0).length
  const totalSemEstoque = produtos.filter(p => p.estoque <= 0).length
  const valorEstoque = produtos.reduce((s, p) => s + (p.preco * p.estoque), 0)

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner"></div>
        <p>Carregando produtos...</p>
      </div>
    )
  }

  return (
    <div className="produtos-page">

      {/* TOAST */}
      {mensagem && (
        <div className={`produtos-toast ${mensagem.tipo}`}>
          {mensagem.texto}
        </div>
      )}

      {/* HEADER */}
      <div className="produtos-header">
        <div>
          <h1>📦 Produtos</h1>
          <p>Gerencie todos os produtos da sua loja</p>
        </div>

        {isGerente && (
          <button className="produtos-btn-novo" onClick={abrirModalNovo}>
            ➕ Novo Produto
          </button>
        )}
      </div>

      {/* CARDS DE ESTATÍSTICAS */}
      <div className="produtos-stats">
        <div className="stat-card">
          <div className="stat-icon">📦</div>
          <div className="stat-info">
            <div className="stat-valor">{totalProdutos}</div>
            <div className="stat-label">Total de Produtos</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: 'var(--warning)' }}>
          <div className="stat-icon">⚠️</div>
          <div className="stat-info">
            <div className="stat-valor">{totalEstoqueBaixo}</div>
            <div className="stat-label">Estoque Baixo</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: 'var(--danger)' }}>
          <div className="stat-icon">❌</div>
          <div className="stat-info">
            <div className="stat-valor">{totalSemEstoque}</div>
            <div className="stat-label">Sem Estoque</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: 'var(--success)' }}>
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <div className="stat-valor">R$ {valorEstoque.toFixed(2).replace('.', ',')}</div>
            <div className="stat-label">Valor em Estoque</div>
          </div>
        </div>
      </div>

      {/* FILTROS */}
      <div className="produtos-filtros">
        <input
          type="text"
          placeholder="🔍 Buscar por nome ou código..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="filtro-busca"
        />

        <select
          value={filtroCategoria}
          onChange={(e) => setFiltroCategoria(e.target.value)}
          className="filtro-select"
        >
          <option value="todas">📁 Todas categorias</option>
          {categorias.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        <select
          value={filtroEstoque}
          onChange={(e) => setFiltroEstoque(e.target.value)}
          className="filtro-select"
        >
          <option value="todos">📊 Todos estoques</option>
          <option value="baixo">⚠️ Estoque baixo</option>
          <option value="sem">❌ Sem estoque</option>
        </select>
      </div>

      {/* LISTA DE PRODUTOS */}
      {produtosFiltrados.length === 0 ? (
        <div className="produtos-vazio">
          {produtos.length === 0 ? (
            <>
              <span>📦</span>
              <h3>Nenhum produto cadastrado</h3>
              <p>Comece cadastrando seu primeiro produto!</p>
              {isGerente && (
                <button className="produtos-btn-novo" onClick={abrirModalNovo} style={{ marginTop: '1rem' }}>
                  ➕ Cadastrar Primeiro Produto
                </button>
              )}
            </>
          ) : (
            <>
              <span>🔍</span>
              <h3>Nenhum produto encontrado</h3>
              <p>Tente ajustar os filtros</p>
            </>
          )}
        </div>
      ) : (
        <div className="produtos-grid">
          {produtosFiltrados.map(produto => {
            const semEstoque = produto.estoque <= 0
            const estoqueBaixo = produto.estoque <= produto.estoqueMinimo && produto.estoqueMinimo > 0
            const margem = produto.precoCusto > 0
              ? ((produto.preco - produto.precoCusto) / produto.preco * 100).toFixed(0)
              : 0

            return (
              <div key={produto.id} className="produto-card">
                <div className="produto-card-header">
                  <h3>{produto.nome}</h3>
                  {produto.categoria && (
                    <span className="produto-categoria">📁 {produto.categoria}</span>
                  )}
                </div>

                {produto.codigoBarras && (
                  <div className="produto-codigo">
                    🏷️ {produto.codigoBarras}
                  </div>
                )}

                {produto.descricao && (
                  <div className="produto-descricao">
                    {produto.descricao}
                  </div>
                )}

                <div className="produto-precos">
                  <div className="produto-preco-info">
                    <span className="preco-label">Venda</span>
                    <span className="preco-venda">
                      R$ {Number(produto.preco).toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                  {produto.precoCusto > 0 && (
                    <div className="produto-preco-info">
                      <span className="preco-label">Custo</span>
                      <span className="preco-custo">
                        R$ {Number(produto.precoCusto).toFixed(2).replace('.', ',')}
                      </span>
                    </div>
                  )}
                  {margem > 0 && (
                    <div className="produto-preco-info">
                      <span className="preco-label">Margem</span>
                      <span className="preco-margem">
                        {margem}%
                      </span>
                    </div>
                  )}
                </div>

                <div className={`produto-estoque ${semEstoque ? 'sem-estoque' : estoqueBaixo ? 'estoque-baixo' : ''}`}>
                  <div className="estoque-info">
                    <span className="estoque-label">📦 Estoque:</span>
                    <span className="estoque-valor">{produto.estoque} un.</span>
                  </div>
                  {produto.estoqueMinimo > 0 && (
                    <div className="estoque-minimo">
                      Mínimo: {produto.estoqueMinimo}
                    </div>
                  )}
                  {semEstoque && <div className="estoque-alerta">❌ Sem estoque!</div>}
                  {estoqueBaixo && !semEstoque && <div className="estoque-alerta">⚠️ Estoque baixo</div>}
                </div>

                {isGerente && (
                  <div className="produto-acoes">
                    <button
                      className="produto-btn-editar"
                      onClick={() => abrirModalEditar(produto)}
                    >
                      ✏️ Editar
                    </button>
                    <button
                      className="produto-btn-excluir"
                      onClick={() => handleExcluir(produto)}
                    >
                      🗑️
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* MODAL */}
      {modalAberto && (
        <div className="produto-modal-overlay" onClick={(e) => {
          if (e.target === e.currentTarget) fecharModal()
        }}>
          <div className="produto-modal">
            <div className="produto-modal-header">
              <h2>{modoEdicao ? '✏️ Editar Produto' : '➕ Novo Produto'}</h2>
              <button className="produto-modal-fechar" onClick={fecharModal}>✕</button>
            </div>

            <form onSubmit={handleSalvar} className="produto-form">

              <div className="form-group">
                <label>Nome do Produto *</label>
                <input
                  type="text"
                  name="nome"
                  placeholder="Ex: Coca-Cola 2L"
                  value={formData.nome}
                  onChange={handleChange}
                  required
                  autoFocus
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Código de Barras</label>
                  <input
                    type="text"
                    name="codigoBarras"
                    placeholder="Ex: 7891234567890"
                    value={formData.codigoBarras}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>Categoria</label>
                  <input
                    type="text"
                    name="categoria"
                    placeholder="Ex: Bebidas"
                    value={formData.categoria}
                    onChange={handleChange}
                    list="categorias-list"
                  />
                  <datalist id="categorias-list">
                    {categorias.map(cat => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Preço de Venda (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    name="preco"
                    placeholder="0,00"
                    value={formData.preco}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Preço de Custo (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    name="precoCusto"
                    placeholder="0,00"
                    value={formData.precoCusto}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Estoque Atual</label>
                  <input
                    type="number"
                    min="0"
                    name="estoque"
                    placeholder="0"
                    value={formData.estoque}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>Estoque Mínimo (alerta)</label>
                  <input
                    type="number"
                    min="0"
                    name="estoqueMinimo"
                    placeholder="0"
                    value={formData.estoqueMinimo}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Descrição (opcional)</label>
                <textarea
                  name="descricao"
                  placeholder="Detalhes sobre o produto..."
                  value={formData.descricao}
                  onChange={handleChange}
                  rows="3"
                />
              </div>

              {/* Preview */}
              {formData.nome && formData.preco && (
                <div className="produto-preview">
                  <strong>📋 Preview:</strong>
                  <div className="preview-info">
                    <span>{formData.nome}</span>
                    <span className="preview-preco">
                      R$ {Number(formData.preco).toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                  {formData.precoCusto && Number(formData.precoCusto) > 0 && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--text2)', marginTop: '5px' }}>
                      Margem: {((formData.preco - formData.precoCusto) / formData.preco * 100).toFixed(0)}%
                      • Lucro: R$ {(formData.preco - formData.precoCusto).toFixed(2).replace('.', ',')}
                    </div>
                  )}
                </div>
              )}

              <div className="produto-modal-acoes">
                <button type="button" className="btn-cancelar" onClick={fecharModal}>
                  Cancelar
                </button>
                <button type="submit" className="btn-salvar" disabled={salvando}>
                  {salvando ? '⏳ Salvando...' : (modoEdicao ? '✅ Atualizar' : '✅ Cadastrar')}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  )
}

export default Produtos