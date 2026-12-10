import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

const ROLE_NAMES = { 1: 'ADMIN', 2: 'AGENT', 3: 'REQUESTER' };

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [draftRoles, setDraftRoles] = useState({});
  const [currentUser, setCurrentUser] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingUserId, setSavingUserId] = useState(null);
  const navigate = useNavigate();

  const fetchEmployees = async () => {
    setError('');
    try {
      const meResponse = await api.get('/users/me');
      setCurrentUser(meResponse.data);
      if (meResponse.data.role_id !== 1) {
        setEmployees([]);
        setError('Просматривать список сотрудников может только администратор.');
        return;
      }
      const response = await api.get('/users/all');
      setEmployees(response.data);
      setDraftRoles(Object.fromEntries(response.data.map((employee) => [employee.id, employee.role_id])));
    } catch (err) {
      setError(err.response?.data?.detail || 'Не удалось загрузить список сотрудников.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchEmployees(); }, []);

  const handleRoleChange = (userId, roleId) => {
    setDraftRoles((current) => ({ ...current, [userId]: Number(roleId) }));
    setSuccess('');
    setError('');
  };

  const handleSaveRole = async (employee) => {
    const roleId = draftRoles[employee.id];
    if (roleId === employee.role_id) return;
    setSavingUserId(employee.id);
    setError('');
    setSuccess('');
    try {
      const response = await api.patch('/users/' + employee.id + '/role', { role_id: roleId });
      setEmployees((current) => current.map((item) => item.id === employee.id ? response.data : item));
      setDraftRoles((current) => ({ ...current, [employee.id]: response.data.role_id }));
      setSuccess('Роль пользователя «' + employee.username + '» изменена на ' + ROLE_NAMES[response.data.role_id] + '.');
    } catch (err) {
      setDraftRoles((current) => ({ ...current, [employee.id]: employee.role_id }));
      setError(err.response?.data?.detail || 'Не удалось изменить роль пользователя.');
    } finally {
      setSavingUserId(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.dispatchEvent(new Event('service-desk-auth-change'));
    navigate('/login', { replace: true });
  };

  const sections = [
    { id: 1, title: 'Администраторы', description: 'Полный доступ к управлению системой', icon: '✦' },
    { id: 2, title: 'Исполнители', description: 'Работа с назначенными обращениями', icon: '◈' },
    { id: 3, title: 'Заявители', description: 'Создание и отслеживание обращений', icon: '♙' },
  ];
  const username = currentUser?.username || localStorage.getItem('username') || 'Пользователь';
  const initials = username.slice(0, 1).toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">S</div><div><div className="brand-name">Service Desk</div><div className="brand-caption">Support workspace</div></div></div>
        <div className="nav-label">Рабочее пространство</div>
        <nav>
          <Link className="nav-link" to="/dashboard"><span className="nav-icon">⌂</span>Главная панель</Link>
          <Link className="nav-link" to="/tickets"><span className="nav-icon">▤</span>Заявки</Link>
          <Link className="nav-link" to="/assistant"><span className="nav-icon">✧</span>ИИ-помощник</Link>
          <Link className="nav-link active" to="/employees"><span className="nav-icon">♙</span>Сотрудники</Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-mini"><div className="avatar">{initials}</div><div><div className="profile-name">{username}</div><div className="profile-role">Администратор</div></div></div>
          <button className="logout-button" onClick={handleLogout}>↪　Выйти из системы</button>
        </div>
      </aside>

      <main className="main-area">
        <div className="content-wrap">
          <header className="page-topbar">
            <div><div className="page-eyebrow">Администрирование</div><h1 className="page-title">Сотрудники</h1><p className="page-subtitle">Управляйте учетными записями и распределением ролей.</p></div>
            <div className="topbar-user"><div className="avatar">{initials}</div><span>{username}</span></div>
          </header>

          {error && <div className="notice notice-error" role="alert">{error}</div>}
          {success && <div className="notice notice-success" role="status">{success}</div>}
          {loading ? <section className="panel"><div className="empty-state">Загружаем список сотрудников…</div></section> : currentUser?.role_id === 1 ? (
            <>
              <div className="stats-grid">
                <div className="stat-card"><div className="stat-top"><span>Всего учетных записей</span><span className="stat-icon">♙</span></div><div className="stat-number">{employees.length}</div><div className="stat-note">Зарегистрированные пользователи</div></div>
                <div className="stat-card"><div className="stat-top"><span>Администраторы</span><span className="stat-icon">✦</span></div><div className="stat-number">{employees.filter((item) => item.role_id === 1).length}</div><div className="stat-note">Управление системой</div></div>
                <div className="stat-card"><div className="stat-top"><span>Исполнители</span><span className="stat-icon">◈</span></div><div className="stat-number">{employees.filter((item) => item.role_id === 2).length}</div><div className="stat-note">Обработка заявок</div></div>
                <div className="stat-card"><div className="stat-top"><span>Заявители</span><span className="stat-icon">♧</span></div><div className="stat-number">{employees.filter((item) => item.role_id === 3).length}</div><div className="stat-note">Пользователи сервиса</div></div>
              </div>

              <div className="role-grid">
                {sections.map((section) => {
                  const members = employees.filter((employee) => employee.role_id === section.id);
                  return (
                    <section className="panel role-card" key={section.id}>
                      <div className="role-card-head"><div><h3>{section.icon}　{section.title}</h3><div className="page-subtitle">{section.description}</div></div><span className="role-count">{members.length}</span></div>
                      {members.length === 0 ? <div className="empty-state">В этой группе пока нет пользователей.</div> : members.map((employee) => (
                        <div className="employee-row" key={employee.id}>
                          <div className="employee-top">
                            <div className="avatar">{employee.username.slice(0, 1).toUpperCase()}</div>
                            <div style={{ minWidth: 0 }}><div className="employee-name">{employee.username}</div><div className="employee-email">{employee.email}</div></div>
                          </div>
                          <div className="employee-controls">
                            <select aria-label={'Роль пользователя ' + employee.username} value={draftRoles[employee.id] ?? employee.role_id} onChange={(event) => handleRoleChange(employee.id, event.target.value)} disabled={savingUserId === employee.id || employee.id === currentUser.id}>
                              <option value={1}>ADMIN</option><option value={2}>AGENT</option><option value={3}>REQUESTER</option>
                            </select>
                            <button className="btn btn-primary btn-small" onClick={() => handleSaveRole(employee)} disabled={savingUserId === employee.id || employee.id === currentUser.id || draftRoles[employee.id] === employee.role_id}>{savingUserId === employee.id ? '…' : 'Сохранить'}</button>
                          </div>
                          {employee.id === currentUser.id && <div className="muted" style={{ fontSize: 10, marginTop: 7 }}>Нельзя изменить собственную роль.</div>}
                        </div>
                      ))}
                    </section>
                  );
                })}
              </div>
            </>
          ) : !error ? <div className="notice notice-error">Недостаточно прав для просмотра сотрудников.</div> : null}
        </div>
      </main>
    </div>
  );
}

export default Employees;
