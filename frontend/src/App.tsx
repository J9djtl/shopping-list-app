import { useState } from 'react'
import { authStore } from './store/auth'
import LoginPage from './pages/LoginPage'
import MainPage from './pages/MainPage'
import JoinPage from './pages/JoinPage'

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(authStore.isLoggedIn())

  const handleLogin = () => setIsLoggedIn(true)
  const handleLogout = () => {
    authStore.clearAuth()
    setIsLoggedIn(false)
  }

  // Проверяем если ссылка вида /join/токен
  const path = window.location.pathname
  if (path.startsWith('/join/')) {
    const token = path.replace('/join/', '')
    return (
      <JoinPage
        token={token}
        isLoggedIn={isLoggedIn}
        onLogin={handleLogin}
        onLogout={handleLogout}
      />
    )
  }

  if (!isLoggedIn) {
    return <LoginPage onLogin={handleLogin} />
  }

  return <MainPage onLogout={handleLogout} />
}