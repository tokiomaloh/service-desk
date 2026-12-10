import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

const STATUS_LABELS = {
  1: 'Новая', 2: 'В работе', 3: 'Ожидает',
  4: 'Решена', 5: 'Закрыта', 6: 'Отменена',
};

function Dashboard() {
  const [tickets, setTickets] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const username = localStorage.getItem('username') || 'Пользователь';

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [ticketsResponse, userResponse] = await Promise.all([
          api.get('/tickets/'),
          api.get('/users/me'),
        ]);
        setTickets(ticketsResponse.data);
        setCurrentUser(userResponse.data);
      } catch (err) {
        console.error('Ошибка загрузки панели управления', err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.dispatchEvent(new Event('service-desk-auth-change'));
    navigate('/login', { replace: true });
  };

  const totalTickets = tickets.length;
  const newTickets = tickets.filter((ticket) => ticket.status_id === 1).length;
  const inProgressTickets = tickets.filter((ticket) => ticket.status_id === 2).length;
  const resolvedTickets = tickets.filter((ticket) => ticket.status_id === 4 || ticket.status_id === 5).length;
  const roleName = currentUser?.role_id === 1 ? 'Администратор' : currentUser?.role_id === 2 ? 'Исполнитель' : 'Заявитель';
  const initials = username.slice(0, 1).toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">S</div>
          <div><div className="brand-name">Service Desk</div><div className="brand-caption">Support workspace</div></div>
        </div>
        <div className="nav-label">Рабочее пространство</div>
        <nav>
          <Link className="nav-link active" to="/dashboard"><span className="nav-icon">⌂</span>Главная панель</Link>
          <Link className="nav-link" to="/tickets"><span className="nav-icon">▤</span>Заявки</Link>
          <Link className="nav-link" to="/assistant"><span className="nav-icon">✧</span>ИИ-помощник</Link>
          {currentUser?.role_id === 1 && <Link className="nav-link" to="/employees"><span className="nav-icon">♙</span>Сотрудники</Link>}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-mini">
            <div className="avatar">{initials}</div>
            <div><div className="profile-name">{username}</div><div className="profile-role">{roleName}</div></div>
          </div>
          <button className="logout-button" onClick={handleLogout}>↪　Выйти из системы</button>
        </div>
      </aside>

      <main className="main-area">
        <div className="content-wrap">
          <header className="page-topbar">
            <div>
              <div className="page-eyebrow">Обзор системы</div>
              <h1 className="page-title">Добро пожаловать, {username}!</h1>
              <p className="page-subtitle">Здесь собрана актуальная информация по обращениям.</p>
            </div>
            <div className="topbar-user"><div className="avatar">{initials}</div><span>{roleName}</span></div>
          </header>

          <div className="stats-grid">
            <div className="stat-card"><div className="stat-top"><span>Всего заявок</span><span className="stat-icon">▤</span></div><div className="stat-number">{loading ? '—' : totalTickets}</div><div className="stat-note">Доступные вам обращения</div></div>
            <div className="stat-card"><div className="stat-top"><span>Новые</span><span className="stat-icon">✦</span></div><div className="stat-number">{loading ? '—' : newTickets}</div><div className="stat-note">Ожидают рассмотрения</div></div>
            <div className="stat-card"><div className="stat-top"><span>В работе</span><span className="stat-icon">◷</span></div><div className="stat-number">{loading ? '—' : inProgressTickets}</div><div className="stat-note">Находятся в обработке</div></div>
            <div className="stat-card"><div className="stat-top"><span>Завершены</span><span className="stat-icon">✓</span></div><div className="stat-number">{loading ? '—' : resolvedTickets}</div><div className="stat-note">Решены или закрыты</div></div>
          </div>

          <section className="panel">
            <div className="panel-header">
              <div><h2 className="panel-title">Последние заявки</h2><p className="page-subtitle">Список обращений, доступных в вашей роли</p></div>
              <button className="btn btn-primary" onClick={() => navigate('/tickets')}>＋ Перейти к заявкам</button>
            </div>
            {loading ? <div className="empty-state">Загружаем данные…</div> : tickets.length === 0 ? <div className="empty-state">Пока нет заявок. Создайте первое обращение.</div> : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead><tr><th>Номер</th><th>Тема обращения</th><th>Статус</th><th>Исполнитель</th></tr></thead>
                  <tbody>
                    {tickets.slice(0, 6).map((ticket) => (
                      <tr key={ticket.id}>
                        <td>#{ticket.id}</td>
                        <td><button className="table-link" onClick={() => navigate('/tickets')}>{ticket.title}</button></td>
                        <td><span className={'status-pill status-' + ticket.status_id}>{STATUS_LABELS[ticket.status_id] || 'Неизвестен'}</span></td>
                        <td>{ticket.assignee_username || (ticket.assignee_id ? 'Пользователь #' + ticket.assignee_id : 'Не назначен')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
