// 1. IMPORTAÇÕES
import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

// 2. CONFIGURAÇÃO DA API
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
  timeout: 10000, // 10 segundos de timeout
  headers: {
    'Content-Type': 'application/json',
  }
});

// 3. O COMPONENTE PRINCIPAL
function App() {
  // 4. ESTADOS DO COMPONENTE
  const [gameState, setGameState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 5. FUNÇÕES DE LÓGICA
  const fetchGameState = async () => {
    try {
      const response = await apiClient.get('/pao/estado');
      setGameState(response.data);
      setError(null); 
    } catch (err) {
      setError('Falha ao sincronizar com o servidor.');
      console.error("Erro de sincronização:", err);
      console.error("URL tentativa:", apiClient.defaults.baseURL + '/pao/estado');
    }
  };

  const handleAction = async (actionApiCall) => {
    try {
      const response = await actionApiCall();
      setGameState(response.data);
      setError(null); // Limpa erros anteriores em caso de sucesso
      console.log('🎯 Ação executada com sucesso:', response.data);
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || 'Ocorreu um erro na sua ação.';
      setError(errorMsg);
      console.error("❌ Erro de ação:", err);
      
      // Se o erro for de saldo insuficiente ou similar, não é crítico
      if (err.response?.status === 400) {
        setTimeout(() => setError(null), 3000); // Remove erro após 3 segundos
      }
    }
  };

  // 6. MANIPULADORES DE EVENTOS
  const handleBreadClick = () => handleAction(() => apiClient.post('/pao/clique'));
  const handleUpgrade1 = () => handleAction(() => apiClient.post('/pao/upgrade1'));
  const handleAutoClickerUpgrade = () => handleAction(() => apiClient.post('/pao/cliqueAutomatico'));
  const handleReset = async () => {
      if (window.confirm('Tem certeza que deseja reiniciar seu progresso?')) {
        await handleAction(() => apiClient.post('/pao/reset'));
      }
  };

  // 7. EFEITOS COLATERAIS (LIFECYCLE)
  useEffect(() => {
    const connect = async () => {
        setLoading(true);
        await fetchGameState();
        setLoading(false);
    };
    connect();
  }, []);

  useEffect(() => {
    if (gameState && gameState.paoPorSegundo > 0) {
      const timer = setInterval(() => {
        fetchGameState();
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [gameState]);

  // 8. RENDERIZAÇÃO CONDICIONAL
  if (loading) return <div className="loading-screen">Carregando Padaria...</div>;
  if (error) return (
    <div className="error-screen">
      {error}
      <br />
      <small>API URL: {import.meta.env.VITE_API_URL || 'http://localhost:8080'}</small>
      <br />
      <button onClick={() => window.location.reload()}>Tentar Novamente</button>
    </div>
  );
  if (!gameState) return <div className="loading-screen">Nenhum dado do jogo encontrado.</div>;

  // 9. CÁLCULOS PARA RENDERIZAÇÃO
  const custoDinamicoUpgrade1 = gameState.multiplicador * 50;
  // --- CORREÇÃO DE SEGURANÇA PARA O CUSTO ---
  const custoPadeiroAtual = gameState.custoPadeiroAtual * 1.5 || 250; // Usa 250 como valor padrão se ainda for nulo

  // 10. RENDERIZAÇÃO DO JSX
  return (
    <div className="game-layout">
      {/* PAINEL ESQUERDO - JOGO */}
      <main className="game-panel">
        <div className="score-display">
          <span className="score-number">{gameState.saldo}</span>
          <span className="score-label"> pães assados</span>
        </div>
        <div className="bread-container">
          <button onClick={handleBreadClick} className="bread-button">
            <img src="/bread-icon.png" alt="Ícone de um pão para clicar" />
          </button>
        </div>
        <div className="cps-display">
          <span>
            {gameState.multiplicador} pães por clique / {gameState.paoPorSegundo || 0} pães por segundo
          </span>
        </div>
      </main>

      {/* PAINEL DIREITO - LOJA */}
      <aside className="store-panel">
        <header className="store-header">
          <h1>Loja</h1>
          <button onClick={handleReset} className="reset-button">
            Reiniciar
          </button>
        </header>
        <ul className="upgrade-list">
          {/* Upgrade 1: Melhorar Fermento */}
          <li className="upgrade-item">
            <div className="upgrade-icon">
              <i className="fa-solid fa-yeast"></i>
            </div>
            <div className="upgrade-details">
              <h3>Melhorar Fermento</h3>
              <p>Aumenta o clique em +1. Próximo: {gameState.multiplicador + 1}</p>
            </div>
            <button 
              className="buy-button" 
              onClick={handleUpgrade1} 
              disabled={gameState.saldo < custoDinamicoUpgrade1}
            >
              Comprar <span className="cost">{custoDinamicoUpgrade1}</span>
            </button>
          </li>
          
          {/* Upgrade do Padeiro Ajudante */}
          <li className="upgrade-item">
            <div className="upgrade-icon">
              <i className="fa-solid fa-hat-chef"></i>
            </div>
            <div className="upgrade-details">
              <h3>Padeiro Ajudante</h3>
              <p>Aumenta a produção passiva em +{gameState.multiplicador} pães/seg.</p>
            </div>
            <button 
              className="buy-button" 
              onClick={handleAutoClickerUpgrade}
              disabled={gameState.saldo < custoPadeiroAtual}
            >
              Contratar <span className="cost">{custoPadeiroAtual}</span>
            </button>
          </li>
        </ul>
      </aside>
    </div>
  );
}

export default App;