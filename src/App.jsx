// 1. IMPORTAÇÕES
import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

// --- LÓGICA PARA GERENCIAR O "CRACHÁ" (USER ID) ---
const getUserId = () => {
  let userId = localStorage.getItem('paoQueClicaUserId');
  if (!userId) {
    userId = crypto.randomUUID();
    localStorage.setItem('paoQueClicaUserId', userId);
  }
  return userId;
};
const userId = getUserId();

// 2. CONFIGURAÇÃO DA API
// --- MUDANÇA PRINCIPAL AQUI ---
// Apontamos o frontend diretamente para o seu backend no Render.
const apiClient = axios.create({
  baseURL: 'https://pao-que-clica-back.onrender.com/pao',
});

// Adiciona o "crachá" em TODAS as requisições automaticamente
apiClient.interceptors.request.use(config => {
  config.headers['X-User-ID'] = userId;
  return config;
}, error => {
  return Promise.reject(error);
});

// 3. O COMPONENTE PRINCIPAL
function App() {
  const [gameState, setGameState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  const handleBreadClick = () => handleAction(() => apiClient.post('/clique'));
  const handleUpgrade1 = () => handleAction(() => apiClient.post('/upgrade1'));
  const handleAutoClickerUpgrade = () => handleAction(() => apiClient.post('/cliqueAutomatico'));
  const handleFornoUpgrade = () => handleAction(() => apiClient.post('/comprarForno'));
  const handleReset = async () => {
      if (window.confirm('Tem certeza?')) {
        await handleAction(() => apiClient.post('/reset'));
      }
  };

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


  if (loading) return <div className="loading-screen">Carregando Padaria...</div>;
  if (error) return <div className="error-screen">{error}</div>;
  if (!gameState) return <div className="loading-screen">Nenhum dado do jogo encontrado.</div>;

  const custoDinamicoUpgrade1 = gameState.multiplicador * 50;
  const custoPadeiroAtual = gameState.custoPadeiro || 250;
  const custoForno = gameState.custoForno || 1000;

  return (
    <div className="game-layout">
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

      <aside className="store-panel">
        <header className="store-header">
          <h1>Loja</h1>
          <button onClick={handleReset} className="reset-button">
            Reiniciar
          </button>
        </header>
        <ul className="upgrade-list">
          <li className="upgrade-item">
            <div className="upgrade-icon">
              <i className="fa-solid fa-yeast"></i>
            </div>
            <div className="upgrade-details">
              <h3>Melhorar Fermento</h3>
              <p>Aumenta o clique em +1</p>
            </div>
            <button
              className="buy-button"
              onClick={handleUpgrade1}
              disabled={gameState.saldo < custoDinamicoUpgrade1}
            >
              Comprar <span className="cost">{custoDinamicoUpgrade1}</span>
            </button>
          </li>
          <li className="upgrade-item">
            <div className="upgrade-icon">
              <i className="fa-solid fa-hat-chef"></i>
            </div>
            <div className="upgrade-details">
              <h3>Padeiro Ajudante</h3>
              <p>+1 pão por segundo</p>
            </div>
            <button
              className="buy-button"
              onClick={handleAutoClickerUpgrade}
              disabled={gameState.saldo < custoPadeiroAtual}
            >
              Contratar <span className="cost">{custoPadeiroAtual}</span>
            </button>
          </li>
          <li className="upgrade-item">
            <div className="upgrade-icon">
              <i className="fa-solid fa-hat-chef"></i>
            </div>
            <div className="upgrade-details">
              <h3>Forno</h3>
              <p>+5 pães por segundo</p>
            </div>
            <button
              className="buy-button"
              onClick={handleFornoUpgrade}
              disabled={gameState.saldo < custoForno}
            >
              Comprar <span className="cost">{custoForno}</span>
            </button>
          </li>
        </ul>
      </aside>
    </div>
  );
}

export default App;

