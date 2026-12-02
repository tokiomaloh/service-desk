import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const ROLE_NAMES = {
  1: 'ADMIN',
  2: 'AGENT',
  3: 'REQUESTER',
};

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
      setDraftRoles(
        Object.fromEntries(response.data.map((employee) => [employee.id, employee.role_id]))
      );
    } catch (err) {
      setError(err.response?.data?.detail || 'Не удалось загрузить список сотрудников.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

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
      const response = await api.patch(`/users/${employee.id}/role`, { role_id: roleId });
      setEmployees((current) =>
        current.map((item) => item.id === employee.id ? response.data : item)
      );
      setDraftRoles((current) => ({ ...current, [employee.id]: response.data.role_id }));
      setSuccess(`Роль пользователя «${employee.username}» изменена на ${ROLE_NAMES[response.data.role_id]}.`);
    } catch (err) {
      setDraftRoles((current) => ({ ...current, [employee.id]: employee.role_id }));
      setError(err.response?.data?.detail || 'Не удалось изменить роль пользователя.');
    } finally {
      setSavingUserId(null);
    }
  };

  const roleSections = [
    { id: 1, title: 'Администраторы', color: '#dc3545' },
    { id: 2, title: 'Исполнители', color: '#007bff' },
    { id: 3, title: 'Пользователи', color: '#28a745' },
  ];

  return (
    <div style={{ padding: '20px' }}>
      <h1>Сотрудники</h1>
      <button onClick={() => navigate('/dashboard')} style={{ marginBottom: '20px' }}>
        Назад на главную
      </button>

      {error && <p role="alert" style={{ color: '#b02a37' }}>{error}</p>}
      {success && <p role="status" style={{ color: '#146c43' }}>{success}</p>}
      {loading ? (
        <p>Загрузка сотрудников...</p>
      ) : currentUser?.role_id === 1 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
          {roleSections.map((section) => {
            const sectionEmployees = employees.filter((employee) => employee.role_id === section.id);
            return (
              <section key={section.id} style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px' }}>
                <h3 style={{ color: section.color }}>{section.title}</h3>
                {sectionEmployees.length === 0 ? <p>Нет пользователей</p> : (
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    {sectionEmployees.map((employee) => (
                      <li key={employee.id} style={{ padding: '12px 0', borderBottom: '1px solid #eee' }}>
                        <div style={{ marginBottom: '8px' }}>
                          <strong>{employee.username}</strong>
                          <div style={{ color: '#666', fontSize: '0.9rem' }}>{employee.email}</div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                          <select
                            aria-label={`Роль пользователя ${employee.username}`}
                            value={draftRoles[employee.id] ?? employee.role_id}
                            onChange={(event) => handleRoleChange(employee.id, event.target.value)}
                            disabled={savingUserId === employee.id || employee.id === currentUser.id}
                          >
                            <option value={1}>ADMIN</option>
                            <option value={2}>AGENT</option>
                            <option value={3}>REQUESTER</option>
                          </select>
                          <button
                            onClick={() => handleSaveRole(employee)}
                            disabled={
                              savingUserId === employee.id ||
                              employee.id === currentUser.id ||
                              draftRoles[employee.id] === employee.role_id
                            }
                          >
                            {savingUserId === employee.id ? 'Сохранение...' : 'Сохранить'}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Employees;
