import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { SESSION_LIFETIME_MS } from './session.ts'

// The session cookie of the spec's D3. Secure in every environment, as AC4 asks.
export const SESSION_COOKIE = 'session'

export const readSessionCookie = (c: Context) => getCookie(c, SESSION_COOKIE)

const ATTRIBUTES = { httpOnly: true, secure: true, sameSite: 'Lax', path: '/' } as const

export const setSessionCookie = (c: Context, token: string) =>
  setCookie(c, SESSION_COOKIE, token, { ...ATTRIBUTES, maxAge: SESSION_LIFETIME_MS / 1000 })

// Max-Age=0, with the attributes it was set with, so the browser drops it (spec D4).
export const clearSessionCookie = (c: Context) => deleteCookie(c, SESSION_COOKIE, ATTRIBUTES)
