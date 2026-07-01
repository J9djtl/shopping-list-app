import api from './client'

export interface Item {
  id: string
  list_id: string
  name: string
  category: string
  quantity: number
  unit: string
  is_checked: boolean
  added_by: string
}

export interface Member {
  user_id: string
  name: string
  role: string
}

export interface ShoppingList {
  id: string
  name: string
  owner_id: string
  items: Item[]
  members: Member[]
  created_at: string
}

export interface Suggestion {
  name: string
  category: string
}

export const listsApi = {
  getAll: async (): Promise<ShoppingList[]> => {
    const res = await api.get('/lists')
    return res.data.lists || []
  },

  getOne: async (id: string): Promise<ShoppingList> => {
    const res = await api.get(`/lists/${id}`)
    return res.data.list
  },

  create: async (name: string): Promise<ShoppingList> => {
    const res = await api.post('/lists', { name })
    return res.data.list
  },

  delete: async (id: string): Promise<{ action: 'deleted' | 'left' }> => {
    const res = await api.delete(`/lists/${id}`)
    return res.data
  },

  addItem: async (
    listId: string,
    name: string,
    category: string,
    quantity: number,
    unit: string
  ): Promise<Item> => {
    const res = await api.post(`/lists/${listId}/items`, {
      name,
      category,
      quantity,
      unit,
    })
    return res.data.item
  },

  toggleItem: async (listId: string, itemId: string): Promise<Item> => {
    const res = await api.patch(`/lists/${listId}/items/${itemId}/toggle`)
    return res.data.item
  },

  deleteItem: async (listId: string, itemId: string): Promise<void> => {
    await api.delete(`/lists/${listId}/items/${itemId}`)
  },

  updateItem: async (
    listId: string,
    itemId: string,
    name: string,
    category: string,
    quantity: number,
    unit: string
  ): Promise<Item> => {
    const res = await api.put(`/lists/${listId}/items/${itemId}`, {
      name,
      category,
      quantity,
      unit,
    })
    return res.data.item
  },

  suggest: async (query: string): Promise<Suggestion[]> => {
    const res = await api.get(`/items/suggest?q=${query}`)
    return res.data.suggestions || []
  },

  createInvite: async (listId: string): Promise<{ invite_url: string }> => {
    const res = await api.post(`/lists/${listId}/invite`)
    return res.data
  },

  joinByInvite: async (token: string): Promise<ShoppingList> => {
    const res = await api.post(`/lists/join/${token}`)
    return res.data.list
  },

  rename: async (id: string, name: string): Promise<ShoppingList> => {
    const res = await api.patch(`/lists/${id}/rename`, { name })
    return res.data.list
  },
}