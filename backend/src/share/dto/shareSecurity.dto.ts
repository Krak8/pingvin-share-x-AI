import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  MinLength,
} from "class-validator";

export class ShareSecurityDTO {
  @IsString()
  @IsOptional()
  @MinLength(3)
  password: string;

  @IsNumber()
  @IsOptional()
  maxViews: number;

  @IsBoolean()
  @IsOptional()
  restrictToRecipients: boolean;

  // Share expires right after its first download
  @IsBoolean()
  @IsOptional()
  oneTimeDownload: boolean;

  // Opt out of Discord/OpenGraph link previews for this share
  @IsBoolean()
  @IsOptional()
  embedsDisabled: boolean;
}
