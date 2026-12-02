import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await api.post('/users/register', { username, email, password });
      setSuccess('Регистрация прошла успешно. Сейчас вы перейдёте на страницу входа.');
      window.setTimeout(() => navigate('/login'), 900);
    } catch (err) {
      setError(err.response?.data?.detail || 'Не удалось создать аккаунт. Возможно, логин или email уже используются.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-aside">
        <div className="brand" style={{ padding: 0 }}><div className="brand-mark">S</div><div><div className="brand-name">Service Desk</div><div className="brand-caption">Support workspace</div></div></div>
        <div className="auth-aside-content">
          <div className="page-eyebrow" style={{ color: '#b8c3ff' }}>Начните работу</div>
          <h1>Ваша команда поддержки — на одной платформе.</h1>
          <p>Зарегистрируйтесь, чтобы отправлять обращения, получать ответы специалистов и отслеживать решение вопросов.</p>
        </div>
        <div className="auth-aside-foot">БЫСТРО　·　ПОНЯТНО　·　УДОБНО</div>
      </section>
      <main className="auth-main">
        <div className="auth-form-wrap">
          <div className="page-eyebrow">Новый пользователь</div>
          <h2>Создать аккаунт</h2>
          <p className="auth-help">Заполните форму. После регистрации вы сможете войти в систему.</p>
          {error && <div className="notice notice-error" role="alert">{error}</div>}
          {success && <div className="notice notice-success" role="status">{success}</div>}
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field"><label htmlFor="register-username">Имя пользователя</label><input id="register-username" type="text" autoComplete="username" placeholder="Придумайте логин" value={username} onChange={(event) => setUsername(event.target.value)} required minLength={3} /></div>
            <div className="field"><label htmlFor="register-email">Электронная почта</label><input id="register-email" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
            <div className="field"><label htmlFor="register-password">Пароль</label><input id="register-password" type="password" autoComplete="new-password" placeholder="Создайте пароль" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} /></div>
            <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Создание аккаунта…' : 'Зарегистрироваться　→'}</button>
          </form>
          <div className="auth-switch">Уже есть аккаунт? <Link to="/login">Войти</Link></div>
        </div>
      </main>
    </div>
  );
}

export default Register;
