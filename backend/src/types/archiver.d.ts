import "archiver";

// archiver 8 exports classes, which @types/archiver 6 does not declare.
declare module "archiver" {
  export const ZipArchive: new (options?: ArchiverOptions) => Archiver;
}
