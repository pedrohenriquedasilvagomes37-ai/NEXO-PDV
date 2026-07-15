import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Html5Qrcode } from 'html5-qrcode'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { produtosAPI, vendasAPI, caixaAPI, configAPI } from '../services/api'
import { playBeepSound, playSuccessSound, playErrorSound, desbloquearAudio } from '../utils/sounds'
import './PDV.css'

const PDV = () => {
  const [produtos, setProdutos] = useState([])
  const [busca, setBusca] = useState('')
  const [loading, setLoading] = useState(true)
  const [vendendo, setVendendo] = useState(false)
  const [scannerAtivo, setScannerAtivo] = useState(false)
  const [caixaAberto, setCaixaAberto] = useState(null)
  const [mostrarModalCaixa, setMostrarModalCaixa] = useState(false)
  const [valorInicialCaixa, setValorInicialCaixa] = useState('')
  const [mensagem, setMensagem] = useState(null)
  const [configLoja, setConfigLoja] = useState(null)

  const html5QrCodeRef = useRef(null)
  const buscaInputRef = useRef(null)

  const { user } = useAuth()
  const {
    itens,
    adicionarItem,
    removerItem,
    alterarQuantidade,
    limparCarrinho,
    formaPagamento,
    setFormaPagamento,
    desconto,
    setDesconto,
    subtotal,
    total,
    totalItens
  } = useCart()

  const navigate = useNavigate()

  useEffect(() => {
    carregarDados()
    desbloquearAudio()
    carregarConfig()
  }, [])

  useEffect(() => {
    if (buscaInputRef.current && !scannerAtivo) {
      buscaInputRef.current.focus()
    }
  }, [scannerAtivo])

  const carregarDados = async () => {
    try {
      const [prodResult, caixaResult] = await Promise.all([
        produtosAPI.listar(),
        caixaAPI.status()
      ])

      if (prodResult.sucesso) {
        setProdutos(prodResult.dados)
      }

      if (caixaResult.sucesso && caixaResult.dados.aberto) {
        setCaixaAberto(caixaResult.dados.caixa)
      } else {
        setMostrarModalCaixa(true)
      }
    } catch (err) {
      console.error('Erro:', err)
    } finally {
      setLoading(false)
    }
  }

  const carregarConfig = async () => {
    try {
      const result = await configAPI.buscar()
      if (result.sucesso) {
        setConfigLoja(result.dados)
        localStorage.setItem('nexo_imprimir', result.dados.imprimirCupom ? 'true' : 'false')
        localStorage.setItem('nexo_config', JSON.stringify(result.dados))
      }
    } catch (err) {
      console.error('Erro config:', err)
    }
  }

  const mostrarMensagem = (tipo, texto) => {
    setMensagem({ tipo, texto })
    setTimeout(() => setMensagem(null), 3000)
  }

  // FILTRAR PRODUTOS
  const produtosFiltrados = busca.trim()
    ? produtos.filter(p => {
        const termo = busca.toLowerCase().trim()
        return (
          p.nome.toLowerCase().includes(termo) ||
          String(p.codigoBarras || '').includes(termo) ||
          (p.categoria || '').toLowerCase().includes(termo)
        )
      }).slice(0, 20)
    : []

  // SCANNER
  const iniciarScanner = async () => {
    setScannerAtivo(true)

    try {
      setTimeout(async () => {
        const html5QrCode = new Html5Qrcode('scanner-reader')
        html5QrCodeRef.current = html5QrCode

        await html5QrCode.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 150 } },
          (decodedText) => {
            buscarPorCodigoBarras(decodedText)
            playBeepSound()
            pararScanner()
          },
          () => {}
        )
      }, 300)
    } catch (err) {
      console.error('Erro scanner:', err)
      mostrarMensagem('erro', 'Erro ao acessar câmera.')
      setScannerAtivo(false)
    }
  }

  const pararScanner = async () => {
    if (html5QrCodeRef.current) {
      try {
        await html5QrCodeRef.current.stop()
        html5QrCodeRef.current.clear()
      } catch (e) {}
    }
    setScannerAtivo(false)
  }

  const buscarPorCodigoBarras = async (codigo) => {
    try {
      const result = await produtosAPI.buscar(codigo)
      if (result.sucesso) {
        adicionarItem(result.dados)
        mostrarMensagem('sucesso', `✅ ${result.dados.nome} adicionado!`)
      } else {
        playErrorSound()
        mostrarMensagem('erro', '❌ Produto não encontrado!')
      }
    } catch (err) {
      mostrarMensagem('erro', 'Erro ao buscar produto.')
    }
  }

  const handleBuscaKeyDown = (e) => {
    if (e.key === 'Enter' && busca.trim()) {
      if (/^\d+$/.test(busca.trim())) {
        buscarPorCodigoBarras(busca.trim())
        setBusca('')
      }
    }
  }

  const handleAdicionar = (produto) => {
    if (!caixaAberto) {
      mostrarMensagem('erro', '⚠️ Abra o caixa primeiro!')
      setMostrarModalCaixa(true)
      return
    }
    adicionarItem(produto)
    setBusca('')
    buscaInputRef.current?.focus()
  }

  // ABRIR CAIXA
  const handleAbrirCaixa = async () => {
    try {
      const result = await caixaAPI.abrir({
        valorInicial: Number(valorInicialCaixa) || 0
      })

      if (result.sucesso) {
        setCaixaAberto(result.dados)
        setMostrarModalCaixa(false)
        setValorInicialCaixa('')
        mostrarMensagem('sucesso', '✅ Caixa aberto!')
        playSuccessSound()
      } else {
        mostrarMensagem('erro', result.message)
      }
    } catch (err) {
      mostrarMensagem('erro', 'Erro ao abrir caixa.')
    }
  }

  // IMPRESSÃO DO CUPOM
  const imprimirCupom = (venda) => {
    const imprimirAtivo = localStorage.getItem('nexo_imprimir') === 'true'
    if (!imprimirAtivo) return

    const config = JSON.parse(localStorage.getItem('nexo_config') || '{}')

    const cupomHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Cupom</title>
        <style>
          @page {
            margin: 0;
            size: 80mm auto;
          }
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: 'Courier New', monospace;
            font-size: 12px;
            width: 80mm;
            padding: 5mm;
            color: #000;
            background: #fff;
          }
          .header {
            text-align: center;
            margin-bottom: 5px;
            padding-bottom: 5px;
            border-bottom: 1px dashed #000;
          }
          .header .nome {
            font-size: 16px;
            font-weight: bold;
          }
          .header .info {
            font-size: 10px;
            color: #333;
          }
          .titulo {
            text-align: center;
            font-weight: bold;
            padding: 5px 0;
            font-size: 14px;
          }
          .divider {
            text-align: center;
            color: #666;
            font-size: 10px;
            letter-spacing: 3px;
            margin: 3px 0;
          }
          .info-venda {
            font-size: 10px;
            margin: 5px 0;
          }
          .info-venda div {
            padding: 1px 0;
          }
          .itens {
            margin: 5px 0;
          }
          .item {
            display: flex;
            justify-content: space-between;
            padding: 2px 0;
            font-size: 11px;
          }
          .totais {
            margin-top: 5px;
            padding-top: 5px;
            border-top: 1px dashed #000;
          }
          .total-linha {
            display: flex;
            justify-content: space-between;
            padding: 2px 0;
            font-size: 12px;
          }
          .total-linha.total {
            font-size: 16px;
            font-weight: bold;
            border-top: 1px solid #000;
            padding-top: 5px;
            margin-top: 3px;
          }
          .rodape {
            text-align: center;
            margin-top: 10px;
            padding-top: 5px;
            border-top: 1px dashed #000;
            font-size: 11px;
            font-style: italic;
          }
          .powered {
            text-align: center;
            margin-top: 8px;
            font-size: 8px;
            color: #999;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="nome">${config.nome || 'LOJA'}</div>
          ${config.cnpj ? '<div class="info">CNPJ: ' + config.cnpj + '</div>' : ''}
          ${config.endereco ? '<div class="info">' + config.endereco + '</div>' : ''}
          ${config.cidade ? '<div class="info">' + config.cidade + (config.estado ? ' - ' + config.estado : '') + '</div>' : ''}
          ${config.telefone ? '<div class="info">Tel: ' + config.telefone + '</div>' : ''}
        </div>

        <div class="divider">- - - - - - - - - - - - -</div>
        <div class="titulo">CUPOM NAO FISCAL</div>
        <div class="divider">- - - - - - - - - - - - -</div>

        <div class="info-venda">
          <div>Data: ${new Date().toLocaleString('pt-BR')}</div>
          <div>Vendedor: ${user?.nome || 'Vendedor'}</div>
          <div>Cupom: #${String(venda.id).substring(0, 8)}</div>
        </div>

        <div class="divider">- - - - - - - - - - - - -</div>

        <div class="itens">
          ${venda.itens.map(item =>
            '<div class="item"><span>' + item.quantidade + 'x ' + item.nome + '</span><span>R$ ' + (item.preco * item.quantidade).toFixed(2).replace('.', ',') + '</span></div>'
          ).join('')}
        </div>

        <div class="totais">
          <div class="total-linha">
            <span>Subtotal:</span>
            <span>R$ ${venda.subtotal.toFixed(2).replace('.', ',')}</span>
          </div>
          ${venda.desconto > 0 ? '<div class="total-linha"><span>Desconto:</span><span>- R$ ' + venda.desconto.toFixed(2).replace('.', ',') + '</span></div>' : ''}
          <div class="total-linha total">
            <span>TOTAL:</span>
            <span>R$ ${venda.total.toFixed(2).replace('.', ',')}</span>
          </div>
          <div class="total-linha">
            <span>Pagamento:</span>
            <span>${venda.formaPagamento}</span>
          </div>
        </div>

        <div class="divider">- - - - - - - - - - - - -</div>

        <div class="rodape">
          ${config.mensagemCupom || 'Obrigado pela preferencia!'}
        </div>

        <div class="powered">
          NexoPDV - Sistema de Vendas
        </div>

        <script>
          window.onload = function() {
            window.print();
            setTimeout(function() { window.close(); }, 1000);
          }
        </script>
      </body>
      </html>
    `

    const janela = window.open('', 'cupom', 'width=350,height=600')
    if (janela) {
      janela.document.write(cupomHTML)
      janela.document.close()
    }
  }

  // FINALIZAR VENDA
  const handleFinalizarVenda = async () => {
    if (itens.length === 0) {
      mostrarMensagem('erro', 'Adicione produtos ao carrinho!')
      return
    }

    if (!formaPagamento) {
      mostrarMensagem('erro', 'Selecione a forma de pagamento!')
      return
    }

    if (!caixaAberto) {
      mostrarMensagem('erro', 'Caixa não está aberto!')
      return
    }

    if (!window.confirm(`Confirmar venda de R$ ${total.toFixed(2).replace('.', ',')} via ${formaPagamento}?`)) {
      return
    }

    setVendendo(true)

    try {
      const result = await vendasAPI.criar({
        itens: itens.map(i => ({
          id: i.id,
          nome: i.nome,
          preco: i.preco,
          quantidade: i.quantidade
        })),
        formaPagamento,
        desconto: desconto,
        total: total
      })

      if (result.sucesso) {
        playSuccessSound()
        mostrarMensagem('sucesso', '🎉 Venda realizada com sucesso!')

        // IMPRIMIR CUPOM
        imprimirCupom({
          id: result.dados?.id || 'TEMP' + Date.now(),
          itens: itens,
          subtotal: subtotal,
          desconto: desconto,
          total: total,
          formaPagamento: formaPagamento
        })

        limparCarrinho()

        // Atualizar produtos e caixa
        const [prodResult, caixaResult] = await Promise.all([
          produtosAPI.listar(),
          caixaAPI.status()
        ])
        if (prodResult.sucesso) setProdutos(prodResult.dados)
        if (caixaResult.sucesso && caixaResult.dados.aberto) {
          setCaixaAberto(caixaResult.dados.caixa)
        }
      } else {
        playErrorSound()
        mostrarMensagem('erro', result.message || 'Erro ao finalizar venda.')
      }
    } catch (err) {
      mostrarMensagem('erro', 'Erro ao processar venda.')
    } finally {
      setVendendo(false)
    }
  }

  const handleCancelarVenda = () => {
    if (itens.length === 0) return
    if (window.confirm('Tem certeza que deseja cancelar esta venda?')) {
      limparCarrinho()
      mostrarMensagem('sucesso', 'Venda cancelada.')
    }
  }

  // CALCULAR DIAS ATÉ VENCIMENTO DO PLANO
  const diasVencimento = () => {
    if (!user?.planoVencimento) return null
    const venc = new Date(user.planoVencimento)
    const hoje = new Date()
    return Math.ceil((venc - hoje) / (1000 * 60 * 60 * 24))
  }

  const diasPlano = diasVencimento()

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner"></div>
        <p>Carregando PDV...</p>
      </div>
    )
  }

  return (
    <div className="pdv-page">

      {/* TOAST */}
      {mensagem && (
        <div className={`pdv-toast ${mensagem.tipo}`}>
          {mensagem.texto}
        </div>
      )}

      {/* MODAL ABRIR CAIXA */}
      {mostrarModalCaixa && !caixaAberto && (
        <div className="pdv-modal-overlay">
          <div className="pdv-modal">
            <h2>💵 Abrir Caixa</h2>
            <p>Informe o valor inicial em dinheiro no caixa:</p>

            <div className="form-group" style={{ marginTop: '1rem' }}>
              <label>Valor Inicial (R$)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="0,00"
                value={valorInicialCaixa}
                onChange={(e) => setValorInicialCaixa(e.target.value)}
                autoFocus
                style={{
                  width: '100%',
                  padding: '14px',
                  fontSize: '1.5rem',
                  textAlign: 'center',
                  border: '2px solid var(--border)',
                  borderRadius: '10px',
                  background: 'var(--input-bg)',
                  color: 'var(--text)'
                }}
              />
            </div>

            <button
              className="pdv-btn-primary"
              onClick={handleAbrirCaixa}
              style={{ width: '100%', marginTop: '1rem' }}
            >
              ✅ Abrir Caixa
            </button>
          </div>
        </div>
      )}

      {/* AVISO PLANO VENCENDO */}
      {diasPlano !== null && diasPlano <= 7 && diasPlano > 0 && (
        <div className="pdv-aviso-plano aviso">
          <span>⚠️ Seu plano vence em <strong>{diasPlano} dia{diasPlano !== 1 ? 's' : ''}</strong>!</span>
          <button onClick={() => navigate('/planos')}>💎 Renovar</button>
        </div>
      )}

      {diasPlano !== null && diasPlano <= 0 && (
        <div className="pdv-aviso-plano urgente">
          <span>🚨 Seu plano <strong>venceu!</strong> Renove para continuar.</span>
          <button onClick={() => navigate('/planos')}>💎 Renovar AGORA</button>
        </div>
      )}

      {/* STATUS DO CAIXA */}
      <div className="pdv-status">
        <div className="pdv-status-info">
          <span className="pdv-status-badge">
            {caixaAberto ? '🟢 Caixa Aberto' : '🔴 Caixa Fechado'}
          </span>
          {caixaAberto && (
            <>
              <span>Vendedor: <strong>{user?.nome?.split(' ')[0]}</strong></span>
              <span>Vendas: <strong>{caixaAberto.qtdVendas || 0}</strong></span>
            </>
          )}

          {/* INDICADOR DE IMPRESSÃO */}
          <span className="pdv-impressao-status" title={
            localStorage.getItem('nexo_imprimir') === 'true'
              ? 'Impressão ativada'
              : 'Impressão desativada'
          }>
            {localStorage.getItem('nexo_imprimir') === 'true' ? '🖨️' : '🖨️❌'}
          </span>
        </div>

        {caixaAberto && (
          <button
            className="pdv-btn-fechar-caixa"
            onClick={() => navigate('/caixa')}
          >
            Fechar Caixa
          </button>
        )}
      </div>

      <div className="pdv-container">

        {/* LADO ESQUERDO - BUSCA E PRODUTOS */}
        <div className="pdv-busca-area">

          <div className="pdv-busca-bar">
            <input
              ref={buscaInputRef}
              type="text"
              placeholder="🔍 Buscar produto por nome ou código..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              onKeyDown={handleBuscaKeyDown}
              className="pdv-busca-input"
            />
            <button
              className="pdv-btn-scanner"
              onClick={scannerAtivo ? pararScanner : iniciarScanner}
              title={scannerAtivo ? 'Parar scanner' : 'Abrir scanner'}
            >
              {scannerAtivo ? '✕ Fechar' : '📷 Scanner'}
            </button>
          </div>

          {scannerAtivo && (
            <div className="pdv-scanner-area">
              <div id="scanner-reader" style={{ width: '100%' }}></div>
              <p className="pdv-scanner-info">
                📷 Aponte para o código de barras
              </p>
            </div>
          )}

          {!scannerAtivo && (
            <div className="pdv-resultados">
              {busca.trim() ? (
                produtosFiltrados.length > 0 ? (
                  produtosFiltrados.map(produto => (
                    <div
                      key={produto.id}
                      className={`pdv-produto-card ${produto.estoque <= 0 ? 'sem-estoque' : ''}`}
                      onClick={() => produto.estoque > 0 && handleAdicionar(produto)}
                    >
                      <div className="pdv-produto-info">
                        <strong>{produto.nome}</strong>
                        {produto.codigoBarras && (
                          <span className="pdv-produto-codigo">
                            🏷️ {produto.codigoBarras}
                          </span>
                        )}
                        <span className="pdv-produto-categoria">
                          📁 {produto.categoria || 'Geral'}
                        </span>
                      </div>
                      <div className="pdv-produto-direita">
                        <div className="pdv-produto-preco">
                          R$ {Number(produto.preco).toFixed(2).replace('.', ',')}
                        </div>
                        <div className={`pdv-produto-estoque ${produto.estoque <= produto.estoqueMinimo ? 'baixo' : ''}`}>
                          📦 {produto.estoque} un.
                        </div>
                        {produto.estoque > 0 ? (
                          <button className="pdv-produto-btn">
                            + Adicionar
                          </button>
                        ) : (
                          <span className="pdv-produto-esgotado">
                            Sem estoque
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="pdv-sem-resultados">
                    <p>🔍 Nenhum produto encontrado</p>
                    <p style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
                      Tente buscar por nome ou código
                    </p>
                  </div>
                )
              ) : (
                <div className="pdv-instrucoes">
                  <div className="instrucao-item">
                    <span>1️⃣</span>
                    <span>Digite o nome do produto OU código de barras</span>
                  </div>
                  <div className="instrucao-item">
                    <span>2️⃣</span>
                    <span>Ou use o Scanner 📷 para câmera</span>
                  </div>
                  <div className="instrucao-item">
                    <span>3️⃣</span>
                    <span>Clique no produto para adicionar ao carrinho</span>
                  </div>
                  <div className="instrucao-item">
                    <span>4️⃣</span>
                    <span>Escolha forma de pagamento e finalize!</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* LADO DIREITO - CARRINHO */}
        <div className="pdv-carrinho-area">
          <div className="pdv-carrinho-header">
            <h3>🛒 Carrinho</h3>
            <span className="pdv-carrinho-qtd">{totalItens} {totalItens === 1 ? 'item' : 'itens'}</span>
          </div>

          {itens.length === 0 ? (
            <div className="pdv-carrinho-vazio">
              <span style={{ fontSize: '3rem' }}>🛒</span>
              <p>Carrinho vazio</p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text3)' }}>
                Adicione produtos para começar
              </p>
            </div>
          ) : (
            <>
              <div className="pdv-carrinho-itens">
                {itens.map(item => (
                  <div key={item.id} className="pdv-carrinho-item">
                    <div className="pdv-item-info">
                      <strong>{item.nome}</strong>
                      <span>R$ {Number(item.preco).toFixed(2).replace('.', ',')} cada</span>
                    </div>
                    <div className="pdv-item-controles">
                      <button
                        onClick={() => alterarQuantidade(item.id, item.quantidade - 1)}
                        className="pdv-item-btn"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min="1"
                        value={item.quantidade}
                        onChange={(e) => alterarQuantidade(item.id, parseInt(e.target.value) || 1)}
                        className="pdv-item-qtd"
                      />
                      <button
                        onClick={() => alterarQuantidade(item.id, item.quantidade + 1)}
                        className="pdv-item-btn"
                      >
                        +
                      </button>
                    </div>
                    <div className="pdv-item-total">
                      R$ {(item.preco * item.quantidade).toFixed(2).replace('.', ',')}
                    </div>
                    <button
                      onClick={() => removerItem(item.id)}
                      className="pdv-item-remover"
                      title="Remover item"
                    >
                      🗑️
                    </button>
                  </div>
                ))}
              </div>

              <div className="pdv-carrinho-resumo">
                <div className="pdv-resumo-linha">
                  <span>Subtotal:</span>
                  <strong>R$ {subtotal.toFixed(2).replace('.', ',')}</strong>
                </div>

                <div className="pdv-resumo-linha">
                  <label>Desconto (R$):</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max={subtotal}
                    value={desconto}
                    onChange={(e) => setDesconto(Number(e.target.value) || 0)}
                    className="pdv-desconto-input"
                  />
                </div>

                <div className="pdv-resumo-total">
                  <span>TOTAL:</span>
                  <span className="pdv-total-valor">
                    R$ {total.toFixed(2).replace('.', ',')}
                  </span>
                </div>
              </div>

              {/* FORMAS DE PAGAMENTO */}
              <div className="pdv-pagamento">
                <h4>💳 Forma de Pagamento:</h4>
                <div className="pdv-pagamento-botoes">
                  <button
                    className={`pdv-pag-btn ${formaPagamento === 'PIX' ? 'ativo' : ''}`}
                    onClick={() => setFormaPagamento('PIX')}
                  >
                    📱<br/>PIX
                  </button>
                  <button
                    className={`pdv-pag-btn ${formaPagamento === 'Dinheiro' ? 'ativo' : ''}`}
                    onClick={() => setFormaPagamento('Dinheiro')}
                  >
                    💵<br/>Dinheiro
                  </button>
                  <button
                    className={`pdv-pag-btn ${formaPagamento === 'Cartão' ? 'ativo' : ''}`}
                    onClick={() => setFormaPagamento('Cartão')}
                  >
                    💳<br/>Cartão
                  </button>
                </div>
              </div>

              {/* BOTÕES */}
              <div className="pdv-acoes">
                <button
                  className="pdv-btn-cancelar"
                  onClick={handleCancelarVenda}
                >
                  ❌ Cancelar
                </button>
                <button
                  className="pdv-btn-finalizar"
                  onClick={handleFinalizarVenda}
                  disabled={vendendo || !formaPagamento}
                >
                  {vendendo ? '⏳ Processando...' : '✅ Finalizar Venda'}
                </button>
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  )
}

export default PDV