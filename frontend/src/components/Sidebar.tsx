import { useState } from 'react'
import {
  Stack,
  Text,
  Button,
  Modal,
  TextInput,
  ActionIcon,
  Tooltip,
} from '@mantine/core'
import { IconPlus, IconTrash, IconList, IconUser, IconDoorExit } from '@tabler/icons-react'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import { type ShoppingList, listsApi } from '../api/lists'
import { authStore } from '../store/auth'

interface Props {
  lists: ShoppingList[]
  selectedId: string | null
  onSelect: (id: string) => void
  onListsChange: (lists: ShoppingList[]) => void
  onLogout: () => void
  activePage: 'lists' | 'profile'
  onPageChange: (page: 'lists' | 'profile') => void
}

export default function Sidebar({
  lists,
  selectedId,
  onSelect,
  onListsChange,
  onLogout,
  activePage,
  onPageChange,
}: Props) {
  const [createOpen, setCreateOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const user = authStore.getUser()

  const form = useForm({
    initialValues: { name: '' },
    validate: {
      name: (v) => (v.trim().length >= 2 ? null : 'Минимум 2 символа'),
    },
  })

  const handleCreate = async (values: { name: string }) => {
    setLoading(true)
    try {
      const newList = await listsApi.create(values.name)
      onListsChange([newList, ...lists])
      onSelect(newList.id)
      setCreateOpen(false)
      form.reset()
      notifications.show({
        title: 'Список создан',
        message: `«${newList.name}» готов к использованию`,
        color: 'green',
      })
    } catch {
      notifications.show({
        title: 'Ошибка',
        message: 'Не удалось создать список',
        color: 'red',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (e: React.MouseEvent, listId: string, listName: string) => {
    e.stopPropagation()

    // Определяем владелец ли текущий пользователь
    const list = lists.find((l) => l.id === listId)
    const isOwner = list?.owner_id === user?.id
    const confirmText = isOwner
      ? `Удалить список «${listName}»? Он удалится у всех участников.`
      : `Покинуть список «${listName}»? Вы потеряете к нему доступ.`

    if (!confirm(confirmText)) return

    try {
      const result = await listsApi.delete(listId)
      const updated = lists.filter((l) => l.id !== listId)
      onListsChange(updated)
      if (selectedId === listId) {
        onSelect(updated[0]?.id || '')
      }
      notifications.show({
        title: result.action === 'deleted' ? 'Список удалён' : 'Вы покинули список',
        message:
          result.action === 'deleted'
            ? `«${listName}» удалён у всех участников`
            : `Вы покинули список «${listName}»`,
        color: 'green',
      })
    } catch {
      notifications.show({
        title: 'Ошибка',
        message: 'Не удалось выполнить действие',
        color: 'red',
      })
    }
  }

  return (
    <>
      <div
        style={{
          width: 240,
          background: '#fff',
          borderRight: '1px solid var(--green-border)',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          flexShrink: 0,
        }}
      >
        {/* Логотип */}
        <div
          style={{
            padding: '16px',
            borderBottom: '1px solid var(--green-border)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span style={{ fontSize: 22 }}>🛒</span>
          <Text fw={600} style={{ color: 'var(--green-main)' }}>
            Список вместе
          </Text>
        </div>

        {/* Навигация */}
        <div style={{ padding: '8px' }}>
          <div
            onClick={() => onPageChange('lists')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 10px',
              borderRadius: 8,
              cursor: 'pointer',
              background: activePage === 'lists' ? 'var(--green-soft)' : 'transparent',
              color: activePage === 'lists' ? 'var(--green-main)' : 'var(--muted)',
              fontWeight: activePage === 'lists' ? 500 : 400,
              fontSize: 13,
              marginBottom: 2,
            }}
          >
            <IconList size={16} />
            Мои списки
            {lists.length > 0 && (
              <span
                style={{
                  marginLeft: 'auto',
                  background: 'var(--green-main)',
                  color: '#fff',
                  borderRadius: 20,
                  padding: '1px 7px',
                  fontSize: 10,
                }}
              >
                {lists.length}
              </span>
            )}
          </div>

          <div
            onClick={() => onPageChange('profile')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 10px',
              borderRadius: 8,
              cursor: 'pointer',
              background: activePage === 'profile' ? 'var(--green-soft)' : 'transparent',
              color: activePage === 'profile' ? 'var(--green-main)' : 'var(--muted)',
              fontWeight: activePage === 'profile' ? 500 : 400,
              fontSize: 13,
            }}
          >
            <IconUser size={16} />
            Профиль
          </div>
        </div>

        {/* Список */}
        {activePage === 'lists' && (
          <>
            <Text
              size="xs"
              fw={600}
              style={{
                color: 'var(--muted2)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                padding: '8px 16px 4px',
              }}
            >
              Списки
            </Text>

            <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px' }}>
              {lists.length === 0 ? (
                <Text size="xs" c="dimmed" ta="center" mt="md">
                  Нет списков
                </Text>
              ) : (
                lists.map((list) => (
                  <div
                    key={list.id}
                    onClick={() => onSelect(list.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 10px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      marginBottom: 2,
                      background:
                        selectedId === list.id ? 'var(--green-soft)' : 'transparent',
                      borderRight:
                        selectedId === list.id
                          ? '3px solid var(--green-main)'
                          : '3px solid transparent',
                    }}
                  >
                    <div>
                      <Text
                        size="sm"
                        fw={500}
                        style={{
                          color:
                            selectedId === list.id ? 'var(--green-main)' : 'var(--text)',
                        }}
                      >
                        {list.name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {list.items?.length ?? 0} товаров
                      </Text>
                    </div>
                    <Tooltip
                      label={list.owner_id === user?.id ? 'Удалить список' : 'Покинуть список'}
                      position="right"
                    >
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        size="sm"
                        onClick={(e) => handleDelete(e, list.id, list.name)}
                      >
                        {list.owner_id === user?.id ? (
                          <IconTrash size={14} />
                        ) : (
                          <IconDoorExit size={14} />
                        )}
                      </ActionIcon>
                    </Tooltip>
                  </div>
                ))
              )}
            </div>

            <div style={{ padding: 8 }}>
              <Button
                variant="subtle"
                fullWidth
                leftSection={<IconPlus size={14} />}
                onClick={() => setCreateOpen(true)}
                style={{
                  border: '1.5px dashed var(--green-border)',
                  color: 'var(--muted)',
                }}
              >
                Новый список
              </Button>
            </div>
          </>
        )}

        {/* Пользователь внизу */}
        <div
          style={{
            padding: '12px 16px',
            borderTop: '1px solid var(--green-border)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: 'var(--green-main)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 11,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <Text size="sm" style={{ flex: 1, color: 'var(--text)' }} truncate>
            {user?.name}
          </Text>
          <Button variant="subtle" size="xs" color="red" onClick={onLogout}>
            Выйти
          </Button>
        </div>
      </div>

      {/* Модальное окно создания списка */}
      <Modal
        opened={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Новый список покупок"
        radius="md"
      >
        <form onSubmit={form.onSubmit(handleCreate)}>
          <Stack>
            <TextInput
              label="Название списка"
              placeholder="Продукты на неделю"
              {...form.getInputProps('name')}
              autoFocus
            />
            <Button
              type="submit"
              loading={loading}
              style={{ background: 'var(--green-main)' }}
            >
              Создать
            </Button>
          </Stack>
        </form>
      </Modal>
    </>
  )
}