// 1. IMPORTAÇÕES
import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

// --- NOVIDADE: LÓGICA PARA GERENCIAR O "CRACHÁ" (USER ID) ---
const getUserId = () => {
  let userId = localStorage.getItem('paoQueClicaUserId');
  if (!userId) {
    userId = crypto.randomUUID(); // Gera um ID único e aleatório
    localStorage.setItem('paoQueClicaUserId', userId);
  }
  return userId;
};
const userId = getUserId();

// 2. CONFIGURAÇÃO DA API
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/pao',
});

// Adiciona o "crachá" em TODAS as requisições automaticamente
apiClient.interceptors.request.use(config => {
  config.headers['X-User-ID'] = userId;
  return config;
}, error => {
  return Promise.reject(error);
});

// 3. O COMPONENTE PRINCIPAL (agora é muito mais simples)
function App() {
  const [gameState, setGameState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // O frontend volta a ser "burro", apenas pede e exibe dados.
  const fetchGameState = async () => {
    try {
      const response = await apiClient.get('/estado');
      setGameState(response.data);
      setError(null);
    } catch (err) {
      setError('Falha ao sincronizar com o servidor.');
    }
  };

  const handleAction = async (actionApiCall) => {
    try {
      const response = await actionApiCall();
      setGameState(response.data);
    } catch (err) {
      setError('Ocorreu um erro na sua ação.');
    }
  };

  // Funções de clique apenas chamam a API
  const handleBreadClick = () => handleAction(() => apiClient.post('/clique'));
  const handleUpgrade1 = () => handleAction(() => apiClient.post('/upgrade1'));
  const handleAutoClickerUpgrade = () => handleAction(() => apiClient.post('/cliqueAutomatico'));
  const handleReset = async () => {
      if (window.confirm('Tem certeza?')) {
        await handleAction(() => apiClient.post('/reset'));
      }
  };

  // Efeitos (Lifecycle)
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


  // RENDERIZAÇÃO
  if (loading) return <div className="loading-screen">Carregando Padaria...</div>;
  if (error) return <div className="error-screen">{error}</div>;
  if (!gameState) return <div className="loading-screen">Nenhum dado do jogo encontrado.</div>;

  const custoDinamicoUpgrade1 = gameState.multiplicador * 50;
  const custoPadeiroAtual = gameState.custoPadeiro || 250;

  return (
    <div className="game-layout">
      {/* PAINEL ESQUERDO - JOGO */}
      <main className="game-panel">
        <div className="score-display">
          <span className="score-number">{gameState.saldo}</span>
          <span className="score-label">pães assados</span>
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

