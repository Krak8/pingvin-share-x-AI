import { Button, Group, Stack, Text } from "@mantine/core";
import { ModalsContextProps } from "@mantine/modals/lib/context";
import { useClipboard } from "@mantine/hooks";
import { TbCopy, TbExternalLink } from "react-icons/tb";
import { MyShare } from "../../types/share.type";
import toast from "../../utils/toast.util";

const showShareContentsModal = (
  modals: ModalsContextProps,
  share: MyShare,
  appUrl: string,
  defaultAppUrl: string,
) => {
  const baseUrl =
    appUrl !== defaultAppUrl ? appUrl : window.location.origin;

  return modals.openModal({
    title: `Contents of ${share.name || share.id}`,
    size: "lg",
    children: <ShareContents share={share} baseUrl={baseUrl} />,
  });
};

const ShareContents = ({
  share,
  baseUrl,
}: {
  share: MyShare;
  baseUrl: string;
}) => {
  const clipboard = useClipboard();

  const copy = (url: string) => {
    if (!window.isSecureContext) {
      toast.error("Clipboard access requires a secure connection");
      return;
    }
    clipboard.copy(url);
    toast.success("Direct link copied");
  };

  return (
    <Stack spacing="sm">
      <Text size="sm" color="dimmed">
        {share.files?.length ?? 0} file(s) in this share. Direct links point to
        individual files.
      </Text>
      {share.files?.length ? (
        share.files.map((file: { id: string; name: string; size?: string }) => {
          const url = `${baseUrl}/api/d/${share.id}/${encodeURIComponent(file.name)}`;
          return (
            <Group key={file.id} position="apart" noWrap>
              <Stack spacing={0} style={{ minWidth: 0, flex: 1 }}>
                <Text size="sm" weight={500} lineClamp={1}>{file.name}</Text>
                {file.size && (
                  <Text size="xs" color="dimmed">
                    {Number(file.size).toLocaleString()} bytes
                  </Text>
                )}
              </Stack>
              <Group spacing={6} noWrap>
                <Button
                  size="xs"
                  variant="light"
                  leftIcon={<TbCopy size={14} />}
                  onClick={() => copy(url)}
                >
                  Copy direct link
                </Button>
                <Button
                  component="a"
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  size="xs"
                  variant="subtle"
                  aria-label={`Open direct link for ${file.name}`}
                >
                  <TbExternalLink size={15} />
                </Button>
              </Group>
            </Group>
          );
        })
      ) : (
        <Text size="sm" color="dimmed">This share does not contain any files yet.</Text>
      )}
    </Stack>
  );
};

export default showShareContentsModal;
