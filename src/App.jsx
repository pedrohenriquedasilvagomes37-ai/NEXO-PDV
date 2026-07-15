import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { CartProvider } from './context/CartContext'
import Navbar from './components/Navbar'
import PrivateRoute from './components/PrivateRoute'
import AdminRoute from './components/AdminRoute'
import GerenteRoute from './components/GerenteRoute'
import Login from './pages/Login'
import RegisterAdmin from './pages/RegisterAdmin'
import PDV from './pages/PDV'
import Produtos from './pages/Produtos'
import Estoque from './pages/Estoque'
import Vendas from './pages/Vendas'
import Dashboard from './pages/Dashboard'
import Caixa from './pages/Caixa'
import Funcionarios from './pages/Funcionarios'
import Configuracoes from './pages/Configuracoes'
import Planos from './pages/Planos'
import './App.css'

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <Router>
            <Navbar />
            <Routes>
              {/* PÚBLICO */}
              <Route path="/login" element={<Login />} />
              <Route path="/cadastro" element={<RegisterAdmin />} />
              <Route path="/planos" element={<Planos />} />

              {/* VENDEDOR (qualquer logado) */}
              <Route path="/" element={
                <PrivateRoute><PDV /></PrivateRoute>
              } />
              <Route path="/pdv" element={
                <PrivateRoute><PDV /></PrivateRoute>
              } />
              <Route path="/vendas" element={
                <PrivateRoute><Vendas /></PrivateRoute>
              } />
              <Route path="/caixa" element={
                <PrivateRoute><Caixa /></PrivateRoute>
              } />

              {/* GERENTE+ */}
              <Route path="/produtos" element={
                <GerenteRoute><Produtos /></GerenteRoute>
              } />
              <Route path="/estoque" element={
                <GerenteRoute><Estoque /></GerenteRoute>
              } />
              <Route path="/dashboard" element={
                <GerenteRoute><Dashboard /></GerenteRoute>
              } />
              <Route path="/funcionarios" element={
                <GerenteRoute><Funcionarios /></GerenteRoute>
              } />

              {/* ADMIN */}
              <Route path="/configuracoes" element={
                <AdminRoute><Configuracoes /></AdminRoute>
              } />
            </Routes>
          </Router>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App