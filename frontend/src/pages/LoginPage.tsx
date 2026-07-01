import { useState } from 'react'
import {
  TextInput,
  PasswordInput,
  Button,
  Paper,
  Title,
  Text,
  Divider,
  Stack,
  Alert,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import { authApi } from '../api/auth'
import { authStore } from '../store/auth'

interface Props {
  onLogin: () => void
}

export default function LoginPage({ onLogin }: Props) {
  const [isRegister, setIsRegister] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const form = useForm({
    initialValues: {
      email: '',
      password: '',
      name: '',
    },
    validate: {
      email: (value) =>
        /^\S+@\S+$/.test(value) ? null : 'Введите корректный email',
      password: (value) =>
        value.length >= 8 ? null : 'Пароль должен быть не менее 8 символов',
      name: (value) =>
        !isRegister || value.length >= 2 ? null : 'Введите ваше имя',
    },
  })

  const handleSubmit = async (values: typeof form.values) => {
    setLoading(true)
    setError('')
    try {
      let result
      if (isRegister) {
        result = await authApi.register(values.email, values.password, values.name)
        notifications.show({
          title: 'Добро пожаловать!',
          message: `Аккаунт создан, ${result.user.name}!`,
          color: 'green',
        })
      } else {
        result = await authApi.login(values.email, values.password)
        notifications.show({
          title: 'Вход выполнен',
          message: `Привет, ${result.user.name}!`,
          color: 'green',
        })
      }
      authStore.setAuth(result.user, result.token)
      onLogin()
    } catch (err: any) {
      setError(err.response?.data?.error || 'Что-то пошло не так')
    } finally {
      setLoading(false)
    }
  }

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
        style={{ border: '1px solid var(--green-border)' }}
      >
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>🛒</div>
          <Title order={2} style={{ color: 'var(--text)' }}>
            Список вместе
          </Title>
          <Text size="sm" c="dimmed" mt={4}>
            Совместные покупки для всей семьи
          </Text>
        </div>

        {error && (
          <Alert color="red" mb="md" radius="md">
            {error}
          </Alert>
        )}

        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="sm">
            {isRegister && (
              <TextInput
                label="Ваше имя"
                placeholder="Иван"
                {...form.getInputProps('name')}
              />
            )}
            <TextInput
              label="Email"
              placeholder="your@email.com"
              {...form.getInputProps('email')}
            />
            <PasswordInput
              label="Пароль"
              placeholder="Минимум 8 символов"
              {...form.getInputProps('password')}
            />
            <Button
              type="submit"
              fullWidth
              loading={loading}
              mt="xs"
              style={{ background: 'var(--green-main)' }}
            >
              {isRegister ? 'Создать аккаунт' : 'Войти'}
            </Button>
          </Stack>
        </form>

        <Divider label="или" labelPosition="center" my="md" />

        <Button
          variant="outline"
          fullWidth
          onClick={() => {
            setIsRegister(!isRegister)
            setError('')
            form.reset()
          }}
          style={{
            borderColor: 'var(--green-main)',
            color: 'var(--green-main)',
          }}
        >
          {isRegister ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться'}
        </Button>
      </Paper>
    </div>
  )
}