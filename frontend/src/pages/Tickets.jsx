import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const STATUS_LABELS = {
  1: 'Новая',
  2: 'В работе',
  3: 'Ожидает',
  4: 'Решена',
  5: 'Закрыта',
  6: 'Отменена',
};

function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [detailsError, setDetailsError] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [assignees, setAssignees] = useState([]);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState('');
  const [assigning, setAssigning] = useState(false);
  const navigate = useNavigate();

  const fetchTickets = async () => {
    try {
      const response = await api.get('/tickets/');
      setTickets(response.data);
      setError('');
    } catch (err) {
      setError('Ошибка загрузки заявок.');
    }
  };

  const fetchCurrentUser = async () => {
    try {
      const response = await api.get('/users/me');
      setCurrentUser(response.data);
      if ([1, 2].includes(response.data.role_id)) {
        const staffResponse = await api.get('/users/assignees');
        setAssignees(staffResponse.data);
      }
    } catch (err) {
      setError('Не удалось определить текущего пользователя.');
    }
  };

  useEffect(() => {
    fetchTickets();
    fetchCurrentUser();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tickets/', { title, description });
      setTitle('');
      setDescription('');
      setShowForm(false);
      fetchTickets();
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка создания заявки.');
    }
  };

  const openTicket = async (ticket) => {
    setSelectedTicket(ticket);
    setSelectedAssigneeId(ticket.assignee_id ? String(ticket.assignee_id) : '');
    setComments([]);
    setCommentText('');
    setDetailsError('');
    setLoadingComments(true);
    try {
      const response = await api.get(`/tickets/${ticket.id}/comments`);
      setComments(response.data);
    } catch (err) {
      setDetailsError(err.response?.data?.detail || 'Не удалось загрузить комментарии.');
    } finally {
      setLoadingComments(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!selectedTicket || !commentText.trim()) return;
    try {
      const response = await api.post(`/tickets/${selectedTicket.id}/comments`, {
        text: commentText.trim(),
      });
      setComments((previous) => [...previous, response.data]);
      setCommentText('');
      setDetailsError('');
    } catch (err) {
      setDetailsError(err.response?.data?.detail || 'Не удалось добавить комментарий.');
    }
  };

  const handleStatusChange = async (e) => {
    const statusId = Number(e.target.value);
    if (!selectedTicket || !statusId) return;
    try {
      const response = await api.patch(`/tickets/${selectedTicket.id}/status`, {
        status_id: statusId,
      });
      setSelectedTicket((previous) => ({ ...previous, ...response.data }));
      setTickets((previous) =>
        previous.map((ticket) =>
          ticket.id === selectedTicket.id ? { ...ticket, ...response.data } : ticket
        )
      );
      setDetailsError('');
    } catch (err) {
      setDetailsError(err.response?.data?.detail || 'Не удалось изменить статус.');
    }
  };

  const handleAssign = async () => {
    if (!selectedTicket || !selectedAssigneeId) return;
    setAssigning(true);
    try {
      const response = await api.patch('/tickets/' + selectedTicket.id + '/assign', {
        assignee_id: Number(selectedAssigneeId),
      });
      setSelectedTicket((previous) => ({ ...previous, ...response.data }));
      setTickets((previous) => previous.map((ticket) =>
        ticket.id === selectedTicket.id ? { ...ticket, ...response.data } : ticket
      ));
      setDetailsError('');
    } catch (err) {
      setDetailsError(err.response?.data?.detail || 'Не удалось назначить исполнителя.');
    } finally {
      setAssigning(false);
    }
  };
  const isStaff = currentUser?.role_id === 1 || currentUser?.role_id === 2;
  const isRequester = currentUser?.role_id === 3;

  return (
    <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto', color: '#1f2937' }}>
      <h1>Список заявок</h1>

      <button onClick={() => navigate('/dashboard')} style={{ marginBottom: '10px' }}>
        Назад на главную
      </button>
      <button onClick={() => setShowForm(!showForm)} style={{ marginLeft: '10px', marginBottom: '10px' }}>
        {showForm ? 'Отменить' : 'Создать заявку'}
      </button>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      {showForm && (
        <form onSubmit={handleCreate} style={{ border: '1px solid #ccc', padding: '15px', marginBottom: '20px' }}>
          <h3>Новая заявка</h3>
          <div>
            <label>Тема:</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} />
          </div>
          <div>
            <label>Описание:</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} required />
          </div>
          <button type="submit">Отправить</button>
        </form>
      )}

      {tickets.length === 0 ? (
        <p>Заявок пока нет.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {tickets.map((ticket) => (
            <li key={ticket.id} style={{ marginBottom: '10px', border: '1px solid #ccc', padding: '12px', borderRadius: '6px', color: '#1f2937', backgroundColor: '#ffffff' }}>
              <button
                type="button"
                onClick={() => openTicket(ticket)}
                style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', fontSize: '16px', color: '#111827' }}
              >
                <strong>#{ticket.id}: {ticket.title}</strong>
              </button>
              <p>{ticket.description}</p>
              <small>Статус: {STATUS_LABELS[ticket.status_id] || 'Неизвестен'}</small>
              <div>
                <button type="button" onClick={() => openTicket(ticket)} style={{ marginTop: '8px' }}>
                  Открыть заявку
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {selectedTicket && (
        <section style={{ marginTop: '25px', border: '1px solid #888', borderRadius: '8px', padding: '16px', color: '#1f2937', backgroundColor: '#ffffff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <h2>Заявка #{selectedTicket.id}</h2>
            <button type="button" onClick={() => setSelectedTicket(null)}>Закрыть</button>
          </div>
          <h3>{selectedTicket.title}</h3>
          <p style={{ whiteSpace: 'pre-wrap' }}>{selectedTicket.description}</p>
          <p>Статус: <strong>{STATUS_LABELS[selectedTicket.status_id] || 'Неизвестен'}</strong></p>
          <p>Создатель: {selectedTicket.creator_username || (selectedTicket.creator_id === currentUser?.id ? currentUser.username : 'Пользователь #' + selectedTicket.creator_id)}</p>
          <p>Исполнитель: {selectedTicket.assignee_id
            ? (assignees.find((person) => person.id === selectedTicket.assignee_id)?.username || 'Пользователь #' + selectedTicket.assignee_id)
            : 'Не назначен'}</p>

          {isStaff && (
            <div style={{ marginTop: '12px' }}>
              <label htmlFor="ticket-assignee"><strong>Назначить исполнителя:</strong></label>{' '}
              <select
                id="ticket-assignee"
                value={selectedAssigneeId}
                onChange={(e) => setSelectedAssigneeId(e.target.value)}
              >
                <option value="">Выберите сотрудника</option>
                {assignees.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.username} ({person.role_id === 1 ? 'Администратор' : 'Исполнитель'})
                  </option>
                ))}
              </select>{' '}
              <button type="button" onClick={handleAssign} disabled={!selectedAssigneeId || assigning}>
                {assigning ? 'Назначение...' : 'Назначить'}
              </button>
            </div>
          )}

          {(isStaff || (isRequester && selectedTicket.creator_id === currentUser?.id)) && (
            <div style={{ marginTop: '12px' }}>
              <label htmlFor="ticket-status"><strong>Изменить статус:</strong></label>{' '}
              <select
                id="ticket-status"
                value={selectedTicket.status_id}
                onChange={handleStatusChange}
              >
                {Object.entries(STATUS_LABELS)
                  .filter(([id]) => isStaff || Number(id) === 5)
                  .map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
          )}

          <hr style={{ margin: '20px 0' }} />
          <h3>Комментарии</h3>
          {loadingComments ? (
            <p>Загрузка комментариев...</p>
          ) : comments.length === 0 ? (
            <p>Комментариев пока нет.</p>
          ) : (
            <ul style={{ paddingLeft: '20px' }}>
              {comments.map((comment) => (
                <li key={comment.id} style={{ marginBottom: '10px' }}>
                  <p style={{ marginBottom: '4px' }}>{comment.text}</p>
                  <small>{comment.username || 'Пользователь #' + comment.user_id} · {comment.created_at ? new Date(comment.created_at).toLocaleString() : ''}</small>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleAddComment} style={{ marginTop: '15px' }}>
            <label htmlFor="new-comment"><strong>Добавить комментарий:</strong></label>
            <textarea
              id="new-comment"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              required
              maxLength={5000}
              rows={3}
              style={{ display: 'block', width: '100%', margin: '8px 0' }}
              placeholder="Введите текст комментария"
            />
            <button type="submit" disabled={!commentText.trim()}>Отправить комментарий</button>
          </form>
          {detailsError && <p style={{ color: 'red' }}>{detailsError}</p>}
        </section>
      )}
    </div>
  );
}

export default Tickets;
