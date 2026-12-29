import { NextResponse } from 'next/server';

/**
 * Cópias do site (ex.: gruposbla.com.br) não podem usar a API nem gastar a cota
 * do assistente. Só o próprio domínio e HBSP_ALLOWED_ORIGINS passam.
 */
const BLOCKED_HOSTS = ['gruposbla.com.br'];

function allowedHosts(): string[] {
  return (process.env.HBSP_ALLOWED_ORIGINS || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean)
    .map((h) => {
      try {
        return new URL(h.includes('://') ? h : 'https://' + h).host;
      } catch {
        return h;
      }
    });
}

/** Retorna uma resposta 403 se a origem não for permitida; null se pode seguir. */
export function originBlock(req: Request): NextResponse | null {
  const source = req.headers.get('origin') || req.headers.get('referer');
  if (!source) return null; // chamadas sem navegador seguem apenas com o limite por IP
  let host = '';
  try {
    host = new URL(source).host.toLowerCase();
  } catch {
    return NextResponse.json({ error: 'origem não autorizada' }, { status: 403 });
  }
  const own = (req.headers.get('x-forwarded-host') || req.headers.get('host') || new URL(req.url).host).toLowerCase();
  const blocked = BLOCKED_HOSTS.some((b) => host === b || host.endsWith('.' + b));
  if (blocked || (host !== own && !allowedHosts().includes(host))) {
    return NextResponse.json({ error: 'origem não autorizada' }, { status: 403 });
  }
  return null;
}
