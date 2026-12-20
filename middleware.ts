// Vercel runs this before every request, so the site is locked until it is ready to be public.
// Visitors need the password in the SITE_PASSWORD environment variable (any username works).
// With no password set, nobody gets in. To open the site to everyone, delete this file.
export const config = { matcher: '/:path*' }

export default function middleware(request: Request): Response | undefined {
  const password = process.env.SITE_PASSWORD
  const [scheme, encoded] = (request.headers.get('authorization') ?? '').split(' ')
  if (password && scheme === 'Basic' && encoded) {
    try {
      const given = atob(encoded).split(':').slice(1).join(':')
      if (given === password) return undefined
    } catch {
      // Malformed credentials are treated as none.
    }
  }
  return new Response('Miva Wrapped is not open yet.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Miva Wrapped", charset="UTF-8"', 'Cache-Control': 'no-store' },
  })
}
