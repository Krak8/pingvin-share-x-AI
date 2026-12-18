
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
  StreamableFile,
  UseGuards,
} from "@nestjs/common";
import { SkipThrottle, Throttle } from "@nestjs/throttler";
import { Request, Response } from "express";
import { stat } from "fs/promises";
import { pipeline, Readable, Transform } from "stream";
import { CreateShareGuard } from "src/share/guard/createShare.guard";
import { StrictShareOwnerGuard } from "src/share/guard/strictShareOwner.guard";
import { IdValidation } from "src/share/guard/shareIdValidation.guard";
import { FileService } from "./file.service";
import { FileSecurityGuard } from "./guard/fileSecurity.guard";

export const VALID_ID_REGEX = /^[a-zA-Z0-9-]*={0,2}$/;

export function getValidRecipientId(recipientId?: string): string | undefined {
  if (!recipientId) return undefined;
  return VALID_ID_REGEX.test(recipientId) ? recipientId : undefined;
}

/**
 * Serves `source` through a byte counter and runs `notify` only after the
 * whole response has been written. Express emits "finish" once the last byte
 * is handed to the network and "close" without "finish" when the client
 * aborts. A read error, or a source that ends before `expectedBytes` (e.g. a
 * truncated file), can still end the response cleanly, so both suppress the
 * notification. HEAD requests send no body and are ignored.
 *
 * Returns the stream to serve instead of `source`.
 */
function trackDownload(
  res: Response,
  source: Readable | undefined,
  expectedBytes: number | undefined,
  notify: () => Promise<void>,
): Readable | undefined {
  if (!source || res.req.method !== "GET") return source;

  let bytesSent = 0;
  let failed = false;
  const counter = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      bytesSent += chunk.length;
      done(null, chunk);
    },
  });
  pipeline(source, counter, (err) => {
    if (err) failed = true;
  });

  res.once("finish", () => {
    const complete = expectedBytes === undefined || bytesSent === expectedBytes;
    if (!failed && complete) void notify();
  });

  return counter;
}

@Controller("shares/:shareId/files")
export class FileController {
  constructor(private fileService: FileService) {}

  @Post("upload-init")
  @SkipThrottle()
  @UseGuards(IdValidation, CreateShareGuard, StrictShareOwnerGuard)
  async uploadInit(
    @Body()
    body: {
      id?: string;
      name: string;
      totalChunks: number;
    },
    @Param("shareId") shareId: string,
  ) {
    const maxUploadParts = this.fileService.getMaxUploadParts();
    if (
      !Number.isInteger(body.totalChunks) ||
      body.totalChunks < 1 ||
      body.totalChunks > maxUploadParts
    ) {
      throw new BadRequestException(
        `totalChunks must be an integer between 1 and ${maxUploadParts}`,
      );
    }

    return await this.fileService.createPreSignedUploadUrls(
      shareId,
      body.id,
      body.name,
      body.totalChunks,
    );
  }

  @Post("upload-complete")
  @SkipThrottle()
  @UseGuards(IdValidation, CreateShareGuard, StrictShareOwnerGuard)
  async uploadComplete(
    @Body()
    body: {
      id?: string;
      name: string;
      uploadId: string;
      parts: Array<{ ETag: string; PartNumber: number }>;
    },
    @Param("shareId") shareId: string,
  ) {
    const maxUploadParts = this.fileService.getMaxUploadParts();
    if (
      !Array.isArray(body.parts) ||
      body.parts.length < 1 ||
      body.parts.length > maxUploadParts
    ) {
      throw new BadRequestException(
        `parts must contain between 1 and ${maxUploadParts} entries`,
      );
    }

    return await this.fileService.completePreSignedUpload(
      shareId,
      body.id,
      body.name,
      body.uploadId,
      body.parts,
    );
  }

  @Post("upload-abort")
  @SkipThrottle()
  @UseGuards(IdValidation, CreateShareGuard, StrictShareOwnerGuard)
  async uploadAbort(
    @Body()
    body: {
      id?: string;
      name: string;
      uploadId: string;
    },
    @Param("shareId") shareId: string,
  ) {
    await this.fileService.abortPreSignedUpload(
      shareId,
      body.id,
      body.name,
      body.uploadId,
    );
  }

  @Post()
  @SkipThrottle()
  @UseGuards(IdValidation, CreateShareGuard, StrictShareOwnerGuard)
  async create(
    @Query()
    query: {
      id: string;
      name: string;
      chunkIndex: string;
      totalChunks: string;
    },
    @Body() body: string,
    @Param("shareId") shareId: string,
  ) {
    const { id, name, chunkIndex, totalChunks } = query;

    // Data can be empty if the file is empty
    return await this.fileService.create(
      body,
      { index: parseInt(chunkIndex), total: parseInt(totalChunks) },
      { id, name },
      shareId,
    );
  }

  @Get("zip")
  @UseGuards(FileSecurityGuard)
  async getZip(
    @Res({ passthrough: true }) res: Response,
    @Param("shareId") shareId: string,
    @Query("recipient") recipientId?: string,
  ) {
    // Only trust the file size once the archive has been fully written,
    // otherwise a partial size could be sent while the zip is still building.
    const zipReady = await this.fileService.isZipReady(shareId);
    let zipStream = await this.fileService.getZip(shareId);

    // Local storage serves a pre-built archive.zip, so its size is known.
    // Sending it lets browsers show download progress.
    const zipPath = (zipStream as { path?: unknown }).path;
    const length =
      zipReady && typeof zipPath === "string"
        ? await stat(zipPath)
            .then((s) => s.size)
            .catch(() => undefined)
        : undefined;

    res.set("Content-Type", "application/zip");
    res.attachment(`${shareId}.zip`);

    // When the size is known, only notify if exactly that many bytes were sent.
    zipStream = trackDownload(res, zipStream, length, () =>
      this.fileService.notifyRecipientDownload(
        shareId,
        `${shareId}.zip`,
        getValidRecipientId(recipientId),
      ),
    );

    return new StreamableFile(zipStream);
  }

  @Throttle({
    default: {
      limit: 1200,
      ttl: 60 * 1000,
    },
  })
  @Get(":fileId")
  @UseGuards(FileSecurityGuard)
  async getFile(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param("shareId") shareId: string,
    @Param("fileId") fileId: string,
    @Query("download") download = "true",
    @Query("recipient") recipientId?: string,
  ) {
    return this.fileService.serve(
      req,
      res,
      shareId,
      fileId,
      download === "true",
      getValidRecipientId(recipientId),
    );
  }

  @Delete(":fileId")
  @SkipThrottle()
  @UseGuards(IdValidation, CreateShareGuard, StrictShareOwnerGuard)
  async remove(
    @Param("fileId") fileId: string,
    @Param("shareId") shareId: string,
  ) {
    await this.fileService.remove(shareId, fileId);
  }
}
