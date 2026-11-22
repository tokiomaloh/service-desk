import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showForm, setShowForm] = useState(false);
  const navigate = useNavigate();

  // Загрузка заявок
  const fetchTickets = async () => {
    try {
      // ИЗМЕНЕНО: убрали /api в начале
      const response = await api.get('/tickets/');
      setTickets(response.data);
    } catch (err) {
      setError('Ошибка загрузки заявок.');
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  // Создание заявки
  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      // ИЗМЕНЕНО: убрали /api в начале
      await api.post('/tickets/', { title, description });
      setTitle('');
      setDescription('');
      setShowForm(false);
      fetchTickets(); // Обновляем список
    } catch (err) {
      setError('Ошибка создания заявки.');
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>Список заявок</h1>
      
      <button onClick={() => navigate('/dashboard')} style={{ marginBottom: '10px' }}>
        Назад на главную
      </button>
      <button onClick={() => setShowForm(!showForm)} style={{ marginLeft: '10px', marginBottom: '10px' }}>
        {showForm ? 'Отменить' : 'Создать заявку'}
      </button>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      {/* Форма создания */}
      {showForm && (
        <form onSubmit={handleCreate} style={{ border: '1px solid #ccc', padding: '15px', marginBottom: '20px' }}>
          <h3>Новая заявка</h3>
          <div>
            <label>Тема:</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div>
            <label>Описание:</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} required />
          </div>
          <button type="submit">Отправить</button>
        </form>
      )}

      {/* Список заявок */}
      {tickets.length === 0 ? (
        <p>Заявок пока нет.</p>
      ) : (
        <ul>
          {tickets.map((ticket) => (
            <li key={ticket.id} style={{ marginBottom: '10px', border: '1px solid #ccc', padding: '10px' }}>
              <strong>#{ticket.id}: {ticket.title}</strong>
              <p>{ticket.description}</p>
              <small>Статус: {ticket.status_id === 1 ? 'Новая' : 'В работе'}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default Tickets;