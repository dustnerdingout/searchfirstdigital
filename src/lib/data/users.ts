import { dbGet, dbRun, newId, nowIso } from "@/lib/db/client";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

export type User = { id: string; email: string; name: string | null; created_at: string };
type UserRow = User & { password_hash: string };

/** A problem with what the person typed. Safe to show on screen, unlike server errors. */
export class InputError extends Error {}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export async function getUserById(id: string): Promise<User | undefined> {
  return dbGet<User>("SELECT id, email, name, created_at FROM users WHERE id = ?", [id]);
}

export async function createUser(input: { email: string; password: string; name?: string }): Promise<User> {
  const email = normalizeEmail(input.email);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new InputError("Enter a valid email address.");
  if (input.password.length < 8) throw new InputError("Use a password with at least 8 characters.");
  if (await dbGet("SELECT id FROM users WHERE email = ?", [email])) {
    throw new InputError("An account with that email already exists. Log in instead.");
  }
  const user: User = { id: newId(), email, name: input.name?.trim() || null, created_at: nowIso() };
  await dbRun("INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)", [
    user.id,
    user.email,
    user.name,
    await hashPassword(input.password),
    user.created_at,
  ]);
  return user;
}

export async function authenticate(email: string, password: string): Promise<User | null> {
  const row = await dbGet<UserRow>("SELECT * FROM users WHERE email = ?", [normalizeEmail(email)]);
  if (!row || !(await verifyPassword(password, row.password_hash))) return null;
  return { id: row.id, email: row.email, name: row.name, created_at: row.created_at };
}
