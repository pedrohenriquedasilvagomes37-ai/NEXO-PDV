import axios from 'axios'

// ✅ URL da planilha COMPARTILHADA (padrão)
const URL_PADRAO = 'https://script.google.com/macros/s/AKfycbwSIkt2Ptr9RoiJKEjETEsTuEESaxQ76cURBRCZpdOtZZ8yutzaJGwLXCriaZKJy61X_Q/exec'

// Pega URL do localStorage (exclusiva) ou usa a padrão (compartilhada)
const getScriptURL = () => {
  return localStorage.getItem('nexo_server_url') || URL_PADRAO
}

// ============================================
// FUNÇÃO BASE — Tudo via GET (evita CORS)
// ============================================

const apiCall = async (path, action, dados = {}, extraParams = {}) => {
  try {
    const SCRIPT_URL = getScriptURL()
    const token = localStorage.getItem('nexo_token') || ''
    const params = { path, action, token, ...extraParams }

    if (Object.keys(dados).length > 0) {
      params.dados = JSON.stringify(dados)
    }

    const response = await axios.get(SCRIPT_URL, { params })
    return response.data
  } catch (error) {
    console.error(`Erro ${path}/${action}:`, error)
    throw error
  }
}

// ============================================
// AUTH
// ============================================

export const authAPI = {
  registroAdmin: (dados) => apiCall('auth', 'registroAdmin', dados),
  login: (dados) => apiCall('auth', 'login', dados),
  perfil: () => apiCall('auth', 'perfil')
}

// ============================================
// FUNCIONÁRIOS
// ============================================

export const funcionariosAPI = {
  listar: () => apiCall('funcionarios', 'listar'),
  criar: (dados) => apiCall('funcionarios', 'criar', dados),
  atualizar: (dados) => apiCall('funcionarios', 'atualizar', dados),
  deletar: (id) => apiCall('funcionarios', 'deletar', { id })
}

// ============================================
// PRODUTOS
// ============================================

export const produtosAPI = {
  listar: () => apiCall('produtos', 'listar'),
  buscar: (codigo) => apiCall('produtos', 'buscar', {}, { codigo }),
  criar: (dados) => apiCall('produtos', 'criar', dados),
  atualizar: (dados) => apiCall('produtos', 'atualizar', dados),
  deletar: (id) => apiCall('produtos', 'deletar', { id }),
  ajustarEstoque: (dados) => apiCall('produtos', 'ajustarEstoque', dados)
}

// ============================================
// VENDAS
// ============================================

export const vendasAPI = {
  criar: (dados) => apiCall('vendas', 'criar', dados),
  listar: (periodo) => apiCall('vendas', 'listar', {}, periodo ? { periodo } : {}),
  cancelar: (id) => apiCall('vendas', 'cancelar', { id })
}

// ============================================
// CAIXA
// ============================================

export const caixaAPI = {
  abrir: (dados) => apiCall('caixa', 'abrir', dados),
  fechar: (dados) => apiCall('caixa', 'fechar', dados),
  status: () => apiCall('caixa', 'status'),
  movimentar: (dados) => apiCall('caixa', 'movimentar', dados),
  historico: () => apiCall('caixa', 'historico')
}

// ============================================
// DASHBOARD
// ============================================

export const dashboardAPI = {
  resumo: () => apiCall('dashboard', 'resumo'),
  financeiro: (periodo) => apiCall('dashboard', 'financeiro', {}, { periodo }),
  produtos: (periodo) => apiCall('dashboard', 'produtos', {}, { periodo }),
  vendedores: (periodo) => apiCall('dashboard', 'vendedores', {}, { periodo }),
  exportarCSV: (periodo) => apiCall('dashboard', 'exportarCSV', {}, { periodo })
}

// ============================================
// PLANOS
// ============================================

export const planosAPI = {
  listar: () => apiCall('planos', 'listar')
}

// ============================================
// PAGAMENTO
// ============================================

export const pagamentoAPI = {
  gerarPix: (dados) => apiCall('pagamento', 'gerarPix', dados),
  verificar: (pagamentoId) => apiCall('pagamento', 'verificar', { pagamentoId }),
  historico: () => apiCall('pagamento', 'historico')
}

// ============================================
// CONFIGURAÇÕES
// ============================================

export const configAPI = {
  buscar: () => apiCall('config', 'buscar'),
  atualizar: (dados) => apiCall('config', 'atualizar', dados)
}