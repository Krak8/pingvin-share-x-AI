import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomBytes } from "crypto";
import { PrismaService } from "src/prisma/prisma.service";

export const MAX_PASTE_BYTES = 2 * 1024 * 1024;
const DEFAULT_EXPIRY_DAYS = 30;
const LANGUAGES = new Set([
  "text", "log", "bash", "shell", "json", "yaml", "xml", "html",
  "css", "javascript", "typescript", "python", "java", "go", "rust",
  "sql", "nginx", "dockerfile", "ini", "diff", "markdown",
]);

@Injectable()
export class PasteService {
  constructor(private prisma: PrismaService) {}

  async create(content: string, title?: string, language = "text") {
    if (typeof content !== "string" || content.length === 0) {
      throw new BadRequestException("Paste content cannot be empty");
    }
    if (Buffer.byteLength(content, "utf8") > MAX_PASTE_BYTES) {
      throw new BadRequestException("Paste exceeds the 2 MiB limit");
    }
    if (content.includes("\u0000")) {
      throw new BadRequestException("Binary files are not supported");
    }
    const safeLanguage = LANGUAGES.has(language.toLowerCase())
      ? language.toLowerCase()
      : "text";
    const id = randomBytes(6).toString("base64url");
    const expiresAt = new Date(Date.now() + DEFAULT_EXPIRY_DAYS * 86400000);
    return this.prisma.paste.create({
      data: {
        id,
        title: title?.trim().slice(0, 160) || null,
        content,
        language: safeLanguage,
        expiresAt,
      },
      select: { id: true, title: true, language: true, createdAt: true, expiresAt: true },
    });
  }

  async get(id: string) {
    const paste = await this.prisma.paste.findUnique({ where: { id } });
    if (!paste || paste.expiresAt <= new Date()) {
      if (paste) await this.prisma.paste.delete({ where: { id } }).catch(() => undefined);
      throw new NotFoundException("Paste not found or expired");
    }
    return paste;
  }
}
