'use client'

import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react'

// Types
interface Task {
  id: string
  title: string
  description?: string
  status: 'pending' | 'in-progress' | 'completed'
  createdAt: Date
}

interface Connector {
  id: string
  name: string
  type: string
  enabled: boolean
  config?: Record<string, any>
}

interface User {
  id: string
  name: string
  email: string
  avatar?: string
}

interface AppState {
  user: User | null
  tasks: Task[]
  connectors: Connector[]
  isLoading: boolean
  error: string | null
  theme: 'light' | 'dark' | 'system'
}

// Initial state
const initialState: AppState = {
  user: null,
  tasks: [],
  connectors: [],
  isLoading: false,
  error: null,
  theme: 'system',
}

// Action types
const ActionTypes = {
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  SET_USER: 'SET_USER',
  SET_TASKS: 'SET_TASKS',
  ADD_TASK: 'ADD_TASK',
  UPDATE_TASK: 'UPDATE_TASK',
  DELETE_TASK: 'DELETE_TASK',
  SET_CONNECTORS: 'SET_CONNECTORS',
  UPDATE_CONNECTOR: 'UPDATE_CONNECTOR',
  SET_THEME: 'SET_THEME',
} as const

type Action =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_USER'; payload: User | null }
  | { type: 'SET_TASKS'; payload: Task[] }
  | { type: 'ADD_TASK'; payload: Task }
  | { type: 'UPDATE_TASK'; payload: Partial<Task> & { id: string } }
  | { type: 'DELETE_TASK'; payload: string }
  | { type: 'SET_CONNECTORS'; payload: Connector[] }
  | { type: 'UPDATE_CONNECTOR'; payload: Partial<Connector> & { id: string } }
  | { type: 'SET_THEME'; payload: 'light' | 'dark' | 'system' }

// Reducer function
function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case ActionTypes.SET_LOADING:
      return { ...state, isLoading: action.payload }
    
    case ActionTypes.SET_ERROR:
      return { ...state, error: action.payload, isLoading: false }
    
    case ActionTypes.SET_USER:
      return { ...state, user: action.payload }
    
    case ActionTypes.SET_TASKS:
      return { ...state, tasks: action.payload }
    
    case ActionTypes.ADD_TASK:
      return { ...state, tasks: [...state.tasks, action.payload] }
    
    case ActionTypes.UPDATE_TASK:
      return {
        ...state,
        tasks: state.tasks.map(task =>
          task.id === action.payload.id ? { ...task, ...action.payload } : task
        ),
      }
    
    case ActionTypes.DELETE_TASK:
      return {
        ...state,
        tasks: state.tasks.filter(task => task.id !== action.payload),
      }
    
    case ActionTypes.SET_CONNECTORS:
      return { ...state, connectors: action.payload }
    
    case ActionTypes.UPDATE_CONNECTOR:
      return {
        ...state,
        connectors: state.connectors.map(connector =>
          connector.id === action.payload.id ? { ...connector, ...action.payload } : connector
        ),
      }
    
    case ActionTypes.SET_THEME:
      return { ...state, theme: action.payload }
    
    default:
      return state
  }
}

// Context type
interface AppContextType extends AppState {
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  setUser: (user: User | null) => void
  setTasks: (tasks: Task[]) => void
  addTask: (task: Task) => void
  updateTask: (task: Partial<Task> & { id: string }) => void
  deleteTask: (taskId: string) => void
  setConnectors: (connectors: Connector[]) => void
  updateConnector: (connector: Partial<Connector> & { id: string }) => void
  setTheme: (theme: 'light' | 'dark' | 'system') => void
}

// Create context
const AppContext = createContext<AppContextType | undefined>(undefined)

// Context provider component
export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState)

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement
    
    if (state.theme === 'dark') {
      root.classList.add('dark')
    } else if (state.theme === 'light') {
      root.classList.remove('dark')
    } else {
      // System theme
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      if (mediaQuery.matches) {
        root.classList.add('dark')
      } else {
        root.classList.remove('dark')
      }
    }
  }, [state.theme])

  // Action creators
  const actions = {
    setLoading: (loading: boolean) => dispatch({ type: ActionTypes.SET_LOADING, payload: loading }),
    setError: (error: string | null) => dispatch({ type: ActionTypes.SET_ERROR, payload: error }),
    setUser: (user: User | null) => dispatch({ type: ActionTypes.SET_USER, payload: user }),
    setTasks: (tasks: Task[]) => dispatch({ type: ActionTypes.SET_TASKS, payload: tasks }),
    addTask: (task: Task) => dispatch({ type: ActionTypes.ADD_TASK, payload: task }),
    updateTask: (task: Partial<Task> & { id: string }) => dispatch({ type: ActionTypes.UPDATE_TASK, payload: task }),
    deleteTask: (taskId: string) => dispatch({ type: ActionTypes.DELETE_TASK, payload: taskId }),
    setConnectors: (connectors: Connector[]) => dispatch({ type: ActionTypes.SET_CONNECTORS, payload: connectors }),
    updateConnector: (connector: Partial<Connector> & { id: string }) => dispatch({ type: ActionTypes.UPDATE_CONNECTOR, payload: connector }),
    setTheme: (theme: 'light' | 'dark' | 'system') => dispatch({ type: ActionTypes.SET_THEME, payload: theme }),
  }

  const value: AppContextType = {
    ...state,
    ...actions,
  }

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  )
}

// Custom hook to use the app context
export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}

export { ActionTypes }
export type { Task, Connector, User, AppState }
