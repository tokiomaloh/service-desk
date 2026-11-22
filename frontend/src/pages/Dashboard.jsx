import { useNavigate } from 'react-router-dom';

function Dashboard() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>Главная панель</h1>
      <p>Добро пожаловать в Service Desk!</p>
      <button onClick={() => navigate('/tickets')}>Перейти к заявкам</button>
      <button onClick={handleLogout} style={{ marginLeft: '10px' }}>Выйти</button>
    </div>
  );
}

export default Dashboard;