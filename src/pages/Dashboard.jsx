import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import { dashboardAPI, vendasAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import './Dashboard.css'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const Dashboard = () => {
  const [resumo, setResumo] = useState(null)
  const [financeiro, setFinanceiro] = useState(null)
  const [topProdutos, setTopProdutos] = useState([])
  const [topVendedores, setTopVendedores] = useState([])
  const [vendasRecentes, setVendasRecentes] = useState([])
  const [periodo, setPeriodo] = useState('mes')
  const [abaGrafico, setAbaGrafico] = useState('financeiro')
  const [loading, setLoading] = useState(true)
  const [exportando, setExportando] = useState(false)

  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    carregarResumo()
    carregarVendas()
  }, [])

  useEffect(() => {
    carregarGraficos()
  }, [periodo])

  const carregarResumo = async () => {
    try {
      const result = await dashboardAPI.resumo()
      if (result.sucesso) setResumo(result.dados)
    } catch (err) {
      console.error('Erro:', err)
    } finally {
      setLoading(false)
    }
  }

  const carregarVendas = async () => {
    try {
      const result = await vendasAPI.listar('mes')
      if (result.sucesso) {
        setVendasRecentes(result.dados.slice(0, 10))
      }
    } catch (err) {
      console.error('Erro:', err)
    }
  }

  const carregarGraficos = async () => {
    try {
      const [finResult, prodResult, vendResult] = await Promise.all([
        dashboardAPI.financeiro(periodo),
        dashboardAPI.produtos(periodo),
        dashboardAPI.vendedores(periodo)
      ])

      if (finResult.sucesso) setFinanceiro(finResult.dados)
      if (prodResult.sucesso) setTopProdutos(prodResult.dados)
      if (vendResult.sucesso) setTopVendedores(vendResult.dados)
    } catch (err) {
      console.error('Erro:', err)
    }
  }

  const handleExportarCSV = async () => {
    setExportando(true)
    try {
      const result = await dashboardAPI.exportarCSV(periodo)
      if (!result.sucesso) {
        alert('Erro: ' + result.message)
        return
      }

      const blob = new Blob(['\ufeff' + result.csv], {
        type: 'text/csv;charset=utf-8;'
      })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)

      const dataAtual = new Date().toISOString().split('T')[0]
      link.setAttribute('download', `nexopdv_vendas_${periodo}_${dataAtual}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      alert(`✅ ${result.totalRegistros} registros exportados!`)
    } catch (err) {
      alert('Erro ao exportar.')
    } finally {
      setExportando(false)
    }
  }

  const formatCurrency = (val) => {
    return `R$ ${Number(val || 0).toFixed(2).replace('.', ',')}`
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr + 'T12:00:00').toLocaleDateString('pt-BR')
  }

  const formatDateTime = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleString('pt-BR')
  }

  // DADOS DOS GRÁFICOS
  const dadosFinanceiro = {
    labels: financeiro?.detalhado?.map(d => formatDate(d.data)) || [],
    datasets: [{
      label: 'Faturamento (R$)',
      data: financeiro?.detalhado?.map(d => d.total) || [],
      backgroundColor: 'rgba(108, 92, 231, 0.2)',
      borderColor: '#6C5CE7',
      borderWidth: 3,
      fill: true,
      tension: 0.4,
      pointBackgroundColor: '#6C5CE7',
      pointBorderColor: '#fff',
      pointBorderWidth: 2,
      pointRadius: 5
    }]
  }

  const dadosProdutos = {
    labels: topProdutos.slice(0, 6).map(p => p.nome),
    datasets: [{
      label: 'Vendas',
      data: topProdutos.slice(0, 6).map(p => p.quantidade),
      backgroundColor: [
        '#6C5CE7', '#00CEC9', '#00B894',
        '#FDCB6E', '#FF7675', '#74B9FF'
      ],
      borderWidth: 0
    }]
  }

  const dadosVendedores = {
    labels: topVendedores.slice(0, 5).map(v => v.nome),
    datasets: [{
      label: 'Faturamento (R$)',
      data: topVendedores.slice(0, 5).map(v => v.total),
      backgroundColor: 'rgba(108, 92, 231, 0.8)',
      borderRadius: 8,
      barThickness: 40
    }]
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#333',
          font: { size: 12, weight: 'bold' }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(0,0,0,0.05)' },
        ticks: {
          color: getComputedStyle(document.documentElement).getPropertyValue('--text2').trim() || '#666'
        }
      },
      x: {
        grid: { display: false },
        ticks: {
          color: getComputedStyle(document.documentElement).getPropertyValue('--text2').trim() || '#666'
        }
      }
    }
  }

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner"></div>
        <p>Carregando dashboard...</p>
      </div>
    )
  }

  return (
    <div className="dashboard-page">

      {/* HEADER */}
      <div className="dashboard-header">
        <div>
          <h1>📈 Dashboard</h1>
          <p>Visão geral do seu negócio</p>
          {isAdmin && user?.plano && (
            <div className="plano-info">
              <span>Plano: <strong>{user.plano}</strong></span>
              {user.planoVencimento && (
                <span>• Vence: <strong>{formatDate(user.planoVencimento.split('T')[0])}</strong></span>
              )}
            </div>
          )}
        </div>

        <button
          className="btn-renovar"
          onClick={() => navigate('/planos')}
        >
          💎 Ver Planos
        </button>
      </div>

      {/* CARDS RESUMO */}
      {resumo && (
        <div className="resumo-cards">
          {[
            { label: 'Vendas Hoje', valor: resumo.vendasHoje, emoji: '🛒', cor: '#6C5CE7' },
            { label: 'Faturamento Hoje', valor: formatCurrency(resumo.faturamentoHoje), emoji: '💰', cor: '#00B894' },
            { label: 'Total de Produtos', valor: resumo.totalProdutos, emoji: '📦', cor: '#00CEC9' },
            { label: 'Estoque Baixo', valor: resumo.produtosEstoqueBaixo, emoji: '⚠️', cor: '#FDCB6E' },
            { label: 'Vendas no Total', valor: resumo.vendasTotal, emoji: '📊', cor: '#74B9FF' },
            { label: 'Faturamento Total', valor: formatCurrency(resumo.faturamentoTotal), emoji: '💵', cor: '#A29BFE' },
            { label: 'Ticket Médio', valor: formatCurrency(resumo.ticketMedio), emoji: '🎫', cor: '#FF7675' }
          ].map(card => (
            <div
              key={card.label}
              className="resumo-card"
              style={{ borderTop: `4px solid ${card.cor}` }}
            >
              <div className="resumo-emoji">{card.emoji}</div>
              <div className="resumo-valor">{card.valor}</div>
              <div className="resumo-label">{card.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* ALERTA DE ESTOQUE */}
      {resumo && resumo.produtosEstoqueBaixo > 0 && (
        <div className="alerta-dashboard" onClick={() => navigate('/estoque')}>
          <span>⚠️</span>
          <div>
            <strong>Atenção!</strong> Você tem <strong>{resumo.produtosEstoqueBaixo}</strong> produto(s) com estoque baixo.
          </div>
          <button>Ver Estoque →</button>
        </div>
      )}

      {/* GRÁFICOS */}
      <div className="graficos-section">
        <div className="graficos-header">
          <div className="graficos-abas">
            {[
              { id: 'financeiro', label: '💰 Financeiro', icon: '📈' },
              { id: 'produtos', label: '📦 Produtos', icon: '🏆' },
              { id: 'vendedores', label: '👥 Vendedores', icon: '🏅' }
            ].map(aba => (
              <button
                key={aba.id}
                className={`aba-btn ${abaGrafico === aba.id ? 'ativo' : ''}`}
                onClick={() => setAbaGrafico(aba.id)}
              >
                {aba.label}
              </button>
            ))}
          </div>

          <div className="graficos-acoes">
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

            <button
              className="btn-exportar"
              onClick={handleExportarCSV}
              disabled={exportando}
            >
              {exportando ? '⏳' : '📥'} Exportar
            </button>
          </div>
        </div>

        <div className="grafico-container">

          {/* FINANCEIRO */}
          {abaGrafico === 'financeiro' && (
            <div>
              <div className="grafico-stats">
                <div className="stat-item">
                  <span>Total no Período</span>
                  <strong>{formatCurrency(financeiro?.totalPeriodo)}</strong>
                </div>
                <div className="stat-item">
                  <span>Vendas Realizadas</span>
                  <strong>{financeiro?.totalVendas || 0}</strong>
                </div>
                <div className="stat-item">
                  <span>Ticket Médio</span>
                  <strong>{formatCurrency(financeiro?.ticketMedio)}</strong>
                </div>
              </div>

              <div className="grafico-box">
                {financeiro?.detalhado?.length > 0 ? (
                  <Line data={dadosFinanceiro} options={chartOptions} />
                ) : (
                  <div className="sem-dados">
                    <span>📊</span>
                    <p>Sem vendas no período selecionado</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PRODUTOS */}
          {abaGrafico === 'produtos' && (
            <div className="grafico-grid">
              <div className="grafico-box">
                {topProdutos.length > 0 ? (
                  <Doughnut
                    data={dadosProdutos}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: {
                          position: 'right',
                          labels: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#333',
                            font: { size: 12 }
                          }
                        }
                      }
                    }}
                  />
                ) : (
                  <div className="sem-dados">
                    <span>📦</span>
                    <p>Sem vendas no período</p>
                  </div>
                )}
              </div>

              <div className="ranking">
                <h3>🏆 Top Produtos</h3>
                {topProdutos.length > 0 ? (
                  topProdutos.slice(0, 10).map((p, i) => (
                    <div key={i} className="ranking-item">
                      <div className="ranking-pos">
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                      </div>
                      <div className="ranking-info">
                        <strong>{p.nome}</strong>
                        <span>{p.quantidade} vendido(s)</span>
                      </div>
                      <div className="ranking-valor">
                        {formatCurrency(p.total)}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="sem-dados-text">Sem dados</p>
                )}
              </div>
            </div>
          )}

          {/* VENDEDORES */}
          {abaGrafico === 'vendedores' && (
            <div>
              <div className="grafico-box">
                {topVendedores.length > 0 ? (
                  <Bar data={dadosVendedores} options={chartOptions} />
                ) : (
                  <div className="sem-dados">
                    <span>👥</span>
                    <p>Sem vendas no período</p>
                  </div>
                )}
              </div>

              <div className="ranking" style={{ marginTop: '1.5rem' }}>
                <h3>🏅 Ranking de Vendedores</h3>
                {topVendedores.length > 0 ? (
                  topVendedores.map((v, i) => (
                    <div key={i} className="ranking-item">
                      <div className="ranking-pos">
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                      </div>
                      <div className="ranking-info">
                        <strong>{v.nome}</strong>
                        <span>{v.quantidade} venda(s)</span>
                      </div>
                      <div className="ranking-valor">
                        {formatCurrency(v.total)}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="sem-dados-text">Sem dados</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* VENDAS RECENTES */}
      <div className="vendas-recentes-section">
        <div className="vendas-header">
          <h3>🕐 Vendas Recentes</h3>
          <button onClick={() => navigate('/vendas')} className="btn-ver-todas">
            Ver todas →
          </button>
        </div>

        {vendasRecentes.length === 0 ? (
          <div className="sem-dados-card">
            <span>🛒</span>
            <p>Nenhuma venda no último mês</p>
          </div>
        ) : (
          <div className="vendas-lista">
            {vendasRecentes.map(venda => (
              <div key={venda.id} className="venda-item">
                <div className="venda-icon">
                  {venda.formaPagamento === 'PIX' ? '📱' :
                   venda.formaPagamento === 'Dinheiro' ? '💵' : '💳'}
                </div>
                <div className="venda-info">
                  <strong>{venda.vendedorNome}</strong>
                  <span>
                    {venda.qtdItens} item(s) •
                    <span className="venda-pag"> {venda.formaPagamento}</span> •
                    {formatDateTime(venda.dataCriacao)}
                  </span>
                </div>
                <div className="venda-valor">
                  {formatCurrency(venda.total)}
                </div>
                <div className={`venda-status ${venda.status}`}>
                  {venda.status === 'concluida' ? '✅' : '❌'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  )
}

export default Dashboard