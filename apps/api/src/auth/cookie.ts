import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { SESSION_LIFETIME_MS } from './session.ts'

export const SESSION_COOKIE = 'session'

export const readSessionCookie = (c: Context) => getCookie(c, SESSION_COOKIE)

// Why: SPEC-accounts-sessions D3, #33 AC4
const ATTRIBUTES = { httpOnly: true, secure: true, sameSite: 'Lax', path: '/' } as const

export const setSessionCookie = (c: Context, token: string) =>
  setCookie(c, SESSION_COOKIE, token, { ...ATTRIBUTES, maxAge: SESSION_LIFETIME_MS / 1000 })

// Why: SPEC-accounts-sessions D4, DEC-API-002
export const clearSessionCookie = (c: Context) => deleteCookie(c, SESSION_COOKIE, ATTRIBUTES)
