import { useState, useEffect } from 'react'
import {
  Text,
  Button,
  TextInput,
  NumberInput,
  Select,
  ActionIcon,
  Tooltip,
  Badge,
  Loader,
  Modal,
  Stack,
  Group,
  Paper,
  Checkbox,
  CopyButton,
} from '@mantine/core'
import {
  IconPlus,
  IconTrash,
  IconEdit,
  IconUsers,
  IconSearch,
  IconCheck,
  IconPencil,
} from '@tabler/icons-react'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import type { ShoppingList, Item, Suggestion } from '../api/lists'
import { listsApi } from '../api/lists';
interface Props {
  listId: string
  onListUpdate: (list: ShoppingList) => void
}

const CATEGORIES = [
  'Молочные',
  'Мясо и рыба',
  'Овощи',
  'Фрукты',
  'Выпечка',
  'Бакалея',
  'Напитки',
  'Сладкое',
  'Замороженное',
  'Бытовая химия',
  'Разное',
]

const UNITS = ['шт', 'кг', 'г', 'л', 'мл', 'упак.', 'пач.', 'бут.']

export default function ListDetail({ listId, onListUpdate }: Props) {
  const [list, setList] = useState<ShoppingList | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [inviteUrl, setInviteUrl] = useState('')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [editItem, setEditItem] = useState<Item | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [addLoading, setAddLoading] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [renameOpen, setRenameOpen] = useState(false)

  const renameForm = useForm({
    initialValues: { name: '' },
    validate: {
      name: (v) => (v.trim().length >= 2 ? null : 'Минимум 2 символа'),
    },
  })

  const addForm = useForm({
    initialValues: {
      name: '',
      category: 'Разное',
      quantity: 1,
      unit: 'шт',
    },
    validate: {
      name: (v) => (v.trim().length >= 1 ? null : 'Введите название'),
    },
  })

  const editForm = useForm({
    initialValues: {
      name: '',
      category: 'Разное',
      quantity: 1,
      unit: 'шт',
    },
  })

  // Загружаем список
  useEffect(() => {
    loadList()
  }, [listId])

  // Автодополнение
  useEffect(() => {
    const query = addForm.values.name
    if (query.length < 2) {
      setSuggestions([])
      return
    }
    const timer = setTimeout(async () => {
      const results = await listsApi.suggest(query)
      setSuggestions(results)
    }, 300)
    return () => clearTimeout(timer)
  }, [addForm.values.name])

  const loadList = async () => {
    setLoading(true)
    try {
      const data = await listsApi.getOne(listId)
      setList(data)
      onListUpdate(data)
    } catch {
      notifications.show({
        title: 'Ошибка',
        message: 'Не удалось загрузить список',
        color: 'red',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAddItem = async (values: typeof addForm.values) => {
    setAddLoading(true)
    try {
      const item = await listsApi.addItem(
        listId,
        values.name,
        values.category,
        values.quantity,
        values.unit
      )
      const updated = {
        ...list!,
        items: [...(list?.items || []), item],
      }
      setList(updated)
      onListUpdate(updated)
      addForm.reset()
      addForm.setValues({ name: '', category: 'Разное', quantity: 1, unit: 'шт' })
      setSuggestions([])
      notifications.show({
        title: 'Товар добавлен',
        message: `«${item.name}» добавлен в список`,
        color: 'green',
      })
    } catch {
      notifications.show({
        title: 'Ошибка',
        message: 'Не удалось добавить товар',
        color: 'red',
      })
    } finally {
      setAddLoading(false)
    }
  }

  const handleToggle = async (item: Item) => {
    try {
      const updated = await listsApi.toggleItem(listId, item.id)
      const updatedList = {
        ...list!,
        items: list!.items.map((i) => (i.id === updated.id ? updated : i)),
      }
      setList(updatedList)
      onListUpdate(updatedList)
    } catch {
      notifications.show({
        title: 'Ошибка',
        message: 'Не удалось обновить товар',
        color: 'red',
      })
    }
  }

  const handleDelete = async (item: Item) => {
    if (!confirm(`Удалить «${item.name}»?`)) return
    try {
      await listsApi.deleteItem(listId, item.id)
      const updatedList = {
        ...list!,
        items: list!.items.filter((i) => i.id !== item.id),
      }
      setList(updatedList)
      onListUpdate(updatedList)
      notifications.show({
        title: 'Товар удалён',
        message: `«${item.name}» удалён`,
        color: 'green',
      })
    } catch {
      notifications.show({
        title: 'Ошибка',
        message: 'Не удалось удалить товар',
        color: 'red',
      })
    }
  }

  const handleEditOpen = (item: Item) => {
    setEditItem(item)
    editForm.setValues({
      name: item.name,
      category: item.category || 'Разное',
      quantity: item.quantity,
      unit: item.unit || 'шт',
    })
    setEditOpen(true)
  }

  const handleEditSave = async (values: typeof editForm.values) => {
    if (!editItem) return
    try {
      const updated = await listsApi.updateItem(
        listId,
        editItem.id,
        values.name,
        values.category,
        values.quantity,
        values.unit
      )
      const updatedList = {
        ...list!,
        items: list!.items.map((i) => (i.id === updated.id ? updated : i)),
      }
      setList(updatedList)
      onListUpdate(updatedList)
      setEditOpen(false)
      notifications.show({
        title: 'Товар обновлён',
        message: `«${updated.name}» обновлён`,
        color: 'green',
      })
    } catch {
      notifications.show({
        title: 'Ошибка',
        message: 'Не удалось обновить товар',
        color: 'red',
      })
    }
  }

  const handleInvite = async () => {
    try {
      const res = await listsApi.createInvite(listId)
      setInviteUrl(res.invite_url)
      setInviteOpen(true)
    } catch {
      notifications.show({
        title: 'Ошибка',
        message: 'Не удалось создать ссылку',
        color: 'red',
      })
    }
  }

  const handleRenameOpen = () => {
    renameForm.setValues({ name: list?.name || '' })
    setRenameOpen(true)
  }

  const handleRenameSave = async (values: { name: string }) => {
    setRenaming(true)
    try {
      const updated = await listsApi.rename(listId, values.name)
      const updatedList = { ...list!, name: updated.name }
      setList(updatedList)
      onListUpdate(updatedList)
      setRenameOpen(false)
      notifications.show({
        title: 'Название изменено',
        message: `Список переименован в «${updated.name}»`,
        color: 'green',
      })
    } catch {
      notifications.show({
        title: 'Ошибка',
        message: 'Не удалось переименовать список',
        color: 'red',
      })
    } finally {
      setRenaming(false)
    }
  }

  const handleSuggestionClick = (suggestion: Suggestion) => {
    addForm.setValues({
      ...addForm.values,
      name: suggestion.name,
      category: suggestion.category || 'Разное',
    })
    setSuggestions([])
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
        <Loader color="green" />
      </div>
    )
  }

  if (!list) return null

  // Группируем товары по категориям
  const filteredItems = (list.items || []).filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  )
  const grouped = filteredItems.reduce((acc, item) => {
    const cat = item.category || 'Разное'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(item)
    return acc
  }, {} as Record<string, Item[]>)

  const checkedCount = (list.items || []).filter((i) => i.is_checked).length
  const totalCount = (list.items || []).length

  return (
    <>
      {/* Шапка */}
      <div
        style={{
          background: '#fff',
          padding: '14px 24px',
          borderBottom: '1px solid var(--green-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Text fw={600} size="lg" style={{ color: 'var(--text)' }}>
              {list.name}
            </Text>
            <Tooltip label="Переименовать список">
              <ActionIcon
                variant="subtle"
                size="sm"
                onClick={handleRenameOpen}
              >
                <IconPencil size={14} />
              </ActionIcon>
            </Tooltip>
          </div>
          <Text size="xs" c="dimmed">
            {totalCount} товаров · {checkedCount} куплено
            {list.members && list.members.length > 1 &&
              ` · ${list.members.length} участника`}
          </Text>
        </div>
        <Group gap="sm">
          <Button
            variant="outline"
            size="sm"
            leftSection={<IconUsers size={14} />}
            onClick={handleInvite}
            style={{ borderColor: 'var(--green-main)', color: 'var(--green-main)' }}
          >
            Пригласить
          </Button>
        </Group>
      </div>

      {/* Основной контент */}
      <div
        style={{
          display: 'flex',
          gap: 16,
          padding: '16px 24px',
          flex: 1,
          overflow: 'hidden',
        }}
      >
        {/* Левая колонка — список товаров */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <TextInput
            placeholder="🔍 Поиск в списке..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftSection={<IconSearch size={14} />}
            mb="md"
            style={{ maxWidth: 400 }}
          />

          {Object.keys(grouped).length === 0 ? (
            <Text c="dimmed" ta="center" mt={40}>
              {search ? 'Ничего не найдено' : 'Список пустой — добавьте первый товар!'}
            </Text>
          ) : (
            Object.entries(grouped).map(([category, items]) => (
              <div key={category} style={{ marginBottom: 16 }}>
                <Text
                  size="xs"
                  fw={600}
                  style={{
                    color: 'var(--muted2)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    marginBottom: 6,
                  }}
                >
                  {category}
                </Text>
                <Stack gap={4}>
                  {items.map((item) => (
                    <Paper
                      key={item.id}
                      p="sm"
                      radius="md"
                      style={{
                        border: '1px solid var(--green-border)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        opacity: item.is_checked ? 0.6 : 1,
                      }}
                    >
                      <Checkbox
                        checked={item.is_checked}
                        onChange={() => handleToggle(item)}
                        color="green"
                        radius="sm"
                      />
                      <Text
                        size="sm"
                        style={{
                          flex: 1,
                          color: 'var(--text)',
                          textDecoration: item.is_checked ? 'line-through' : 'none',
                        }}
                      >
                        {item.name}
                      </Text>
                      <Text size="xs" c="dimmed" style={{ minWidth: 60, textAlign: 'right' }}>
                        {item.quantity} {item.unit}
                      </Text>
                      <Badge size="xs" style={{ background: 'var(--green-soft)', color: 'var(--green-main)' }}>
                        {item.category}
                      </Badge>
                      <Tooltip label="Редактировать">
                        <ActionIcon
                          variant="subtle"
                          size="sm"
                          onClick={() => handleEditOpen(item)}
                        >
                          <IconEdit size={14} />
                        </ActionIcon>
                      </Tooltip>
                      <Tooltip label="Удалить">
                        <ActionIcon
                          variant="subtle"
                          color="red"
                          size="sm"
                          onClick={() => handleDelete(item)}
                        >
                          <IconTrash size={14} />
                        </ActionIcon>
                      </Tooltip>
                    </Paper>
                  ))}
                </Stack>
              </div>
            ))
          )}
        </div>

        {/* Правая колонка — форма добавления */}
        <div style={{ width: 280, flexShrink: 0 }}>
          <Paper
            p="md"
            radius="md"
            style={{ border: '1px solid var(--green-border)', position: 'sticky', top: 0 }}
          >
            <Text fw={600} mb="sm" style={{ color: 'var(--text)' }}>
              Добавить товар
            </Text>
            <form onSubmit={addForm.onSubmit(handleAddItem)}>
              <Stack gap="xs">
                <div style={{ position: 'relative' }}>
                  <TextInput
                    label="Название"
                    placeholder="Начните вводить..."
                    {...addForm.getInputProps('name')}
                    autoComplete="off"
                  />
                  {suggestions.length > 0 && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        background: '#fff',
                        border: '1px solid var(--green-border)',
                        borderRadius: 8,
                        zIndex: 100,
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      }}
                    >
                      {suggestions.map((s, i) => (
                        <div
                          key={i}
                          onClick={() => handleSuggestionClick(s)}
                          style={{
                            padding: '8px 12px',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 13,
                            borderBottom: i < suggestions.length - 1
                              ? '1px solid var(--green-bg)'
                              : 'none',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'var(--green-soft)'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = '#fff'
                          }}
                        >
                          <span style={{ color: 'var(--text)' }}>{s.name}</span>
                          <span style={{ color: 'var(--muted2)', fontSize: 11 }}>
                            {s.category}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Group grow>
                  <NumberInput
                    label="Количество"
                    min={0.1}
                    step={1}
                    {...addForm.getInputProps('quantity')}
                  />
                  <Select
                    label="Единица"
                    data={UNITS}
                    {...addForm.getInputProps('unit')}
                  />
                </Group>

                <Select
                  label="Категория"
                  data={CATEGORIES}
                  {...addForm.getInputProps('category')}
                  searchable
                />

                <Button
                  type="submit"
                  fullWidth
                  loading={addLoading}
                  leftSection={<IconPlus size={14} />}
                  style={{ background: 'var(--green-main)' }}
                >
                  Добавить
                </Button>
              </Stack>
            </form>
          </Paper>
        </div>
      </div>

      {/* Модальное окно редактирования */}
      <Modal
        opened={editOpen}
        onClose={() => setEditOpen(false)}
        title="Редактировать товар"
        radius="md"
      >
        <form onSubmit={editForm.onSubmit(handleEditSave)}>
          <Stack>
            <TextInput
              label="Название"
              {...editForm.getInputProps('name')}
            />
            <Group grow>
              <NumberInput
                label="Количество"
                min={0.1}
                {...editForm.getInputProps('quantity')}
              />
              <Select
                label="Единица"
                data={UNITS}
                {...editForm.getInputProps('unit')}
              />
            </Group>
            <Select
              label="Категория"
              data={CATEGORIES}
              searchable
              {...editForm.getInputProps('category')}
            />
            <Button
              type="submit"
              style={{ background: 'var(--green-main)' }}
            >
              Сохранить
            </Button>
          </Stack>
        </form>
      </Modal>

      {/* Модальное окно приглашения */}
      <Modal
        opened={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Пригласить участника"
        radius="md"
      >
        <Stack>
          <Text size="sm" style={{ background: 'var(--green-soft)', padding: '8px 12px', borderRadius: 8, color: 'var(--green-main)' }}>
            🔗 Ссылка действительна 48 часов
          </Text>
          <Text size="xs" c="dimmed">Ссылка-приглашение:</Text>
          <Text
            size="xs"
            style={{
              background: 'var(--green-bg)',
              border: '1px solid var(--green-border)',
              borderRadius: 8,
              padding: '8px 10px',
              color: 'var(--blue)',
              wordBreak: 'break-all',
            }}
          >
            {inviteUrl}
          </Text>
          <CopyButton value={inviteUrl}>
            {({ copied, copy }) => (
              <Button
                onClick={copy}
                style={{ background: copied ? '#40C057' : 'var(--green-main)' }}
                leftSection={copied ? <IconCheck size={14} /> : undefined}
              >
                {copied ? 'Скопировано!' : 'Скопировать ссылку'}
              </Button>
            )}
          </CopyButton>

          {list.members && list.members.length > 0 && (
            <>
              <Text size="sm" fw={500} mt="xs">
                Участники ({list.members.length})
              </Text>
              {list.members.map((m) => (
                <div
                  key={m.user_id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 0',
                    borderBottom: '1px solid var(--green-bg)',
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
                    }}
                  >
                    {m.name?.[0]?.toUpperCase()}
                  </div>
                  <Text size="sm" style={{ flex: 1 }}>{m.name}</Text>
                  <Badge size="xs" color={m.role === 'owner' ? 'green' : 'gray'}>
                    {m.role === 'owner' ? 'Владелец' : 'Участник'}
                  </Badge>
                </div>
              ))}
            </>
          )}
        </Stack>
      </Modal>
      {/* Модальное окно переименования */}
      <Modal
        opened={renameOpen}
        onClose={() => setRenameOpen(false)}
        title="Переименовать список"
        radius="md"
      >
        <form onSubmit={renameForm.onSubmit(handleRenameSave)}>
          <Stack>
            <TextInput
              label="Новое название"
              placeholder="Продукты на неделю"
              {...renameForm.getInputProps('name')}
              autoFocus
            />
            <Button
              type="submit"
              loading={renaming}
              style={{ background: 'var(--green-main)' }}
            >
              Сохранить
            </Button>
          </Stack>
        </form>
      </Modal>
    </>
  )
}