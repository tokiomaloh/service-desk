import { Fragment, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

const STATUS_LABELS = {
  1: 'Новая', 2: 'В работе', 3: 'Ожидает',
  4: 'Решена', 5: 'Закрыта', 6: 'Отменена',
};

const CATEGORY_LABELS = {
  SOFTWARE: 'Программное обеспечение',
  HARDWARE: 'Оборудование',
  NETWORK: 'Сеть и подключение',
};

const HISTORY_STATUS_LABELS = {
  NEW: 'Новая',
  IN_PROGRESS: 'В работе',
  PENDING: 'Ожидает',
  RESOLVED: 'Решена',
  CLOSED: 'Закрыта',
  CANCELLED: 'Отменена',
};

const PRIORITY_LABELS = {
  LOW: 'Низкий',
  MEDIUM: 'Средний',
  HIGH: 'Высокий',
  CRITICAL: 'Критический',
};

function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [priorities, setPriorities] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [priorityId, setPriorityId] = useState('');
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [ticketHistory, setTicketHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [detailsError, setDetailsError] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [assignees, setAssignees] = useState([]);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [creating, setCreating] = useState(false);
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

  const fetchReferenceData = async () => {
    try {
      const response = await api.get('/tickets/reference-data');
      setCategories(response.data.categories);
      setPriorities(response.data.priorities);
      if (response.data.categories.length) setCategoryId(String(response.data.categories[0].id));
      if (response.data.priorities.length) setPriorityId(String(response.data.priorities[1]?.id || response.data.priorities[0].id));
    } catch (err) {
      setError('Не удалось загрузить категории и приоритеты.');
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
    fetchReferenceData();
    fetchCurrentUser();
  }, []);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!categoryId || !priorityId) {
      setError('Выберите категорию и приоритет заявки.');
      return;
    }
    setCreating(true);
    try {
      await api.post('/tickets/', {
        title,
        description,
        category_id: Number(categoryId),
        priority_id: Number(priorityId),
      });
      setTitle('');
      setDescription('');
      setShowForm(false);
      await fetchTickets();
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка создания заявки.');
    } finally {
      setCreating(false);
    }
  };

  const fetchTicketHistory = async (ticketId) => {
    setLoadingHistory(true);
    try {
      const response = await api.get('/tickets/' + ticketId + '/history');
      setTicketHistory(response.data);
    } catch (err) {
      setDetailsError(err.response?.data?.detail || 'Не удалось загрузить историю изменений.');
    } finally {
      setLoadingHistory(false);
    }
  };

  const formatHistoryValue = (value) => HISTORY_STATUS_LABELS[value] || value || '—';

  const openTicket = async (ticket) => {
    if (selectedTicket?.id === ticket.id) {
      setSelectedTicket(null);
      return;
    }
    setSelectedTicket(ticket);
    setSelectedAssigneeId(ticket.assignee_id ? String(ticket.assignee_id) : '');
    setComments([]);
    setTicketHistory([]);
    setCommentText('');
    setDetailsError('');
    setLoadingComments(true);
    try {
      const [commentsResponse, historyResponse] = await Promise.all([
        api.get('/tickets/' + ticket.id + '/comments'),
        api.get('/tickets/' + ticket.id + '/history'),
      ]);
      setComments(commentsResponse.data);
      setTicketHistory(historyResponse.data);
    } catch (err) {
      setDetailsError(err.response?.data?.detail || 'Не удалось загрузить данные заявки.');
    } finally {
      setLoadingComments(false);
    }
  };

  const handleAddComment = async (event) => {
    event.preventDefault();
    if (!selectedTicket || !commentText.trim()) return;
    try {
      const response = await api.post('/tickets/' + selectedTicket.id + '/comments', { text: commentText.trim() });
      setComments((previous) => [...previous, response.data]);
      setCommentText('');
      setDetailsError('');
    } catch (err) {
      setDetailsError(err.response?.data?.detail || 'Не удалось добавить комментарий.');
    }
  };

  const handleStatusChange = async (event) => {
    const statusId = Number(event.target.value);
    if (!selectedTicket || !statusId) return;
    try {
      const response = await api.patch('/tickets/' + selectedTicket.id + '/status', { status_id: statusId });
      setSelectedTicket((previous) => ({ ...previous, ...response.data }));
      setTickets((previous) => previous.map((ticket) => ticket.id === selectedTicket.id ? { ...ticket, ...response.data } : ticket));
      setDetailsError('');
      await fetchTicketHistory(selectedTicket.id);
    } catch (err) {
      setDetailsError(err.response?.data?.detail || 'Не удалось изменить статус.');
    }
  };

  const handleAssign = async () => {
    if (!selectedTicket || !selectedAssigneeId) return;
    setAssigning(true);
    try {
      const response = await api.patch('/tickets/' + selectedTicket.id + '/assign', { assignee_id: Number(selectedAssigneeId) });
      setSelectedTicket((previous) => ({ ...previous, ...response.data }));
      setTickets((previous) => previous.map((ticket) => ticket.id === selectedTicket.id ? { ...ticket, ...response.data } : ticket));
      await fetchTickets();
      setDetailsError('');
      await fetchTicketHistory(selectedTicket.id);
    } catch (err) {
      setDetailsError(err.response?.data?.detail || 'Не удалось назначить исполнителя.');
    } finally {
      setAssigning(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.dispatchEvent(new Event('service-desk-auth-change'));
    navigate('/login', { replace: true });
  };

  const isStaff = currentUser?.role_id === 1 || currentUser?.role_id === 2;
  const isRequester = currentUser?.role_id === 3;
  const username = currentUser?.username || localStorage.getItem('username') || 'Пользователь';
  const roleName = currentUser?.role_id === 1 ? 'Администратор' : currentUser?.role_id === 2 ? 'Исполнитель' : 'Заявитель';
  const initials = username.slice(0, 1).toUpperCase();

  const categoryLabel = (name) => CATEGORY_LABELS[name] || name || 'Не указана';
  const priorityLabel = (name) => PRIORITY_LABELS[name] || name || 'Не указан';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">S</div><div><div className="brand-name">Service Desk</div><div className="brand-caption">Support workspace</div></div></div>
        <div className="nav-label">Рабочее пространство</div>
        <nav>
          <Link className="nav-link" to="/dashboard"><span className="nav-icon">⌂</span>Главная панель</Link>
          <Link className="nav-link active" to="/tickets"><span className="nav-icon">▤</span>Заявки</Link>
          <Link className="nav-link" to="/assistant"><span className="nav-icon">✧</span>ИИ-помощник</Link>
          {currentUser?.role_id === 1 && <Link className="nav-link" to="/employees"><span className="nav-icon">♙</span>Сотрудники</Link>}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-mini"><div className="avatar">{initials}</div><div><div className="profile-name">{username}</div><div className="profile-role">{roleName}</div></div></div>
          <button className="logout-button" onClick={handleLogout}>↪　Выйти из системы</button>
        </div>
      </aside>

      <main className="main-area">
        <div className="content-wrap">
          <header className="page-topbar">
            <div><div className="page-eyebrow">Управление обращениями</div><h1 className="page-title">Заявки</h1><p className="page-subtitle">Создавайте обращения и отслеживайте ход их выполнения.</p></div>
            <div className="topbar-user"><div className="avatar">{initials}</div><span>{username}</span></div>
          </header>

          {error && <div className="notice notice-error" role="alert">{error}</div>}
          <section className="panel">
            <div className="panel-header">
              <div><h2 className="panel-title">Все обращения</h2><p className="page-subtitle">{tickets.length} заявок в списке</p></div>
              <button className="btn btn-primary" onClick={() => { setShowForm((value) => !value); setError(''); }}>{showForm ? 'Закрыть форму' : '＋ Создать заявку'}</button>
            </div>
            {showForm && (
              <div className="panel-body" style={{ borderBottom: '1px solid var(--line)', background: '#fcfcff' }}>
                <form className="form-grid" onSubmit={handleCreate}>
                  <div><h3 className="panel-title" style={{ marginBottom: 15 }}>Новое обращение</h3></div>
                  <div className="field"><label htmlFor="ticket-title">Тема заявки</label><input id="ticket-title" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={200} placeholder="Например, не работает корпоративная почта" /></div>
                  <div className="field"><label htmlFor="ticket-description">Описание проблемы</label><textarea id="ticket-description" value={description} onChange={(event) => setDescription(event.target.value)} required placeholder="Опишите проблему подробнее…" /></div>
                  <div className="field"><label htmlFor="ticket-category">Категория</label><select className="control" id="ticket-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required><option value="" disabled>Выберите категорию</option>{categories.map((item) => <option key={item.id} value={item.id}>{categoryLabel(item.name)}</option>)}</select></div>
                  <div className="field"><label htmlFor="ticket-priority">Приоритет</label><select className="control" id="ticket-priority" value={priorityId} onChange={(event) => setPriorityId(event.target.value)} required><option value="" disabled>Выберите приоритет</option>{priorities.map((item) => <option key={item.id} value={item.id}>{priorityLabel(item.name)}</option>)}</select></div>
                  <div><button className="btn btn-primary" type="submit" disabled={creating || !categories.length || !priorities.length}>{creating ? 'Создание…' : 'Отправить заявку'}</button></div>
                </form>
              </div>
            )}
            <div className="panel-body">
              {tickets.length === 0 ? <div className="empty-state">Заявок пока нет. Создайте первое обращение.</div> : (
                <div className="ticket-list">
                  {tickets.map((ticket) => (
                    <Fragment key={ticket.id}>
                      <article className="ticket-card">
                        <div className="ticket-card-top">
                          <div style={{ minWidth: 0 }}>
                            <div className="ticket-number">ОБРАЩЕНИЕ №{ticket.id}</div>
                            <button className="ticket-title" onClick={() => openTicket(ticket)}>{ticket.title}</button>
                            <p className="ticket-description">{ticket.description}</p>
                          </div>
                          <span className={'status-pill status-' + ticket.status_id}>{STATUS_LABELS[ticket.status_id] || 'Неизвестен'}</span>
                        </div>
                        <div className="ticket-meta">
                          <span>Создатель: {ticket.creator_username || (ticket.creator_id === currentUser?.id ? username : 'Пользователь #' + ticket.creator_id)}</span>
                          <span>Исполнитель: {ticket.assignee_username || (ticket.assignee_id ? 'Пользователь #' + ticket.assignee_id : 'Не назначен')}</span>
                          <span>Категория: {categoryLabel(ticket.category_name)}</span>
                          <span>Приоритет: {priorityLabel(ticket.priority_name)}</span>
                        </div>
                        <div style={{ marginTop: 13 }}><button className="btn btn-secondary btn-small" onClick={() => openTicket(ticket)}>Открыть обращение　→</button></div>
                      </article>
                      {selectedTicket?.id === ticket.id && (
                        <section className="panel ticket-detail">
                          <div className="panel-header">
                            <div><div className="page-eyebrow">Карточка обращения</div><h2 className="panel-title">Заявка №{selectedTicket.id}</h2></div>
                            <button className="btn btn-secondary btn-small" onClick={() => setSelectedTicket(null)}>Закрыть　×</button>
                          </div>
                          <div className="panel-body">
                            <div className="detail-grid">
                              <div>
                                <h3 className="panel-title" style={{ fontSize: 17, marginBottom: 12 }}>{selectedTicket.title}</h3>
                                <p className="detail-description">{selectedTicket.description}</p>
                                <div className="detail-item"><div className="detail-label">Текущий статус</div><span className={'status-pill status-' + selectedTicket.status_id}>{STATUS_LABELS[selectedTicket.status_id] || 'Неизвестен'}</span></div>
                                <div className="detail-item"><div className="detail-label">Категория</div><div className="detail-value">{categoryLabel(selectedTicket.category_name)}</div></div>
                                <div className="detail-item"><div className="detail-label">Приоритет</div><div className="detail-value">{priorityLabel(selectedTicket.priority_name)}</div></div>
                                {(isStaff || (isRequester && selectedTicket.creator_id === currentUser?.id)) && (
                                  <div className="detail-item">
                                    <div className="detail-label">Изменить статус</div>
                                    <select className="control" id="ticket-status" value={selectedTicket.status_id} onChange={handleStatusChange}>
                                      {Object.entries(STATUS_LABELS).filter(([id]) => isStaff || Number(id) === selectedTicket.status_id || Number(id) === 5).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                                    </select>
                                    {isRequester && <div className="muted" style={{ fontSize: 10, marginTop: 6 }}>Заявитель может подтвердить закрытие своей заявки.</div>}
                                  </div>
                                )}
                                {isStaff && (
                                  <div className="detail-item">
                                    <div className="detail-label">Назначить исполнителя</div>
                                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                      <select className="control" style={{ flex: '1 1 200px' }} value={selectedAssigneeId} onChange={(event) => setSelectedAssigneeId(event.target.value)}>
                                        <option value="">Выберите сотрудника</option>
                                        {assignees.map((person) => <option key={person.id} value={person.id}>{person.username} ({person.role_id === 1 ? 'Администратор' : 'Исполнитель'})</option>)}
                                      </select>
                                      <button className="btn btn-primary" onClick={handleAssign} disabled={!selectedAssigneeId || assigning}>{assigning ? 'Назначение…' : 'Назначить'}</button>
                                    </div>
                                  </div>
                                )}
                              </div>
                              <aside>
                                <div className="detail-item"><div className="detail-label">Создатель</div><div className="detail-value">{selectedTicket.creator_username || (selectedTicket.creator_id === currentUser?.id ? username : 'Пользователь #' + selectedTicket.creator_id)}</div></div>
                                <div className="detail-item"><div className="detail-label">Исполнитель</div><div className="detail-value">{assignees.find((person) => person.id === selectedTicket.assignee_id)?.username || (selectedTicket.assignee_username || (selectedTicket.assignee_id ? 'Пользователь #' + selectedTicket.assignee_id : 'Не назначен'))}</div></div>
                                <div className="detail-item"><div className="detail-label">Номер заявки</div><div className="detail-value">#{selectedTicket.id}</div></div>
                              </aside>
                            </div>

                            <div style={{ borderTop: '1px solid var(--line)', margin: '10px 0 22px' }} />
                            <section className="history-section">
                              <div className="history-heading">
                                <div>
                                  <h3 className="panel-title">История изменений</h3>
                                  <p className="page-subtitle">Все изменения статуса и назначения исполнителя</p>
                                </div>
                                <span className="history-count">{ticketHistory.length}</span>
                              </div>
                              {loadingHistory ? (
                                <div className="empty-state">Загружаем историю…</div>
                              ) : ticketHistory.length === 0 ? (
                                <div className="empty-state history-empty">Изменений пока нет.</div>
                              ) : (
                                <div className="history-list">
                                  {ticketHistory.map((item) => (
                                    <article className="history-item" key={item.id}>
                                      <span className={'history-marker ' + (item.event_type === 'ASSIGNEE_CHANGED' ? 'history-marker-assignee' : '')} />
                                      <div className="history-content">
                                        <div className="history-event">
                                          {item.event_type === 'ASSIGNEE_CHANGED' ? 'Изменён исполнитель' : 'Изменён статус'}
                                        </div>
                                        {item.event_type === 'ASSIGNEE_CHANGED' ? (
                                          <div className="history-change">
                                            <span>{item.old_assignee_username || (item.old_assignee_id ? 'Пользователь #' + item.old_assignee_id : 'Не назначен')}</span>
                                            <span className="history-arrow">→</span>
                                            <strong>{item.new_assignee_username || (item.new_assignee_id ? 'Пользователь #' + item.new_assignee_id : 'Не назначен')}</strong>
                                          </div>
                                        ) : (
                                          <div className="history-change">
                                            <span>{formatHistoryValue(item.old_status)}</span>
                                            <span className="history-arrow">→</span>
                                            <strong>{formatHistoryValue(item.new_status)}</strong>
                                          </div>
                                        )}
                                        <div className="history-meta">
                                          <span>{item.username || 'Пользователь #' + item.user_id}</span>
                                          <span>·</span>
                                          <time dateTime={item.changed_at}>{item.changed_at ? new Date(item.changed_at).toLocaleString('ru-RU') : 'Дата не указана'}</time>
                                        </div>
                                      </div>
                                    </article>
                                  ))}
                                </div>
                              )}
                            </section>

                            <div style={{ borderTop: '1px solid var(--line)', margin: '22px 0' }} />
                            <div style={{ marginBottom: 15 }}><h3 className="panel-title">Обсуждение</h3><p className="page-subtitle">Комментарии и история общения по заявке</p></div>
                            {loadingComments ? <div className="empty-state">Загружаем комментарии…</div> : comments.length === 0 ? <div className="empty-state" style={{ padding: 18 }}>Комментариев пока нет.</div> : (
                              <div className="comment-list">
                                {comments.map((comment) => (
                                  <div className="comment-item" key={comment.id}><p className="comment-text">{comment.text}</p><div className="comment-meta">{comment.username || 'Пользователь #' + comment.user_id}　·　{comment.created_at ? new Date(comment.created_at).toLocaleString() : ''}</div></div>
                                ))}
                              </div>
                            )}
                            <form onSubmit={handleAddComment} className="form-grid" style={{ marginTop: 20 }}>
                              <div className="field"><label htmlFor="new-comment">Добавить комментарий</label><textarea id="new-comment" value={commentText} onChange={(event) => setCommentText(event.target.value)} required maxLength={5000} rows={3} placeholder="Напишите сообщение по этой заявке…" /></div>
                              <div><button className="btn btn-primary" type="submit" disabled={!commentText.trim()}>Отправить комментарий　→</button></div>
                            </form>
                            {detailsError && <div className="notice notice-error" style={{ marginTop: 14, marginBottom: 0 }} role="alert">{detailsError}</div>}
                          </div>
                        </section>
                      )}
                    </Fragment>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default Tickets;
