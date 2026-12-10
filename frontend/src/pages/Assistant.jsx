import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

const ROLE_NAMES = { 1: 'Администратор', 2: 'Исполнитель', 3: 'Заявитель' };
const ROLE_HINTS = {
  1: 'Помогаю с вопросами администрирования и организации технической поддержки.',
  2: 'Помогаю диагностировать инциденты, анализировать обращения и готовить ответы заявителям.',
  3: 'Помогаю разобраться с технической проблемой и подсказываю безопасные шаги диагностики.',
};

function normalizeAssistantMarkdown(text) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\\([*_#.\x60-])/g, '$1')
    .replace(/[ \t]+$/gm, '');
}

function renderInlineMarkdown(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|\x60[^\x60]+\x60)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('\x60') && part.endsWith('\x60')) {
      return <code className="assistant-inline-code" key={index}>{part.slice(1, -1)}</code>;
    }
    return <span key={index}>{part}</span>;
  });
}

function renderAssistantMarkdown(content) {
  const lines = normalizeAssistantMarkdown(content).split('\n');
  return lines.map((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) return <div className="assistant-md-spacer" key={index} />;
    const heading = trimmed.match(/^#{1,3}\s+(.*)$/);
    if (heading) {
      return <h3 className="assistant-md-heading" key={index}>{renderInlineMarkdown(heading[1])}</h3>;
    }

    const indentation = line.match(/^\s*/)[0].length;
    const listStyle = { marginLeft: String(Math.min(indentation, 8) * 8) + 'px' };
    const bullet = trimmed.match(/^[-*+]\s+(.*)$/);
    if (bullet) {
      return (
        <div className="assistant-md-list-item" key={index} style={listStyle}>
          <span aria-hidden="true">•</span>
          <span>{renderInlineMarkdown(bullet[1])}</span>
        </div>
      );
    }

    const numbered = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
    if (numbered) {
      return (
        <div className="assistant-md-list-item" key={index} style={listStyle}>
          <span className="assistant-md-number">{numbered[1]}.</span>
          <span>{renderInlineMarkdown(numbered[2])}</span>
        </div>
      );
    }

    return <p className="assistant-md-paragraph" key={index}>{renderInlineMarkdown(trimmed)}</p>;
  });
}

function Assistant() {
  const [currentUser, setCurrentUser] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  const welcomeMessage = 'Здравствуйте! Я ИИ-помощник Service Desk. Опишите вашу задачу или проблему — постараюсь помочь.';

  const refreshConversations = async () => {
    const response = await api.get('/assistant/conversations');
    setConversations(response.data);
    return response.data;
  };

  const openConversation = async (conversationId) => {
    if (sending) return;
    setLoadingHistory(true);
    setError('');
    try {
      const response = await api.get('/assistant/conversations/' + conversationId);
      setActiveConversationId(response.data.id);
      setMessages(response.data.messages.map(({ role, content }) => ({ role, content })));
    } catch (err) {
      setError(err.response?.data?.detail || 'Не удалось открыть историю диалога.');
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    api.get('/users/me')
      .then((response) => setCurrentUser(response.data))
      .catch(() => setError('Не удалось загрузить данные пользователя. Обновите страницу или войдите в систему заново.'));

    refreshConversations()
      .then((items) => {
        if (items.length > 0) {
          return api.get('/assistant/conversations/' + items[0].id).then((response) => {
            setActiveConversationId(response.data.id);
            setMessages(response.data.messages.map(({ role, content }) => ({ role, content })));
          });
        }
        setMessages([{ role: 'assistant', content: welcomeMessage }]);
      })
      .catch(() => setError('Не удалось загрузить историю диалогов.'))
      .finally(() => setLoadingHistory(false));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.dispatchEvent(new Event('service-desk-auth-change'));
    navigate('/login', { replace: true });
  };

  const sendMessage = async (value) => {
    const content = value.trim();
    if (!content || sending) return;

    const userMessage = { role: 'user', content };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setDraft('');
    setError('');
    setSending(true);

    try {
      const response = await api.post('/assistant/chat', {
        conversation_id: activeConversationId,
        messages: nextMessages.slice(-12).map(({ role, content: messageContent }) => ({
          role,
          content: messageContent,
        })),
      });
      setActiveConversationId(response.data.conversation_id);
      setMessages((previous) => [...previous, { role: 'assistant', content: response.data.reply }]);
      await refreshConversations();
    } catch (err) {
      setError(err.response?.data?.detail || 'Не удалось получить ответ. Проверьте подключение и повторите попытку.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(draft);
  };

  const handleNewChat = () => {
    if (sending) return;
    setActiveConversationId(null);
    setMessages([{ role: 'assistant', content: 'Новый диалог начат. Опишите, с чем вам помочь.' }]);
    setError('');
    setDraft('');
  };

  const handleDeleteConversation = async (event, conversationId) => {
    event.stopPropagation();
    if (sending) return;
    try {
      await api.delete('/assistant/conversations/' + conversationId);
      const remaining = await refreshConversations();
      if (activeConversationId === conversationId) {
        setActiveConversationId(null);
        setMessages([{ role: 'assistant', content: 'Диалог удалён. Можете начать новый разговор.' }]);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Не удалось удалить диалог.');
    }
  };

  const username = currentUser?.username || localStorage.getItem('username') || 'Пользователь';
  const roleName = ROLE_NAMES[currentUser?.role_id] || 'Пользователь';
  const initials = username.slice(0, 1).toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">S</div><div><div className="brand-name">Service Desk</div><div className="brand-caption">Support workspace</div></div></div>
        <div className="nav-label">Рабочее пространство</div>
        <nav>
          <Link className="nav-link" to="/dashboard"><span className="nav-icon">⌂</span>Главная панель</Link>
          <Link className="nav-link" to="/tickets"><span className="nav-icon">▤</span>Заявки</Link>
          <Link className="nav-link active" to="/assistant"><span className="nav-icon">✧</span>ИИ-помощник</Link>
          {currentUser?.role_id === 1 && <Link className="nav-link" to="/employees"><span className="nav-icon">♙</span>Сотрудники</Link>}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-mini"><div className="avatar">{initials}</div><div><div className="profile-name">{username}</div><div className="profile-role">{roleName}</div></div></div>
          <button className="logout-button" onClick={handleLogout}>↪　Выйти из системы</button>
        </div>
      </aside>

      <main className="main-area assistant-main">
        <div className="content-wrap assistant-content">
          <header className="page-topbar">
            <div><div className="page-eyebrow">Интеллектуальная поддержка</div><h1 className="page-title">ИИ-помощник</h1><p className="page-subtitle">Задавайте вопросы и получайте рекомендации по техническим проблемам.</p></div>
            <div className="topbar-user"><div className="avatar">{initials}</div><span>{username}</span></div>
          </header>

          <section className="assistant-panel">
            <div className="assistant-header">
              <div className="assistant-identity">
                <div className="assistant-avatar">✧</div>
                <div><h2 className="panel-title">Помощник Service Desk</h2><p className="assistant-status"><span className="assistant-status-dot" /> Gemini · {roleName}</p></div>
              </div>
              <button className="btn btn-secondary btn-small" onClick={handleNewChat} disabled={sending}>＋ Новый диалог</button>
            </div>

            <div className="assistant-workspace">
              <aside className="assistant-history">
                <div className="assistant-history-heading">История диалогов</div>
                {loadingHistory && <div className="assistant-history-empty">Загрузка…</div>}
                {!loadingHistory && conversations.length === 0 && <div className="assistant-history-empty">Сохранённых диалогов пока нет.</div>}
                <div className="assistant-history-list">
                  {conversations.map((conversation) => (
                    <div className={'assistant-history-item ' + (activeConversationId === conversation.id ? 'active' : '')} key={conversation.id}>
                      <button className="assistant-history-open" onClick={() => openConversation(conversation.id)} disabled={sending || loadingHistory}>
                        <span className="assistant-history-title">{conversation.title}</span>
                        <span className="assistant-history-date">{new Date(conversation.updated_at).toLocaleDateString('ru-RU')}</span>
                      </button>
                      <button className="assistant-history-delete" onClick={(event) => handleDeleteConversation(event, conversation.id)} disabled={sending} title="Удалить диалог" aria-label="Удалить диалог">×</button>
                    </div>
                  ))}
                </div>
              </aside>

              <div className="assistant-chat-area">
                <div className="assistant-intro">
                  <strong>{ROLE_HINTS[currentUser?.role_id] || 'Помогаю с вопросами по работе Service Desk.'}</strong>
                  <span>Не отправляйте в чат пароли, коды подтверждения и другие секретные данные.</span>
                </div>

                <div className="assistant-messages" aria-live="polite">
                  {messages.map((message, index) => (
                    <div className={'assistant-message-row ' + (message.role === 'user' ? 'is-user' : 'is-assistant')} key={index}>
                      {message.role === 'assistant' && <div className="assistant-message-avatar">✧</div>}
                      <div className="assistant-bubble">
                        <div className="assistant-message-author">{message.role === 'user' ? 'Вы' : 'ИИ-помощник'}</div>
                        <div className="assistant-message-text">{message.role === 'assistant' ? renderAssistantMarkdown(message.content) : message.content}</div>
                      </div>
                    </div>
                  ))}
                  {sending && <div className="assistant-message-row is-assistant"><div className="assistant-message-avatar">✧</div><div className="assistant-bubble"><div className="assistant-message-author">ИИ-помощник</div><div className="assistant-typing"><span /><span /><span /> Формирую ответ…</div></div></div>}
                  <div ref={messagesEndRef} />
                </div>

                {error && <div className="notice notice-error assistant-error" role="alert">{error}</div>}

                <form className="assistant-composer" onSubmit={handleSubmit}>
                  <textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        handleSubmit(event);
                      }
                    }}
                    placeholder="Напишите сообщение… (Enter — отправить, Shift + Enter — новая строка)"
                    rows={2}
                    maxLength={4000}
                    disabled={sending}
                    aria-label="Сообщение ИИ-помощнику"
                  />
                  <div className="assistant-composer-footer"><span>{draft.length}/4000</span><button className="btn btn-primary" type="submit" disabled={!draft.trim() || sending}>{sending ? 'Отправка…' : 'Отправить　→'}</button></div>
                </form>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default Assistant;
