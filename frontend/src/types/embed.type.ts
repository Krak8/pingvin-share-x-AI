// Public link preview data of a share, see GET /api/shares/:id/embed
export type EmbedInfo = {
  generic: boolean;
  appName: string;
  appUrl: string;
  title?: string;
  description?: string;
  image?: string;
  sharedBy?: string;
  footerNote?: string;
  fileCount?: number;
  size?: number;
  expiration?: string;
  media?: {
    kind: "image" | "video" | "audio";
    mimeType: string;
    fileName: string;
    url: string;
    width?: number;
    height?: number;
  };
};
