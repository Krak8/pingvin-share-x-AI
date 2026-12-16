import { ActionIcon, Group, Stack, Text } from "@mantine/core";
import { ModalsContextProps } from "@mantine/modals/lib/context";
import { useCallback, useEffect, useState } from "react";
import { TbChevronLeft, TbChevronRight } from "react-icons/tb";
import useTranslate from "../../../hooks/useTranslate.hook";
import shareService from "../../../services/share.service";
import { FileMetaData } from "../../../types/File.type";
import { getMimeType } from "../../../utils/file.util";
import FilePreview from "../FilePreview";

const MODAL_ID = "file-preview";

// PDFs are opened in the browser's own viewer, so they can't be paged through
const isNavigable = (file: FileMetaData) =>
  shareService.doesFileSupportPreview(file.name) &&
  getMimeType(file.name) != "application/pdf";

const isTypingTarget = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  if (!el) return false;
  // Arrow keys already mean something inside these (seeking, moving the caret)
  return (
    ["INPUT", "TEXTAREA", "SELECT", "VIDEO", "AUDIO"].includes(el.tagName) ||
    el.isContentEditable
  );
};

const PreviewWithNavigation = ({
  shareId,
  files,
  startIndex,
}: {
  shareId: string;
  files: FileMetaData[];
  startIndex: number;
}) => {
  const t = useTranslate();
  const [index, setIndex] = useState(startIndex);
  const file = files[index];

  const go = useCallback(
    (step: number) => {
      // Wraps around so the arrows never dead-end
      setIndex((i) => (i + step + files.length) % files.length);
    },
    [files.length],
  );

  useEffect(() => {
    if (files.length < 2) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isTypingTarget(e.target))
        return;
      if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [files.length, go]);

  return (
    <Stack>
      {files.length > 1 && (
        <Group position="apart" noWrap>
          <ActionIcon
            variant="light"
            aria-label={t("share.preview.previous")}
            title={t("share.preview.previous")}
            onClick={() => go(-1)}
          >
            <TbChevronLeft />
          </ActionIcon>
          <Stack spacing={0} align="center" style={{ minWidth: 0 }}>
            <Text weight={500} truncate style={{ maxWidth: "100%" }}>
              {file.name}
            </Text>
            <Text size="xs" color="dimmed">
              {index + 1} / {files.length}
            </Text>
          </Stack>
          <ActionIcon
            variant="light"
            aria-label={t("share.preview.next")}
            title={t("share.preview.next")}
            onClick={() => go(1)}
          >
            <TbChevronRight />
          </ActionIcon>
        </Group>
      )}
      <FilePreview
        key={file.id}
        shareId={shareId}
        fileId={file.id}
        mimeType={getMimeType(file.name)}
      />
    </Stack>
  );
};

/**
 * @param siblings the files shown next to this one, in display order. When
 * given, the preview can be stepped through with arrow buttons / keys.
 */
const showFilePreviewModal = (
  shareId: string,
  file: FileMetaData,
  modals: ModalsContextProps,
  siblings?: FileMetaData[],
) => {
  const navigable = isNavigable(file)
    ? (siblings ?? []).filter(isNavigable)
    : [];
  const files = navigable.some((f) => f.id === file.id) ? navigable : [file];
  const startIndex = files.findIndex((f) => f.id === file.id);

  // With several files the name changes as you page through, so it is shown
  // inside the preview instead of in the (static) modal title
  return modals.openModal({
    modalId: MODAL_ID,
    size: "xl",
    title: files.length > 1 ? undefined : file.name,
    children: (
      <PreviewWithNavigation
        shareId={shareId}
        files={files}
        startIndex={startIndex}
      />
    ),
  });
};

export default showFilePreviewModal;
