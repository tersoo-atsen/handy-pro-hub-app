import { NextResponse, type NextRequest } from 'next/server';

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:5000').trim();

function getDashboardForRole(role?: string): string {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'artisan':
      return '/artisan/dashboard';
    default:
      return '/customer/dashboard';
  }
}

async function resolveUserRole(
  request: NextRequest,
  accessToken?: string,
  handyUser?: string
): Promise<string | undefined> {
  if (accessToken) {
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Cookie: request.headers.get('cookie') ?? '',
        },
        cache: 'no-store',
      });

      if (res.ok) {
        const user = await res.json();
        return user?.role;
      }
      return undefined;
    } catch {
      return undefined;
    }
  }

  if (handyUser) {
    try {
      const parsed = JSON.parse(decodeURIComponent(handyUser));
      return parsed?.role;
    } catch {
      return undefined;
    }
  }

  return undefined;
}

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const accessToken = request.cookies.get('access_token')?.value;
  const handyUser = request.cookies.get('handy_user')?.value;

  // Redirect authenticated users from the home page to their role's dashboard
  if (pathname === '/' && (accessToken || handyUser)) {
    const role = await resolveUserRole(request, accessToken, handyUser);
    if (role) {
      const url = request.nextUrl.clone();
      url.pathname = getDashboardForRole(role);
      return NextResponse.redirect(url);
    }
  }

  // Public routes do not require authentication
  const publicRoutes = [
    '/',
    '/login',
    '/register',
    '/forgot-password',
    '/callback',
    '/search',
    '/services',
    '/professionals',
    '/about',
    '/contact',
  ];
  const isPublicRoute = publicRoutes.some(
    (route) =>
      pathname === route ||
      pathname.startsWith(`${route}/`) ||
      pathname.startsWith('/api/')
  );

  if (isPublicRoute) {
    return NextResponse.next({ request });
  }

  if (!accessToken && !handyUser) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  // Verify session & enforce role-based access for protected route groups
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isArtisanRoute = pathname === '/artisan' || pathname.startsWith('/artisan/');
  const isCustomerRoute = pathname === '/customer' || pathname.startsWith('/customer/');

  if (isAdminRoute || isArtisanRoute || isCustomerRoute) {
    const role = await resolveUserRole(request, accessToken, handyUser);

    if (!role) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      return NextResponse.redirect(url);
    }

    if (isAdminRoute && role !== 'admin') {
      const url = request.nextUrl.clone();
      url.pathname = getDashboardForRole(role);
      return NextResponse.redirect(url);
    }

    if (isArtisanRoute && role !== 'artisan' && role !== 'admin') {
      const url = request.nextUrl.clone();
      url.pathname = getDashboardForRole(role);
      return NextResponse.redirect(url);
    }

    if (isCustomerRoute && role !== 'customer' && role !== 'admin') {
      const url = request.nextUrl.clone();
      url.pathname = getDashboardForRole(role);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next({ request });
}
