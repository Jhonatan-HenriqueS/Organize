export const sessionCookie = process.env.NODE_ENV === "production"
  ? "__Host-organize_session"
  : "organize_session";

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 400 * 24 * 60 * 60,
} as const;
