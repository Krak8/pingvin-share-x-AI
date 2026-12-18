import {
  ActionIcon,
  Button,
  Group,
  Menu,
  NumberInput,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { useModals } from "@mantine/modals";
import { useState } from "react";
import { TbChevronDown, TbCopy, TbImage } from "react-icons/tb";
import toast from "../../utils/toast.util";

const IMAGE_SIZES = [256, 512, 768, 1024, 1536, 2048];

const withImageSize = (url: string, size: number) =>
  `${url}${url.includes("?") ? "&" : "?"}size=${size}`;

const DirectFileLinkActions = ({
  url,
  isResizableImage = false,
  compact = false,
}: {
  url: string;
  isResizableImage?: boolean;
  compact?: boolean;
}) => {
  const clipboard = useClipboard();
  const modals = useModals();

  const copy = (link: string, message = "Direct link copied") => {
    if (window.isSecureContext) {
      clipboard.copy(link);
      toast.success(message);
    } else {
      modals.openModal({
        title: "Copy direct link",
        size: "lg",
        children: (
          <Stack spacing="xs">
            <Text size="sm" color="dimmed">
              Select and copy the complete link.
            </Text>
            <TextInput value={link} readOnly onFocus={(event) => event.currentTarget.select()} />
          </Stack>
        ),
      });
    }
  };

  const copySized = (size: number) =>
    copy(withImageSize(url, size), `${size}px image link copied`);

  return (
    <Group spacing={4} noWrap>
      {compact ? (
        <Tooltip label="Copy original direct link">
          <ActionIcon
            color="victoria"
            variant="light"
            aria-label="Copy original direct link"
            onClick={() => copy(url)}
          >
            <TbCopy size={16} />
          </ActionIcon>
        </Tooltip>
      ) : (
        <Button
          size="xs"
          color="victoria"
          variant="light"
          leftIcon={<TbCopy size={14} />}
          onClick={() => copy(url)}
        >
          Copy direct link
        </Button>
      )}
      {isResizableImage && (
        <Menu withinPortal position="bottom-end" shadow="md">
          <Menu.Target>
            {compact ? (
              <ActionIcon
                color="blue"
                variant="light"
                aria-label="Choose image link size"
                title="Copy a resized image link"
              >
                <TbImage size={16} />
                <TbChevronDown size={10} />
              </ActionIcon>
            ) : (
              <Button
                size="xs"
                color="blue"
                variant="light"
                leftIcon={<TbImage size={14} />}
                rightIcon={<TbChevronDown size={14} />}
                aria-label="Choose image link size"
              >
                Image size
              </Button>
            )}
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>Copy image link · longest side</Menu.Label>
            {IMAGE_SIZES.map((size) => (
              <Menu.Item key={size} onClick={() => copySized(size)}>
                {size.toLocaleString()} px
              </Menu.Item>
            ))}
            <Menu.Divider />
            <Menu.Item
              onClick={() => {
                let modalId = "";
                modalId = modals.openModal({
                  title: "Custom image size",
                  children: (
                    <CustomImageSize
                      onCopy={copySized}
                      onClose={() => modals.closeModal(modalId)}
                    />
                  ),
                });
              }}
            >
              Custom size…
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      )}
    </Group>
  );
};

const CustomImageSize = ({ onCopy, onClose }: { onCopy: (size: number) => void; onClose: () => void }) => {
  const [size, setSize] = useState<number | "">(512);
  const valid = typeof size === "number" && Number.isInteger(size) && size >= 64 && size <= 2048;

  return (
    <Stack spacing="sm">
      <Text size="sm" color="dimmed">
        Set the maximum width or height in pixels. The original aspect ratio is preserved.
      </Text>
      <NumberInput
        label="Longest side (pixels)"
        min={64}
        max={2048}
        step={1}
        precision={0}
        value={size}
        onChange={setSize}
        description="Allowed range: 64–2,048 px"
      />
      <Group position="right">
        <Button variant="default" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={!valid}
          onClick={() => {
            if (valid) {
              onCopy(size);
              onClose();
            }
          }}
        >
          Copy sized link
        </Button>
      </Group>
    </Stack>
  );
};

export default DirectFileLinkActions;
