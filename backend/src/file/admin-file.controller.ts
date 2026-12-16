import { Controller, Delete, Get, Param, Query, UseGuards } from "@nestjs/common";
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
      select: { id: true, name: true, size: true, createdAt: true, share: { select: { id: true, name: true, creator: { select: { username: true } } } } },
    });
  }

  @Delete(":shareId/:fileId")
  async remove(@Param("shareId") shareId: string, @Param("fileId") fileId: string) {
    await this.fileService.remove(shareId, fileId, true);
    return { success: true };
  }
}
