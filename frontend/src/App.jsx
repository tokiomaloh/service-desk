import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Tickets from './pages/Tickets';
import Register from './pages/Register';
import Employees from './pages/Employees'; // <-- Добавили импорт

function App() {
  // Проверяем, есть ли токен в localStorage
  const isAuthenticated = !!localStorage.getItem('token');

  return (
    <Router>
      <Routes>
        {/* Если не авторизован — показываем логин или регистрацию */}
        <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/dashboard" />} />
        <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to="/dashboard" />} />
        
        {/* Защищенные маршруты */}
        <Route path="/dashboard" element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" />} />
        <Route path="/tickets" element={isAuthenticated ? <Tickets /> : <Navigate to="/login" />} />
        <Route path="/employees" element={isAuthenticated ? <Employees /> : <Navigate to="/login" />} /> {/* <-- Новый маршрут */}
        
        {/* Если пользователь зашел на корень — перенаправляем на логин */}
        <Route path="/" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;