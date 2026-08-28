import { PrismaClient, User as PrismaUserRow } from "@prisma/client";
import { User } from "../../../domain/auth/User";
import { UserRepository } from "../../../domain/auth/UserRepository";

function toDomain(row: PrismaUserRow): User {
  return User.create({
    id: row.id,
    email: row.email,
    username: row.username,
    googleId: row.googleId,
    emailVerifiedAt: row.emailVerifiedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async findByIds(ids: string[]): Promise<User[]> {
    if (ids.length === 0) return [];
    const rows = await this.prisma.user.findMany({ where: { id: { in: ids } } });
    return rows.map(toDomain);
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    return row ? toDomain(row) : null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { username: username.trim() } });
    return row ? toDomain(row) : null;
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { googleId } });
    return row ? toDomain(row) : null;
  }

  async listAll(): Promise<User[]> {
    const rows = await this.prisma.user.findMany({ orderBy: { createdAt: "desc" } });
    return rows.map(toDomain);
  }

  async save(user: User): Promise<User> {
    const props = user.toProps();
    const data = {
      email: props.email,
      username: props.username,
      googleId: props.googleId,
      emailVerifiedAt: props.emailVerifiedAt,
    };

    const row = props.id
      ? await this.prisma.user.update({ where: { id: props.id }, data })
      : await this.prisma.user.create({ data });

    return toDomain(row);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.user.delete({ where: { id } });
  }
}
