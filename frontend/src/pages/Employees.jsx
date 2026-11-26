import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        // Здесь мы запрашиваем список всех пользователей (нужно будет добавить эндпоинт на бэкенде)
        const response = await api.get('/users/all');
        setEmployees(response.data);
      } catch (err) {
        setError('Ошибка загрузки сотрудников. Возможно, у вас нет прав.');
      }
    };
    fetchEmployees();
  }, []);

  // Разделяем пользователей по ролям
  const admins = employees.filter(e => e.role_id === 1);
  const support = employees.filter(e => e.role_id === 2);
  const users = employees.filter(e => e.role_id === 3);

  return (
    <div style={{ padding: '20px' }}>
      <h1>Сотрудники</h1>
      
      <button onClick={() => navigate('/dashboard')} style={{ marginBottom: '20px' }}>
        Назад на главную
      </button>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      <div style={{ display: 'flex', gap: '20px' }}>
        {/* Администраторы */}
        <div style={{ flex: 1, border: '1px solid #ddd', padding: '15px', borderRadius: '8px' }}>
          <h3 style={{ color: '#dc3545' }}>Администраторы</h3>
          {admins.length === 0 ? <p>Нет администраторов</p> : (
            <ul>
              {admins.map(admin => (
                <li key={admin.id}>{admin.username} ({admin.email})</li>
              ))}
            </ul>
          )}
        </div>

        {/* Исполнители (Поддержка) */}
        <div style={{ flex: 1, border: '1px solid #ddd', padding: '15px', borderRadius: '8px' }}>
          <h3 style={{ color: '#007bff' }}>Исполнители</h3>
          {support.length === 0 ? <p>Нет исполнителей</p> : (
            <ul>
              {support.map(sup => (
                <li key={sup.id}>{sup.username} ({sup.email})</li>
              ))}
            </ul>
          )}
        </div>

        {/* Пользователи */}
        <div style={{ flex: 1, border: '1px solid #ddd', padding: '15px', borderRadius: '8px' }}>
          <h3 style={{ color: '#28a745' }}>Пользователи</h3>
          {users.length === 0 ? <p>Нет пользователей</p> : (
            <ul>
              {users.map(user => (
                <li key={user.id}>{user.username} ({user.email})</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default Employees;