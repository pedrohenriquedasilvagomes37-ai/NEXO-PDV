import { createContext, useState, useContext, useCallback } from 'react'
import { playNotificationSound } from '../utils/sounds'

const CartContext = createContext()

export const CartProvider = ({ children }) => {
  const [itens, setItens] = useState([])
  const [formaPagamento, setFormaPagamento] = useState('')
  const [desconto, setDesconto] = useState(0)

  const adicionarItem = useCallback((produto) => {
    setItens(prev => {
      const existente = prev.find(item => item.id === produto.id)
      if (existente) {
        // Verificar estoque
        if (existente.quantidade >= produto.estoque) {
          alert('⚠️ Estoque insuficiente! Disponível: ' + produto.estoque)
          return prev
        }
        return prev.map(item =>
          item.id === produto.id
            ? { ...item, quantidade: item.quantidade + 1 }
            : item
        )
      }

      // Verificar estoque
      if (produto.estoque <= 0) {
        alert('⚠️ Produto sem estoque!')
        return prev
      }

      playNotificationSound()
      return [...prev, { ...produto, quantidade: 1 }]
    })
  }, [])

  const removerItem = useCallback((produtoId) => {
    setItens(prev => prev.filter(item => item.id !== produtoId))
  }, [])

  const alterarQuantidade = useCallback((produtoId, novaQtd) => {
    if (novaQtd < 1) return

    setItens(prev => {
      const item = prev.find(i => i.id === produtoId)
      if (item && novaQtd > item.estoque) {
        alert('⚠️ Estoque insuficiente! Disponível: ' + item.estoque)
        return prev
      }

      return prev.map(item =>
        item.id === produtoId
          ? { ...item, quantidade: novaQtd }
          : item
      )
    })
  }, [])

  const limparCarrinho = useCallback(() => {
    setItens([])
    setFormaPagamento('')
    setDesconto(0)
  }, [])

  const subtotal = itens.reduce(
    (total, item) => total + (item.preco * item.quantidade), 0
  )

  const total = Math.max(0, subtotal - desconto)

  const totalItens = itens.reduce(
    (total, item) => total + item.quantidade, 0
  )

  return (
    <CartContext.Provider value={{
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
    }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)