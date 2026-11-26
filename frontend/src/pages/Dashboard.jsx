import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function Dashboard() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Получаем имя пользователя из localStorage
  const username = localStorage.getItem('username') || 'Пользователь';

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const response = await api.get('/tickets/');
        setTickets(response.data);
      } catch (err) {
        console.error('Ошибка загрузки заявок', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTickets();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    navigate('/login');
  };

  // Считаем статистику
  const totalTickets = tickets.length;
  const openTickets = tickets.filter(t => t.status_id === 1).length; // NEW
  const inProgressTickets = tickets.filter(t => t.status_id === 2).length; // IN_PROGRESS
  const resolvedTickets = tickets.filter(t => t.status_id === 4 || t.status_id === 5).length; // RESOLVED или CLOSED

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'Arial, sans-serif' }}>
      {/* Сайдбар */}
      <div style={{ width: '250px', backgroundColor: '#f8f9fa', borderRight: '1px solid #ddd', padding: '20px' }}>
        <h2 style={{ color: '#3b5998' }}>TicketFlow</h2>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          <li style={{ padding: '10px', backgroundColor: '#e9ecef', borderRadius: '5px', marginBottom: '5px', cursor: 'pointer' }}>Главная панель</li>
          <li style={{ padding: '10px', cursor: 'pointer' }} onClick={() => navigate('/tickets')}>Все заявки</li>
          <li style={{ padding: '10px', cursor: 'pointer' }} onClick={() => navigate('/employees')}>Сотрудники</li>
          <li style={{ padding: '10px', cursor: 'pointer' }}>Настройки</li>
        </ul>
        <button onClick={handleLogout} style={{ marginTop: '50px', padding: '10px', width: '100%', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Выйти</button>
      </div>

      {/* Основной контент */}
      <div style={{ flex: 1, padding: '30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1>Добро пожаловать, {username} 👋</h1>
          <button onClick={() => navigate('/tickets')} style={{ padding: '10px 20px', backgroundColor: '#3b5998', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>+ Создать заявку</button>
        </div>

        {/* Карточки статистики */}
        <div style={{ display: 'flex', gap: '20px', marginTop: '20px' }}>
          <div style={{ flex: 1, padding: '20px', backgroundColor: '#e3f2fd', borderRadius: '10px' }}>
            <h3>Всего заявок</h3>
            <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{totalTickets}</p>
          </div>
          <div style={{ flex: 1, padding: '20px', backgroundColor: '#fff3e0', borderRadius: '10px' }}>
            <h3>Новые</h3>
            <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{openTickets}</p>
          </div>
          <div style={{ flex: 1, padding: '20px', backgroundColor: '#e8f5e9', borderRadius: '10px' }}>
            <h3>В работе</h3>
            <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{inProgressTickets}</p>
          </div>
          <div style={{ flex: 1, padding: '20px', backgroundColor: '#f3e5f5', borderRadius: '10px' }}>
            <h3>Решено</h3>
            <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{resolvedTickets}</p>
          </div>
        </div>

        {/* Последние заявки */}
        <h2 style={{ marginTop: '40px' }}>Последние заявки</h2>
        {loading ? (
          <p>Загрузка...</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #ddd', textAlign: 'left' }}>
                <th style={{ padding: '10px' }}>ID</th>
                <th style={{ padding: '10px' }}>Тема</th>
                <th style={{ padding: '10px' }}>Статус</th>
                <th style={{ padding: '10px' }}>Исполнитель</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '10px' }}>#{ticket.id}</td>
                  <td style={{ padding: '10px' }}>{ticket.title}</td>
                  <td style={{ padding: '10px' }}>
                    {ticket.status_id === 1 ? 'Новая' : ticket.status_id === 2 ? 'В работе' : 'Решена'}
                  </td>
                  <td style={{ padding: '10px' }}>{ticket.assignee_id || 'Не назначен'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default Dashboard;