import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('username', username);
      formData.append('password', password);
      const response = await api.post('/users/login', formData);
      localStorage.setItem('token', response.data.access_token);
      localStorage.setItem('username', username);
      window.dispatchEvent(new Event('service-desk-auth-change'));
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError('Неверный логин или пароль. Проверьте введённые данные.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-aside">
        <div className="brand" style={{ padding: 0 }}><div className="brand-mark">S</div><div><div className="brand-name">Service Desk</div><div className="brand-caption">Support workspace</div></div></div>
        <div className="auth-aside-content">
          <div className="page-eyebrow" style={{ color: '#b8c3ff' }}>Единое пространство поддержки</div>
          <h1>Помощь начинается с простого обращения.</h1>
          <p>Создавайте заявки, следите за их обработкой и оставайтесь на связи с командой поддержки в одном удобном пространстве.</p>
        </div>
        <div className="auth-aside-foot">SERVICE DESK　·　СИСТЕМА УПРАВЛЕНИЯ ЗАЯВКАМИ</div>
      </section>
      <main className="auth-main">
        <div className="auth-form-wrap">
          <div className="page-eyebrow">С возвращением</div>
          <h2>Вход в систему</h2>
          <p className="auth-help">Введите свои учетные данные, чтобы продолжить работу.</p>
          {error && <div className="notice notice-error" role="alert">{error}</div>}
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field"><label htmlFor="login-username">Логин</label><input id="login-username" type="text" autoComplete="username" placeholder="Введите логин" value={username} onChange={(event) => setUsername(event.target.value)} required /></div>
            <div className="field"><label htmlFor="login-password">Пароль</label><input id="login-password" type="password" autoComplete="current-password" placeholder="Введите пароль" value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
            <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Выполняется вход…' : 'Войти в Service Desk　→'}</button>
          </form>
          <div className="auth-switch">Еще нет аккаунта? <Link to="/register">Зарегистрироваться</Link></div>
        </div>
      </main>
    </div>
  );
}

export default Login;
