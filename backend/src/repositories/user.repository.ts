/**
 * User repository isolating MySQL queries against the `users` table.
 */

import { eq } from 'drizzle-orm';
import { db, type Database } from '../db/connection.js';
import { users, type NewUser, type User, type UserRole } from '../db/schema.js';

type DbExecutor = Pick<Database, 'select' | 'insert' | 'update' | 'delete'>;

/** Finds a user by normalized email address. */
export async function findUserByEmail(
  email: string,
  executor: DbExecutor = db,
): Promise<User | null> {
  const rows = await executor.select().from(users).where(eq(users.email, email)).limit(1);
  return rows[0] ?? null;
}

/** Finds a user by primary key ID. */
export async function findUserById(id: number, executor: DbExecutor = db): Promise<User | null> {
  const rows = await executor.select().from(users).where(eq(users.id, id)).limit(1);
  return rows[0] ?? null;
}

/** Inserts a new user and returns the persisted row. */
export async function createUser(data: NewUser, executor: DbExecutor = db): Promise<User> {
  const [result] = await executor.insert(users).values(data);
  const created = await findUserById(Number(result.insertId), executor);
  if (!created) {
    throw new Error('Failed to load newly created user');
  }
  return created;
}

/** Updates mutable user attributes (fullName, passwordHash, or role). */
export async function updateUserById(
  id: number,
  updates: Partial<{ fullName: string; passwordHash: string; role: UserRole }>,
  executor: DbExecutor = db,
): Promise<User | null> {
  await executor.update(users).set(updates).where(eq(users.id, id));
  return findUserById(id, executor);
}
