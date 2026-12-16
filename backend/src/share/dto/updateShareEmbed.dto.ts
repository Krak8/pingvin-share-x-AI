import { IsOptional, IsString, MaxLength } from "class-validator";

export class UpdateShareEmbedDTO {
  @IsString() @IsOptional() @MaxLength(120) title?: string | null;
  @IsString() @IsOptional() @MaxLength(1000) description?: string | null;
  @IsString() @IsOptional() @MaxLength(2048) image?: string | null;
  @IsString() @IsOptional() @MaxLength(120) sharedBy?: string | null;
  @IsString() @IsOptional() @MaxLength(250) footerNote?: string | null;
}
