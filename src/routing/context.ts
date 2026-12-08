import { createContext } from 'react'
import type { RouteState } from './route'

export const RouteContext = createContext<RouteState | null>(null)
