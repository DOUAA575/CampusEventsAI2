import { User } from '../types'

export const PRECONFIGURED_USERS: Record<string, { password: string; user: User }> = {
  'admin@campus.ma': {
    password: 'admin123',
    user: { id: 'admin@campus.ma', email: 'admin@campus.ma', role: 'admin' }
  },
  'etudiant@campus.ma': {
    password: 'etudiant123',
    user: { id: 'etudiant@campus.ma', email: 'etudiant@campus.ma', role: 'student' }
  }
}