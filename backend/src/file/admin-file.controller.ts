import { Controller, Delete, Get, Param, Patch, Body, BadRequestException, Query, UseGuards } from "@nestjs/common";
import { AdministratorGuard } from "src/auth/guard/isAdmin.guard";
import { JwtGuard } from "src/auth/guard/jwt.guard";
import { PrismaService } from "src/prisma/prisma.service";
import { FileService } from "./file.service";

@Controller("admin/files")
@UseGuards(JwtGuard, AdministratorGuard)
export class AdminFileController {
  constructor(private prisma: PrismaService, private fileService: FileService) {}

  @Get()
  async list(@Query("search") search?: string) {
    const q = search?.trim();
    return this.prisma.file.findMany({
      where: q ? { OR: [
        { name: { contains: q } }, { id: { contains: q } },
        { share: { id: { contains: q } } }, { share: { name: { contains: q } } },
        { share: { creator: { username: { contains: q } } } },
      ] } : {},
      orderBy: { createdAt: "desc" }, take: 500,
      select: { id: true, name: true, size: true, createdAt: true, share: { select: { id: true, name: true, creator: { select: { username: true } }, _count: { select: { files: true } } } } },
    });
  }

  @Patch(":shareId/:fileId")
  async rename(@Param("shareId") shareId: string, @Param("fileId") fileId: string, @Body() body: { name?: string }) {
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 255 || /[\\/\u0000]/.test(name)) {
      throw new BadRequestException("File name must be 1–255 characters and cannot contain path separators");
    }
    const file = await this.prisma.file.findFirst({ where: { id: fileId, shareId }, select: { id: true } });
    if (!file) throw new BadRequestException("File not found in this share");
    return this.prisma.file.update({ where: { id: fileId }, data: { name }, select: { id: true, name: true } });
  }

  @Delete(":shareId/:fileId")
  async remove(@Param("shareId") shareId: string, @Param("fileId") fileId: string) {
    await this.fileService.remove(shareId, fileId, true);
    return { success: true };
  }
}
