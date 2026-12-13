const production = process.env.NODE_ENV === 'production'

export function getAuthCookieName() {
  return production ? '__Host-fixforward-session' : 'fixforward-session'
}

export function getAuthCookieOptions(maxAge) {
  const sameSite = process.env.COOKIE_SAME_SITE || (production ? 'none' : 'lax')
  return {
    httpOnly: true,
    secure: production,
    sameSite,
    path: '/',
    maxAge,
  }
}

export function setAuthCookie(response, token, maxAge) {
  response.cookie(
    getAuthCookieName(),
    token,
    getAuthCookieOptions(maxAge),
  )
}

export function clearAuthCookie(response) {
  response.clearCookie(
    getAuthCookieName(),
    {
      httpOnly: true,
      secure: production,
      sameSite: process.env.COOKIE_SAME_SITE || (production ? 'none' : 'lax'),
      path: '/',
    },
  )
}
