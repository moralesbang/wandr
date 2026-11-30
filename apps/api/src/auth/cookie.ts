import type { Context } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import { SESSION_LIFETIME_MS } from './session.ts'

// The session cookie of the spec's D3. Secure in every environment, as AC4 asks.
export const SESSION_COOKIE = 'session'

export const readSessionCookie = (c: Context) => getCookie(c, SESSION_COOKIE)

export const setSessionCookie = (c: Context, token: string) =>
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_LIFETIME_MS / 1000,
  })
