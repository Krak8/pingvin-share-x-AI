import { BadRequestException, UnauthorizedException, Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, Res, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { Request, Response } from "express";
import { User } from "@prisma/client";
import { GetUser } from "src/auth/decorator/getUser.decorator";
import { JwtGuard } from "src/auth/guard/jwt.guard";
import { AdministratorGuard } from "src/auth/guard/isAdmin.guard";
import { PasteService, MAX_PASTE_BYTES } from "./paste.service";

@Controller("pastes")
export class PasteController {
  constructor(private pasteService: PasteService) {}

  @Post()
  @UseGuards(JwtGuard)
  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  async create(@Body() body: unknown, @Query("title") queryTitle: string, @Query("language") queryLanguage: string, @Query("expiryDays") expiryDays: string, @Req() req: Request, @GetUser() user: User, @Res({ passthrough: true }) res: Response) {
    if (!user) throw new UnauthorizedException();
    let content: string; let title = queryTitle; let language = queryLanguage || "text"; let customId: string | undefined;
    if (typeof body === "string") content = body;
    else if (body && typeof body === "object" && "content" in body) {
      const data = body as { content?: unknown; title?: unknown; language?: unknown; expiryDays?: unknown; id?: unknown };
      if (typeof data.content !== "string") throw new BadRequestException("content must be a string");
      content = data.content;
      if (typeof data.title === "string") title = data.title;
      if (typeof data.language === "string") language = data.language;
      if (typeof data.expiryDays === "number") expiryDays = String(data.expiryDays);
      if (data.id !== undefined && data.id !== null && typeof data.id !== "string") throw new BadRequestException("id must be a string");
      if (typeof data.id === "string") customId = data.id;
    } else throw new BadRequestException("Send text/plain or JSON containing a content field");
    if (Buffer.byteLength(content, "utf8") > MAX_PASTE_BYTES) throw new BadRequestException("Paste exceeds the 2 MiB limit");
    const paste = await this.pasteService.create(content, title, language, user.id, expiryDays ? Number(expiryDays) : 30, customId);
    res.status(201);
    const forwardedProto = req.headers["x-forwarded-proto"];
    const protocol = (typeof forwardedProto === "string" ? forwardedProto.split(",")[0] : null) || req.protocol || "https";
    const origin = req.get("host") ? `${protocol}://${req.get("host")}` : "";
    return { ...paste, url: `${origin}/paste/${paste.id}`, rawUrl: `${origin}/api/pastes/${paste.id}/raw` };
  }

  @Get("admin/all")
  @UseGuards(JwtGuard, AdministratorGuard)
  async adminList(@Query("search") search?: string) { return this.pasteService.listAll(search); }

  @Patch("admin/:id")
  @UseGuards(JwtGuard, AdministratorGuard)
  async adminUpdate(@Param("id") id: string, @Body() body: { content?: string; title?: string | null; language?: string; expiryDays?: number }) {
    return this.pasteService.updateAsAdmin(id, body);
  }

  @Delete("admin/:id")
  @UseGuards(JwtGuard, AdministratorGuard)
  async adminRemove(@Param("id") id: string) { return this.pasteService.removeAsAdmin(id); }

  @Get("mine")
  @UseGuards(JwtGuard)
  async mine(@GetUser() user: User, @Query("search") search?: string) { if (!user) throw new UnauthorizedException(); return this.pasteService.list(user.id, search); }

  @Patch(":id")
  @UseGuards(JwtGuard)
  async update(@Param("id") id: string, @Body() body: { content?: string; title?: string | null; language?: string; expiryDays?: number }, @GetUser() user: User) {
    if (!user) throw new UnauthorizedException();
    return this.pasteService.update(id, user.id, body);
  }

  @Delete(":id")
  @UseGuards(JwtGuard)
  async remove(@Param("id") id: string, @GetUser() user: User) { if (!user) throw new UnauthorizedException(); return this.pasteService.remove(id, user.id); }

  @Get(":id")
  async get(@Param("id") id: string) { const { content, ...metadata } = await this.pasteService.get(id); return { ...metadata, content }; }

  @Get(":id/raw")
  async raw(@Param("id") id: string, @Res() res: Response) {
    const paste = await this.pasteService.get(id);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Disposition", `inline; filename="${paste.id}.txt"`);
    res.send(paste.content);
  }
}
