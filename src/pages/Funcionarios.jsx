import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { funcionariosAPI } from '../services/api'
import { playSuccessSound, playErrorSound } from '../utils/sounds'
import './Funcionarios.css'

const Funcionarios = () => {
  const [funcionarios, setFuncionarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [filtroCargo, setFiltroCargo] = useState('todos')

  const [modalAberto, setModalAberto] = useState(false)
  const [modoEdicao, setModoEdicao] = useState(false)
  const [funcEditando, setFuncEditando] = useState(null)
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    telefone: '',
    senha: '',
    cargo: 'vendedor'
  })

  const { user, isGerente } = useAuth()

  useEffect(() => {
    carregarFuncionarios()
  }, [])

  const carregarFuncionarios = async () => {
    try {
      const result = await funcionariosAPI.listar()
      if (result.sucesso) {
        setFuncionarios(result.dados)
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
    setFuncEditando(null)
    setFormData({
      nome: '',
      email: '',
      telefone: '',
      senha: '',
      cargo: 'vendedor'
    })
    setModalAberto(true)
  }

  const abrirModalEditar = (func) => {
    setModoEdicao(true)
    setFuncEditando(func)
    setFormData({
      nome: func.nome || '',
      email: func.email || '',
      telefone: func.telefone || '',
      senha: '', // senha vazia na edição
      cargo: func.cargo || 'vendedor'
    })
    setModalAberto(true)
  }

  const fecharModal = () => {
    setModalAberto(false)
    setFuncEditando(null)
    setFormData({
      nome: '', email: '', telefone: '', senha: '', cargo: 'vendedor'
    })
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSalvar = async (e) => {
    e.preventDefault()

    if (!formData.nome || !formData.email) {
      mostrarMensagem('erro', 'Nome e email são obrigatórios!')
      playErrorSound()
      return
    }

    if (!modoEdicao && (!formData.senha || formData.senha.length < 6)) {
      mostrarMensagem('erro', 'Senha deve ter mínimo 6 caracteres!')
      playErrorSound()
      return
    }

    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!regexEmail.test(formData.email)) {
      mostrarMensagem('erro', 'Email inválido!')
      playErrorSound()
      return
    }

    setSalvando(true)

    try {
      let result
      if (modoEdicao) {
        result = await funcionariosAPI.atualizar({
          id: funcEditando.id,
          nome: formData.nome,
          telefone: formData.telefone,
          cargo: formData.cargo
        })
      } else {
        result = await funcionariosAPI.criar(formData)
      }

      if (result.sucesso) {
        playSuccessSound()
        mostrarMensagem('sucesso',
          modoEdicao
            ? '✅ Funcionário atualizado!'
            : '✅ Funcionário cadastrado com sucesso!'
        )
        fecharModal()
        carregarFuncionarios()
      } else {
        playErrorSound()
        mostrarMensagem('erro', result.message)
      }
    } catch (err) {
      mostrarMensagem('erro', 'Erro ao salvar funcionário.')
    } finally {
      setSalvando(false)
    }
  }

  const handleAlterarStatus = async (func) => {
    const novoStatus = !(func.ativo === true || func.ativo === 'TRUE' || func.ativo === 'true')
    const acao = novoStatus ? 'ATIVAR' : 'DESATIVAR'

    if (!window.confirm(`Tem certeza que deseja ${acao} ${func.nome}?`)) return

    try {
      const result = await funcionariosAPI.atualizar({
        id: func.id,
        ativo: novoStatus
      })

      if (result.sucesso) {
        playSuccessSound()
        mostrarMensagem('sucesso', `✅ Funcionário ${novoStatus ? 'ativado' : 'desativado'}!`)
        carregarFuncionarios()
      } else {
        playErrorSound()
        mostrarMensagem('erro', result.message)
      }
    } catch (err) {
      mostrarMensagem('erro', 'Erro ao alterar status.')
    }
  }

  const handleExcluir = async (func) => {
    if (!window.confirm(`⚠️ ATENÇÃO!\n\nDeseja realmente EXCLUIR ${func.nome}?\n\nEsta ação não pode ser desfeita!`)) return

    try {
      const result = await funcionariosAPI.deletar(func.id)
      if (result.sucesso) {
        playSuccessSound()
        mostrarMensagem('sucesso', '✅ Funcionário removido!')
        carregarFuncionarios()
      } else {
        playErrorSound()
        mostrarMensagem('erro', result.message)
      }
    } catch (err) {
      mostrarMensagem('erro', 'Erro ao excluir.')
    }
  }

  // FILTROS
  const funcionariosFiltrados = funcionarios.filter(f => {
    if (busca.trim()) {
      const termo = busca.toLowerCase().trim()
      if (!f.nome.toLowerCase().includes(termo) &&
          !f.email.toLowerCase().includes(termo)) {
        return false
      }
    }

    if (filtroCargo !== 'todos' && f.cargo !== filtroCargo) {
      return false
    }

    return true
  })

  // ESTATÍSTICAS
  const totalFuncionarios = funcionarios.length
  const admins = funcionarios.filter(f => f.cargo === 'admin').length
  const gerentes = funcionarios.filter(f => f.cargo === 'gerente').length
  const vendedores = funcionarios.filter(f => f.cargo === 'vendedor').length
  const ativos = funcionarios.filter(f => f.ativo === true || f.ativo === 'TRUE' || f.ativo === 'true').length

  const getCargoInfo = (cargo) => {
    const info = {
      admin: { label: '👑 Admin', cor: '#A29BFE', desc: 'Acesso total' },
      gerente: { label: '💼 Gerente', cor: '#00CEC9', desc: 'Gestão completa' },
      vendedor: { label: '👤 Vendedor', cor: '#74B9FF', desc: 'Apenas vendas' }
    }
    return info[cargo] || info.vendedor
  }

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner"></div>
        <p>Carregando funcionários...</p>
      </div>
    )
  }

  return (
    <div className="funcionarios-page">

      {/* TOAST */}
      {mensagem && (
        <div className={`func-toast ${mensagem.tipo}`}>
          {mensagem.texto}
        </div>
      )}

      {/* HEADER */}
      <div className="func-header">
        <div>
          <h1>👥 Funcionários</h1>
          <p>Gerencie sua equipe de trabalho</p>
        </div>

        {isGerente && (
          <button className="btn-novo-func" onClick={abrirModalNovo}>
            ➕ Novo Funcionário
          </button>
        )}
      </div>

      {/* STATS */}
      <div className="func-stats">
        <div className="stat-card" style={{ borderTopColor: 'var(--primary)' }}>
          <div className="stat-icon">👥</div>
          <div className="stat-info">
            <div className="stat-valor">{totalFuncionarios}</div>
            <div className="stat-label">Total</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: '#A29BFE' }}>
          <div className="stat-icon">👑</div>
          <div className="stat-info">
            <div className="stat-valor">{admins}</div>
            <div className="stat-label">Administradores</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: '#00CEC9' }}>
          <div className="stat-icon">💼</div>
          <div className="stat-info">
            <div className="stat-valor">{gerentes}</div>
            <div className="stat-label">Gerentes</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: '#74B9FF' }}>
          <div className="stat-icon">👤</div>
          <div className="stat-info">
            <div className="stat-valor">{vendedores}</div>
            <div className="stat-label">Vendedores</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderTopColor: 'var(--success)' }}>
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <div className="stat-valor">{ativos}</div>
            <div className="stat-label">Ativos</div>
          </div>
        </div>
      </div>

      {/* FILTROS */}
      <div className="func-filtros">
        <input
          type="text"
          placeholder="🔍 Buscar por nome ou email..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="filtro-busca"
        />

        <select
          value={filtroCargo}
          onChange={(e) => setFiltroCargo(e.target.value)}
          className="filtro-select"
        >
          <option value="todos">👥 Todos cargos</option>
          <option value="admin">👑 Admin</option>
          <option value="gerente">💼 Gerentes</option>
          <option value="vendedor">👤 Vendedores</option>
        </select>
      </div>

      {/* LISTA */}
      {funcionariosFiltrados.length === 0 ? (
        <div className="func-vazio">
          <span>👥</span>
          <h3>Nenhum funcionário encontrado</h3>
          {funcionarios.length === 0 ? (
            <>
              <p>Comece cadastrando seu primeiro funcionário!</p>
              {isGerente && (
                <button className="btn-novo-func" onClick={abrirModalNovo} style={{ marginTop: '1rem' }}>
                  ➕ Cadastrar Primeiro
                </button>
              )}
            </>
          ) : (
            <p>Tente ajustar os filtros</p>
          )}
        </div>
      ) : (
        <div className="func-grid">
          {funcionariosFiltrados.map(func => {
            const cargoInfo = getCargoInfo(func.cargo)
            const ativo = func.ativo === true || func.ativo === 'TRUE' || func.ativo === 'true'
            const ehUsuarioAtual = func.id === user?.id
            const ehAdmin = func.cargo === 'admin'

            return (
              <div
                key={func.id}
                className={`func-card ${!ativo ? 'inativo' : ''}`}
              >
                {ehUsuarioAtual && (
                  <div className="func-badge-eu">👤 Você</div>
                )}

                <div className="func-avatar" style={{ background: `linear-gradient(135deg, ${cargoInfo.cor}, ${cargoInfo.cor}cc)` }}>
                  {func.nome.charAt(0).toUpperCase()}
                </div>

                <div className="func-info">
                  <h3>{func.nome}</h3>
                  <span
                    className="func-cargo"
                    style={{ background: `${cargoInfo.cor}25`, color: cargoInfo.cor }}
                  >
                    {cargoInfo.label}
                  </span>

                  <div className="func-detalhes">
                    <div className="func-detalhe">
                      <span>📧</span>
                      <span>{func.email}</span>
                    </div>
                    {func.telefone && (
                      <div className="func-detalhe">
                        <span>📱</span>
                        <span>{func.telefone}</span>
                      </div>
                    )}
                  </div>

                  <div className="func-status">
                    {ativo ? (
                      <span className="status-ativo">✅ Ativo</span>
                    ) : (
                      <span className="status-inativo">⛔ Inativo</span>
                    )}
                  </div>
                </div>

                {isGerente && !ehUsuarioAtual && !ehAdmin && (
                  <div className="func-acoes">
                    <button
                      className="btn-acao editar"
                      onClick={() => abrirModalEditar(func)}
                      title="Editar"
                    >
                      ✏️ Editar
                    </button>

                    <button
                      className={`btn-acao ${ativo ? 'desativar' : 'ativar'}`}
                      onClick={() => handleAlterarStatus(func)}
                      title={ativo ? 'Desativar' : 'Ativar'}
                    >
                      {ativo ? '⛔' : '✅'}
                    </button>

                    <button
                      className="btn-acao excluir"
                      onClick={() => handleExcluir(func)}
                      title="Excluir"
                    >
                      🗑️
                    </button>
                  </div>
                )}

                {ehAdmin && !ehUsuarioAtual && (
                  <div className="func-aviso-admin">
                    👑 Admin não pode ser alterado
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* MODAL */}
      {modalAberto && (
        <div className="func-modal-overlay" onClick={(e) => {
          if (e.target === e.currentTarget) fecharModal()
        }}>
          <div className="func-modal">
            <div className="func-modal-header">
              <h2>{modoEdicao ? '✏️ Editar Funcionário' : '➕ Novo Funcionário'}</h2>
              <button className="modal-fechar" onClick={fecharModal}>✕</button>
            </div>

            <form onSubmit={handleSalvar} className="func-form">

              <div className="form-group">
                <label>👤 Nome Completo *</label>
                <input
                  type="text"
                  name="nome"
                  placeholder="Ex: João da Silva"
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
                  placeholder="email@empresa.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  disabled={modoEdicao}
                />
                {modoEdicao && (
                  <small style={{ color: 'var(--text3)', fontSize: '0.78rem', marginTop: '0.3rem', display: 'block' }}>
                    💡 Email não pode ser alterado
                  </small>
                )}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>📱 Telefone</label>
                  <input
                    type="tel"
                    name="telefone"
                    placeholder="(11) 99999-9999"
                    value={formData.telefone}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>💼 Cargo *</label>
                  <select
                    name="cargo"
                    value={formData.cargo}
                    onChange={handleChange}
                    required
                  >
                    <option value="vendedor">👤 Vendedor</option>
                    <option value="gerente">💼 Gerente</option>
                  </select>
                </div>
              </div>

              {!modoEdicao && (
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
              )}

              {/* INFO DE PERMISSÕES */}
              <div className="permissoes-info">
                <h4>🛡️ Permissões do Cargo:</h4>
                {formData.cargo === 'gerente' ? (
                  <ul>
                    <li>✅ Acessar PDV e vender</li>
                    <li>✅ Gerenciar produtos e estoque</li>
                    <li>✅ Ver dashboards e relatórios</li>
                    <li>✅ Gerenciar funcionários</li>
                    <li>✅ Cancelar vendas</li>
                    <li>❌ Acessar configurações (só admin)</li>
                    <li>❌ Pagar plano (só admin)</li>
                  </ul>
                ) : (
                  <ul>
                    <li>✅ Acessar PDV e vender</li>
                    <li>✅ Abrir/fechar próprio caixa</li>
                    <li>✅ Ver próprias vendas</li>
                    <li>❌ Gerenciar produtos</li>
                    <li>❌ Ver dashboards</li>
                    <li>❌ Cancelar vendas</li>
                  </ul>
                )}
              </div>

              <div className="modal-acoes">
                <button type="button" className="btn-cancelar-modal" onClick={fecharModal}>
                  Cancelar
                </button>
                <button type="submit" className="btn-salvar-func" disabled={salvando}>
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

export default Funcionarios