import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { Request, Response } from "express";
import { PasteService, MAX_PASTE_BYTES } from "./paste.service";
import { JwtGuard } from "src/auth/guard/jwt.guard";

@Controller("pastes")
export class PasteController {
  constructor(private pasteService: PasteService) {}

  @Post()
  @UseGuards(JwtGuard)
  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  async create(
    @Body() body: unknown,
    @Query("title") queryTitle?: string,
    @Query("language") queryLanguage?: string,
    @Req() req?: Request,
    @Res({ passthrough: true }) res?: Response,
  ) {
    let content: string;
    let title = queryTitle;
    let language = queryLanguage || "text";
    if (typeof body === "string") {
      content = body;
    } else if (body && typeof body === "object" && "content" in body) {
      const data = body as { content?: unknown; title?: unknown; language?: unknown };
      if (typeof data.content !== "string") throw new BadRequestException("content must be a string");
      content = data.content;
      if (typeof data.title === "string") title = data.title;
      if (typeof data.language === "string") language = data.language;
    } else {
      throw new BadRequestException("Send text/plain or JSON containing a content field");
    }
    if (Buffer.byteLength(content, "utf8") > MAX_PASTE_BYTES) {
      throw new BadRequestException("Paste exceeds the 2 MiB limit");
    }
    const paste = await this.pasteService.create(content, title, language);
    if (res) res.status(201);
    const forwardedProto = req?.headers["x-forwarded-proto"];
    const protocol =
      (typeof forwardedProto === "string" ? forwardedProto.split(",")[0] : null) ||
      req?.protocol ||
      "https";
    const origin = req?.get("host") ? `${protocol}://${req.get("host")}` : "";
    return {
      ...paste,
      url: `${origin}/paste/${paste.id}`,
      rawUrl: `${origin}/api/pastes/${paste.id}/raw`,
    };
  }

  @Get(":id")
  async get(@Param("id") id: string) {
    const { content, ...metadata } = await this.pasteService.get(id);
    return { ...metadata, content };
  }

  @Get(":id/raw")
  async raw(@Param("id") id: string, @Res() res: Response) {
    const paste = await this.pasteService.get(id);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Disposition", `inline; filename="${paste.id}.txt"`);
    res.send(paste.content);
  }
}
