import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // ИЗМЕНЕНО: убрали /api в начале, так как baseURL уже содержит /api
      await api.post('/users/register', { username, email, password });
      alert('Регистрация успешна! Теперь войдите.');
      navigate('/login');
    } catch (err) {
      setError('Ошибка регистрации. Возможно, пользователь уже существует.');
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'Arial, sans-serif' }}>
      {/* Левая часть (Приветствие) */}
      <div style={{ flex: 1, backgroundColor: '#3b5998', color: 'white', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
        <h1 style={{ fontSize: '2.5rem' }}>Welcome Back!</h1>
        <p>Enter your personal details to use all of site features</p>
        <Link to="/login" style={{ marginTop: '20px', padding: '10px 30px', border: '1px solid white', color: 'white', textDecoration: 'none', borderRadius: '20px' }}>SIGN IN</Link>
      </div>
      
      {/* Правая часть (Форма регистрации) */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '40px' }}>
        <h2>Create Account</h2>
        {error && <p style={{ color: 'red' }}>{error}</p>}
        <form onSubmit={handleSubmit} style={{ width: '100%', maxWidth: '300px' }}>
          <input type="text" placeholder="Name" value={username} onChange={(e) => setUsername(e.target.value)} required style={{ width: '100%', padding: '10px', margin: '10px 0', backgroundColor: '#f0f0f0', border: 'none', borderRadius: '5px' }} />
          <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ width: '100%', padding: '10px', margin: '10px 0', backgroundColor: '#f0f0f0', border: 'none', borderRadius: '5px' }} />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ width: '100%', padding: '10px', margin: '10px 0', backgroundColor: '#f0f0f0', border: 'none', borderRadius: '5px' }} />
          <button type="submit" style={{ width: '100%', padding: '10px', backgroundColor: '#5b21b6', color: 'white', border: 'none', borderRadius: '5px', marginTop: '10px', cursor: 'pointer' }}>SIGN UP</button>
        </form>
      </div>
    </div>
  );
}

export default Register;