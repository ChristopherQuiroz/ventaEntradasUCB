import type { Dispatch, SetStateAction } from 'react'

export type UserRole = 'admin' | 'guest'

export interface User {
  userId: number
  name: string
  email: string
  role: UserRole
  cellPhone: string
  region: string
}

export interface ManagedUser extends User {
  createdAt: string
}

export interface Session extends User {
  token: string
}

export interface OutletContext {
  user: Session | null
  setUser: Dispatch<SetStateAction<Session | null>>
  sessionError?: string
}

export interface ApiUser {
  user_id: number | string
  name: string
  email: string
  user_type: string
  cell_phone?: string | null
  region?: string | null
}

export interface Credentials {
  email: string
  password: string
}

export interface RegistrationForm {
  name: string
  email: string
  password: string
  cellPhone: string
  region: string
}
