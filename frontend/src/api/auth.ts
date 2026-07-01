import api from './client'

export interface User {
  id: string
  email: string
  name: string
  created_at: string
}

export interface LoginResponse {
  user: User
  token: string
}

export const authApi = {
  register: async (email: string, password: string, name: string): Promise<LoginResponse> => {
    const res = await api.post('/auth/register', { email, password, name })
    return res.data
  },

  login: async (email: string, password: string): Promise<LoginResponse> => {
    const res = await api.post('/auth/login', { email, password })
    return res.data
  },
}