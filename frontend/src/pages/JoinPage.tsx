import { useEffect, useState } from 'react'
import { Text, Button, Loader, Paper } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { listsApi } from '../api/lists'
import LoginPage from './LoginPage'

interface Props {
  token: string
  isLoggedIn: boolean
  onLogin: () => void
  onLogout: () => void
}

export default function JoinPage({ token, isLoggedIn, onLogin }: Props) {
  const [loading, setLoading] = useState(false)
  const [joined, setJoined] = useState(false)
  const [listName, setListName] = useState('')

  // Как только пользователь вошёл — автоматически вступаем в список
  useEffect(() => {
    if (isLoggedIn) {
      handleJoin()
    }
  }, [isLoggedIn])

  const handleJoin = async () => {
    setLoading(true)
    try {
      const list = await listsApi.joinByInvite(token)
      setListName(list.name)
      setJoined(true)
      notifications.show({
        title: 'Вы вступили в список!',
        message: `Теперь у вас есть доступ к «${list.name}»`,
        color: 'green',
      })
    } catch {
      notifications.show({
        title: 'Ошибка',
        message: 'Ссылка недействительна или истекла',
        color: 'red',
      })
    } finally {
      setLoading(false)
    }
  }

  // Если не авторизован — показываем страницу входа
  if (!isLoggedIn) {
    return (
      <div>
        <div
          style={{
            background: 'var(--green-main)',
            color: '#fff',
            padding: '10px 20px',
            textAlign: 'center',
            fontSize: 13,
          }}
        >
          🔗 Вас пригласили в список покупок — войдите или зарегистрируйтесь чтобы принять приглашение
        </div>
        <LoginPage onLogin={onLogin} />
      </div>
    )
  }

  // Авторизован — показываем статус вступления
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--green-bg)',
      }}
    >
      <Paper
        shadow="md"
        p={40}
        w={400}
        radius="lg"
        style={{ border: '1px solid var(--green-border)', textAlign: 'center' }}
      >
        {loading ? (
          <>
            <Loader color="green" mb="md" />
            <Text c="dimmed">Вступаем в список...</Text>
          </>
        ) : joined ? (
          <>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>🎉</Text>
            <Text fw={600} size="lg" mb="sm">
              Вы вступили в список!
            </Text>
            <Text c="dimmed" size="sm" mb="lg">
              «{listName}» теперь доступен вам
            </Text>
            <Button
              style={{ background: 'var(--green-main)' }}
              onClick={() => (window.location.href = '/')}
            >
              Открыть приложение
            </Button>
          </>
        ) : (
          <>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>🛒</Text>
            <Text fw={600} size="lg" mb="sm">
              Приглашение в список
            </Text>
            <Text c="dimmed" size="sm" mb="lg">
              Нажмите кнопку чтобы принять приглашение
            </Text>
            <Button
              fullWidth
              loading={loading}
              style={{ background: 'var(--green-main)' }}
              onClick={handleJoin}
            >
              Принять приглашение
            </Button>
          </>
        )}
      </Paper>
    </div>
  )
}