export function isInvitePath(pathname: string): boolean {
  return pathname === "/invite" || pathname.startsWith("/invite/");
}

export function isGuestPath(pathname: string): boolean {
  return pathname === "/guest" || pathname.startsWith("/guest/");
}

export function isAdminPath(pathname: string): boolean {
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/media/admin" ||
    pathname.startsWith("/media/admin/")
  );
}

export function isApiPath(pathname: string): boolean {
  return pathname.includes("/api/") || pathname.includes("/media/");
}
