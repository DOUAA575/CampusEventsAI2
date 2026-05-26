import React, { createContext, useContext, useEffect, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { User } from '../types'
import { PRECONFIGURED_USERS } from '../constants/auth'

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  login: async () => false,
  logout: async () => {},
  isLoading: true,
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    AsyncStorage.getItem('session')
      .then(val => {
        if (mounted) {
          if (val) setUser(JSON.parse(val))
          setIsLoading(false)
        }
      })
      .catch(() => {
        if (mounted) setIsLoading(false)
      })
    return () => { mounted = false }
  }, [])

  const login = async (email: string, password: string): Promise<boolean> => {
    const entry = PRECONFIGURED_USERS[email]
    if (!entry || entry.password !== password) return false
    await AsyncStorage.setItem('session', JSON.stringify(entry.user))
    setUser(entry.user)
    return true
  }

  const logout = async () => {
    await AsyncStorage.removeItem('session')
    setUser(null)
  }

  const value = React.useMemo(
    () => ({ user, login, logout, isLoading }),
    [user, isLoading]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)