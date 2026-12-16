export const generateShareId = (length: number = 16) => {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  const randomArray = new Uint8Array(length >= 3 ? length : 3);
  crypto.getRandomValues(randomArray);
  randomArray.forEach((number) => {
    result += chars[number % chars.length];
  });
  return result;
};

type SortableFile = { name: string; size: string };

// Sorts share files the same way the gallery and list headers describe it
export const sortShareFiles = <T extends SortableFile>(
  files: T[],
  sort: { property?: string; direction: "asc" | "desc" },
): T[] => {
  if (!sort.property) return files;
  const dir = sort.direction === "asc" ? 1 : -1;
  return [...files].sort((a, b) =>
    sort.property === "size"
      ? (parseInt(a.size) - parseInt(b.size)) * dir
      : a.name.localeCompare(b.name, undefined, { numeric: true }) * dir,
  );
};

export const shareLinkFor = (
  shareId: string,
  appUrl: string,
  defaultAppUrl: string,
) =>
  `${appUrl !== defaultAppUrl ? appUrl : window.location.origin}/s/${shareId}`;
