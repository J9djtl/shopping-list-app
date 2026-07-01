import { useState, useEffect } from 'react'
import { Text, Loader } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { type ShoppingList, listsApi } from '../api/lists'
import Sidebar from '../components/Sidebar'
import ListDetail from '../components/ListDetail'

interface Props {
  onLogout: () => void
}

export default function MainPage({ onLogout }: Props) {
  const [lists, setLists] = useState<ShoppingList[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [activePage, setActivePage] = useState<'lists' | 'profile'>('lists')

  useEffect(() => {
    loadLists()
  }, [])

  const loadLists = async () => {
    setLoading(true)
    try {
      const data = await listsApi.getAll()
      setLists(data)
      if (data.length > 0) {
        setSelectedId(data[0].id)
      }
    } catch {
      notifications.show({
        title: 'Ошибка',
        message: 'Не удалось загрузить списки',
        color: 'red',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleListUpdate = (updated: ShoppingList) => {
    setLists((prev) =>
      prev.map((l) => (l.id === updated.id ? updated : l))
    )
  }

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        overflow: 'hidden',
        background: 'var(--green-bg)',
      }}
    >
      <Sidebar
        lists={lists}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onListsChange={setLists}
        onLogout={onLogout}
        activePage={activePage}
        onPageChange={setActivePage}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
            <Loader color="green" />
          </div>
        ) : activePage === 'profile' ? (
          <div style={{ padding: 40 }}>
            <Text fw={600} size="xl" mb="md">Профиль</Text>
            <Text c="dimmed">Раздел профиля в разработке</Text>
          </div>
        ) : lists.length === 0 ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              gap: 12,
            }}
          >
            <Text style={{ fontSize: 48 }}>🛒</Text>
            <Text fw={600} size="lg" style={{ color: 'var(--text)' }}>
              Нет списков покупок
            </Text>
            <Text c="dimmed" size="sm">
              Создайте первый список в боковой панели
            </Text>
          </div>
        ) : selectedId ? (
          <ListDetail
            key={selectedId}
            listId={selectedId}
            onListUpdate={handleListUpdate}
          />
        ) : null}
      </div>
    </div>
  )
}