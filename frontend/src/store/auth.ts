import type { User } from '../api/auth'

export const authStore = {
  getUser: (): User | null => {
    const user = localStorage.getItem('user')
    return user ? JSON.parse(user) : null
  },

  getToken: (): string | null => {
    return localStorage.getItem('token')
  },

  setAuth: (user: User, token: string) => {
    localStorage.setItem('user', JSON.stringify(user))
    localStorage.setItem('token', token)
  },

  clearAuth: () => {
    localStorage.removeItem('user')
    localStorage.removeItem('token')
  },

  isLoggedIn: (): boolean => {
    return !!localStorage.getItem('token')
  },
}