import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { randomBytes } from "crypto";
import { PrismaService } from "src/prisma/prisma.service";

export const MAX_PASTE_BYTES = 2 * 1024 * 1024;
const DEFAULT_EXPIRY_DAYS = 30;
const MAX_EXPIRY_DAYS = 365;
const PASTE_ID_REGEX = /^[a-zA-Z0-9_-]{3,64}$/;
const RESERVED_PASTE_IDS = new Set(["manage"]);
const LANGUAGES = new Set(["text", "log", "bash", "shell", "json", "yaml", "xml", "html", "css", "javascript", "typescript", "python", "java", "go", "rust", "sql", "nginx", "dockerfile", "ini", "diff", "markdown"]);

@Injectable()
export class PasteService {
  constructor(private prisma: PrismaService) {}

  private validate(content: string, language: string) {
    if (typeof content !== "string" || content.length === 0) throw new BadRequestException("Paste content cannot be empty");
    if (Buffer.byteLength(content, "utf8") > MAX_PASTE_BYTES) throw new BadRequestException("Paste exceeds the 2 MiB limit");
    if (content.includes("\u0000")) throw new BadRequestException("Binary files are not supported");
    return LANGUAGES.has((language || "text").toLowerCase()) ? language.toLowerCase() : "text";
  }

  async create(content: string, title: string | undefined, language = "text", ownerId?: string, expiryDays = DEFAULT_EXPIRY_DAYS, customId?: string) {
    const safeLanguage = this.validate(content, language);
    const days = Number(expiryDays);
    if (!Number.isInteger(days) || days < 1 || days > MAX_EXPIRY_DAYS) throw new BadRequestException(`Expiry must be between 1 and ${MAX_EXPIRY_DAYS} days`);

    let id = randomBytes(6).toString("base64url");
    if (customId !== undefined && customId.trim() !== "") {
      id = customId.trim();
      if (!PASTE_ID_REGEX.test(id)) throw new BadRequestException("Custom paste URL must be 3–64 characters and contain only letters, numbers, hyphens or underscores");
      if (RESERVED_PASTE_IDS.has(id.toLowerCase())) throw new BadRequestException("This paste URL is reserved");
      if (await this.prisma.paste.findUnique({ where: { id }, select: { id: true } })) {
        throw new BadRequestException("That paste URL is already in use");
      }
    }

    return this.prisma.paste.create({
      data: { id, title: title?.trim().slice(0, 160) || null, content, language: safeLanguage, expiresAt: new Date(Date.now() + days * 86400000), ownerId: ownerId || null },
      select: { id: true, title: true, language: true, createdAt: true, updatedAt: true, expiresAt: true, views: true },
    });
  }

  async list(ownerId: string, search?: string) {
    await this.prisma.paste.deleteMany({ where: { expiresAt: { lte: new Date() } } });
    const q = search?.trim();
    return this.prisma.paste.findMany({ where: { ownerId, ...(q ? { OR: [{ title: { contains: q } }, { content: { contains: q } }, { id: { contains: q } }, { language: { contains: q } }] } : {}) }, orderBy: { createdAt: "desc" }, take: 500, select: { id: true, title: true, language: true, createdAt: true, updatedAt: true, expiresAt: true, views: true } });
  }

  async listAll(search?: string) {
    await this.prisma.paste.deleteMany({ where: { expiresAt: { lte: new Date() } } });
    const q = search?.trim();
    return this.prisma.paste.findMany({
      where: q ? { OR: [{ title: { contains: q } }, { content: { contains: q } }, { id: { contains: q } }, { owner: { username: { contains: q } } }] } : {},
      orderBy: { createdAt: "desc" }, take: 500,
      select: { id: true, title: true, language: true, createdAt: true, updatedAt: true, expiresAt: true, views: true, owner: { select: { id: true, username: true, email: true } } },
    });
  }

  async get(id: string) {
    const paste = await this.prisma.paste.findUnique({ where: { id } });
    if (!paste || paste.expiresAt <= new Date()) {
      if (paste) await this.prisma.paste.delete({ where: { id } }).catch(() => undefined);
      throw new NotFoundException("Paste not found or expired");
    }
    await this.prisma.paste.update({ where: { id }, data: { views: { increment: 1 } } }).catch(() => undefined);
    return paste;
  }

  private async owned(id: string, ownerId: string) {
    const paste = await this.prisma.paste.findUnique({ where: { id } });
    if (!paste || paste.expiresAt <= new Date()) throw new NotFoundException("Paste not found or expired");
    if (paste.ownerId !== ownerId) throw new ForbiddenException("You do not own this paste");
    return paste;
  }

  async update(id: string, ownerId: string, data: { content?: string; title?: string | null; language?: string; expiryDays?: number }) {
    await this.owned(id, ownerId);
    const update: { content?: string; language?: string; title?: string | null; expiresAt?: Date } = {};
    if (data.content !== undefined) update.content = data.content;
    if (data.language !== undefined) update.language = this.validate(data.content ?? (await this.owned(id, ownerId)).content, data.language);
    if (data.title !== undefined) update.title = data.title?.trim().slice(0, 160) || null;
    if (data.expiryDays !== undefined) {
      if (!Number.isInteger(data.expiryDays) || data.expiryDays < 1 || data.expiryDays > MAX_EXPIRY_DAYS) throw new BadRequestException(`Expiry must be between 1 and ${MAX_EXPIRY_DAYS} days`);
      update.expiresAt = new Date(Date.now() + data.expiryDays * 86400000);
    }
    if (data.content !== undefined) this.validate(data.content, data.language || "text");
    return this.prisma.paste.update({ where: { id }, data: update, select: { id: true, title: true, language: true, createdAt: true, updatedAt: true, expiresAt: true, views: true } });
  }

  async updateAsAdmin(id: string, data: { content?: string; title?: string | null; language?: string; expiryDays?: number }) {
    const paste = await this.prisma.paste.findUnique({ where: { id } });
    if (!paste || paste.expiresAt <= new Date()) throw new NotFoundException("Paste not found or expired");
    const update: { content?: string; language?: string; title?: string | null; expiresAt?: Date } = {};
    if (data.content !== undefined) { this.validate(data.content, data.language || paste.language); update.content = data.content; }
    if (data.language !== undefined) update.language = this.validate(data.content ?? paste.content, data.language);
    if (data.title !== undefined) update.title = data.title?.trim().slice(0, 160) || null;
    if (data.expiryDays !== undefined) {
      if (!Number.isInteger(data.expiryDays) || data.expiryDays < 1 || data.expiryDays > MAX_EXPIRY_DAYS) throw new BadRequestException(`Expiry must be between 1 and ${MAX_EXPIRY_DAYS} days`);
      update.expiresAt = new Date(Date.now() + data.expiryDays * 86400000);
    }
    return this.prisma.paste.update({ where: { id }, data: update, select: { id: true, title: true, language: true, createdAt: true, updatedAt: true, expiresAt: true, views: true } });
  }

  async remove(id: string, ownerId: string) {
    await this.owned(id, ownerId);
    await this.prisma.paste.delete({ where: { id } });
    return { success: true };
  }

  async removeAsAdmin(id: string) {
    const paste = await this.prisma.paste.findUnique({ where: { id } });
    if (!paste) throw new NotFoundException("Paste not found");
    await this.prisma.paste.delete({ where: { id } });
    return { success: true };
  }
}
