import {
  ActionIcon,
  Alert,
  Box,
  Button,
  Center,
  Group,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useModals } from "@mantine/modals";
import { GetServerSidePropsContext } from "next";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import moment from "moment";
import { FormattedMessage } from "react-intl";
import {
  TbAlertCircle,
  TbEdit,
  TbLink,
  TbPlusMinus,
  TbSearch,
  TbX,
} from "react-icons/tb";
import Meta from "../../../components/Meta";
import DownloadAllButton from "../../../components/share/DownloadAllButton";
import FileGallery from "../../../components/share/FileGallery";
import FileList from "../../../components/share/FileList";
import ViewModeToggle from "../../../components/share/ViewModeToggle";
import { TableSort } from "../../../components/core/SortIcon";
import showEnterPasswordModal from "../../../components/share/showEnterPasswordModal";
import showErrorModal from "../../../components/share/showErrorModal";
import showShareInformationsModal from "../../../components/share/showShareInformationsModal";
import useConfig from "../../../hooks/config.hook";
import useTranslate from "../../../hooks/useTranslate.hook";
import useShareViewMode from "../../../hooks/useShareViewMode.hook";
import useCopyShareLink from "../../../hooks/useCopyShareLink.hook";
import useUser from "../../../hooks/user.hook";
import shareService from "../../../services/share.service";
import { MyShare, Share as ShareType } from "../../../types/share.type";
import toast from "../../../utils/toast.util";
import { byteToHumanSizeString } from "../../../utils/fileSize.util";
import { getQueryString } from "../../../utils/router.util";
import { HoverTip } from "../../../components/core/HoverTip";
import { EmbedInfo } from "../../../types/embed.type";
import { isLinkPreviewBot } from "../../../utils/crawler.util";
import usePasswordGeneratorConfig from "../../../hooks/usePasswordGeneratorConfig.hook";

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const shareId = context.params!.shareId as string;
  let embed: EmbedInfo | null = null;

  // Link preview bots (Discord, Slack, ...) don't run JavaScript, so for them
  // the preview data is rendered into the HTML. Regular visitors skip this.
  if (isLinkPreviewBot(context.req.headers["user-agent"])) {
    try {
      const apiURL = process.env.API_URL || "http://localhost:8080";
      const response = await fetch(
        `${apiURL}/api/shares/${encodeURIComponent(shareId)}/embed`,
        { signal: AbortSignal.timeout(3000) },
      );
      if (response.ok) embed = await response.json();
    } catch {
      // Without preview data the page falls back to the generic meta tags
    }
  }

  return { props: { shareId, embed } };
}

const Share = ({
  shareId,
  embed,
}: {
  shareId: string;
  embed: EmbedInfo | null;
}) => {
  const modals = useModals();
  const router = useRouter();
  const [share, setShare] = useState<ShareType>();
  const [isRestricted, setIsRestricted] = useState(false);
  const [sort, setSort] = useState<TableSort>({
    property: "name",
    direction: "asc",
  });
  const { user } = useUser();
  const config = useConfig();
  const galleryEnabled = config.get("appearance.enableGalleryViewToggle");
  const [viewMode, toggleViewMode] = useShareViewMode(galleryEnabled);
  const t = useTranslate();
  const passwordConfig = usePasswordGeneratorConfig();
  const copyShareLink = useCopyShareLink();
  const [fileFilter, setFileFilter] = useState("");

  // Filtering only starts to matter once a share has more than a handful of files
  const FILTER_MIN_FILES = 5;
  const showFilter = (share?.files?.length ?? 0) >= FILTER_MIN_FILES;
  const normalizedFilter = fileFilter.trim().toLowerCase();
  const filteredFiles = useMemo(() => {
    if (!share?.files || !normalizedFilter) return share?.files;
    return share.files.filter((file: { name: string }) =>
      file.name.toLowerCase().includes(normalizedFilter),
    );
  }, [share?.files, normalizedFilter]);

  const isOwner = !!user && !!share && share.creator?.id === user.id;

  const isOwnerOrAdmin =
    !!user && !!share && (share.creator?.id === user.id || user.isAdmin);
  const recipientId = getQueryString(router.query.recipient);

  const handleEditClick = async () => {
    try {
      const myShares = isOwner
        ? await shareService.getMyShares()
        : await shareService.list();
      const myShare = myShares.find((s) => s.id === shareId);
      if (!myShare) return;
      showShareInformationsModal(
        modals,
        myShare,
        parseInt(config.get("share.maxSize")),
        config.get("general.appUrl"),
        config.get("general.appUrl", true),
        passwordConfig,
        user?.isAdmin
          ? { value: 0, unit: "days" }
          : config.get("share.maxExpiration"),
        (updatedShare: MyShare) => {
          setShare((prev) =>
            prev
              ? {
                  ...prev,
                  name: updatedShare.name,
                  description: updatedShare.description,
                  expiration: updatedShare.expiration,
                  hasPassword:
                    updatedShare.security?.passwordProtected ??
                    prev.hasPassword,
                }
              : prev,
          );
        },
        true,
      );
    } catch (e) {
      toast.axiosError(e);
    }
  };

  const getShareToken = async (password?: string) => {
    await shareService
      .getShareToken(shareId, password)
      .then(() => {
        modals.closeAll();
        getFiles();
      })
      .catch((e) => {
        const { error } = e.response.data;
        if (error == "share_max_views_exceeded") {
          showErrorModal(
            modals,
            t("share.error.visitor-limit-exceeded.title"),
            t("share.error.visitor-limit-exceeded.description"),
            "go-home",
          );
        } else if (error == "share_password_required") {
          showEnterPasswordModal(modals, getShareToken);
        } else {
          toast.axiosError(e);
        }
      });
  };

  const getFiles = async () => {
    shareService
      .get(shareId)
      .then((share) => {
        setShare(share);
      })
      .catch((e) => {
        const { error } = e.response.data;
        if (e.response.status == 404) {
          if (error == "share_removed") {
            showErrorModal(
              modals,
              t("share.error.removed.title"),
              e.response.data.message,
              "go-home",
            );
          } else {
            showErrorModal(
              modals,
              t("share.error.not-found.title"),
              t("share.error.not-found.description"),
              "go-home",
            );
          }
        } else if (
          e.response.status == 403 &&
          error == "share_restricted_to_recipients"
        ) {
          setIsRestricted(true);
        } else if (e.response.status == 403 && error == "private_share") {
          showErrorModal(
            modals,
            t("share.error.access-denied.title"),
            t("share.error.access-denied.description"),
          );
        } else if (error == "share_password_required") {
          showEnterPasswordModal(modals, getShareToken);
        } else if (error == "share_token_required") {
          getShareToken();
        } else {
          showErrorModal(
            modals,
            t("common.error"),
            t("common.error.unknown"),
            "go-home",
          );
        }
      });
  };

  useEffect(() => {
    getFiles();
  }, []);

  if (isRestricted) {
    return (
      <Center style={{ height: "70vh" }}>
        <Stack align="center" spacing="md">
          <Title order={3}>
            <FormattedMessage id="share.error.restricted.title" />
          </Title>
          <Text color="dimmed" align="center">
            <FormattedMessage id="share.error.restricted.description" />
          </Text>
          <Button
            component={Link}
            href={`/auth/signIn?redirect=/share/${shareId}`}
          >
            <FormattedMessage id="share.error.restricted.button" />
          </Button>
        </Stack>
      </Center>
    );
  }

  const viewToggle = galleryEnabled ? (
    <ViewModeToggle viewMode={viewMode} onToggle={toggleViewMode} />
  ) : undefined;

  return (
    <>
      <Meta
        title={t("share.title", { shareId: share?.name || shareId })}
        description={t("share.description")}
        embed={embed}
        shareId={shareId}
      />

      <Group position="apart" mb="lg">
        <Box style={{ maxWidth: "70%" }}>
          <Title order={3}>{share?.name || share?.id}</Title>
          <Text size="sm">{share?.description}</Text>
          {share?.files?.length > 0 && (
            <Text size="sm" color="dimmed" mt={5}>
              <FormattedMessage
                id="share.fileCount"
                values={{
                  count: share?.files?.length || 0,
                  size: byteToHumanSizeString(
                    share?.files?.reduce(
                      (total: number, file: { size: string }) =>
                        total + parseInt(file.size),
                      0,
                    ) || 0,
                  ),
                }}
              />
            </Text>
          )}
          {share && moment(share.expiration).unix() !== 0 && (
            <Text size="xs" color="dimmed">
              <FormattedMessage
                id="share.expires-on"
                values={{ date: moment(share.expiration).fromNow() }}
              />
            </Text>
          )}
        </Box>

        <Group spacing="xs">
          {share && (
            <HoverTip label={t("common.button.copy-share-link")}>
              <ActionIcon
                variant="light"
                color="victoria"
                size="lg"
                aria-label={t("common.button.copy-share-link")}
                onClick={() => copyShareLink(share.id)}
              >
                <TbLink />
              </ActionIcon>
            </HoverTip>
          )}
          {isOwner && (
            <HoverTip label={t("account.shares.button.edit")}>
              <Link href={`/share/${shareId}/edit`}>
                <ActionIcon variant="light" color="orange" size="lg">
                  <TbPlusMinus />
                </ActionIcon>
              </Link>
            </HoverTip>
          )}
          {isOwnerOrAdmin && (
            <HoverTip label={t("common.button.edit")}>
              <ActionIcon
                variant="light"
                color="blue"
                size="lg"
                onClick={handleEditClick}
              >
                <TbEdit />
              </ActionIcon>
            </HoverTip>
          )}
          {share?.files.length > 1 && (
            <DownloadAllButton shareId={shareId} recipientId={recipientId} />
          )}
        </Group>
      </Group>

      {share?.oneTimeDownload && (
        <Alert
          icon={<TbAlertCircle size={18} />}
          color="orange"
          variant="light"
          mb="md"
          py="xs"
        >
          <Text size="sm">
            <Text span weight={600}>
              {t("share.one-time.title")}.
            </Text>{" "}
            <FormattedMessage id="share.one-time.description" />
          </Text>
        </Alert>
      )}

      {showFilter && (
        <TextInput
          mb="md"
          icon={<TbSearch size={16} />}
          placeholder={t("share.filter.placeholder")}
          aria-label={t("share.filter.placeholder")}
          value={fileFilter}
          onChange={(e) => setFileFilter(e.currentTarget.value)}
          onKeyDown={(e) => e.key === "Escape" && setFileFilter("")}
          rightSection={
            fileFilter && (
              <ActionIcon
                size="sm"
                aria-label={t("share.filter.clear")}
                onClick={() => setFileFilter("")}
              >
                <TbX size={14} />
              </ActionIcon>
            )
          }
          description={
            normalizedFilter
              ? t("share.filter.count", {
                  shown: filteredFiles?.length ?? 0,
                  total: share?.files?.length ?? 0,
                })
              : undefined
          }
        />
      )}

      {normalizedFilter && filteredFiles?.length === 0 ? (
        <Text color="dimmed" align="center" py="xl">
          <FormattedMessage id="share.filter.empty" />
        </Text>
      ) : viewMode === "gallery" ? (
        <FileGallery
          files={filteredFiles}
          share={share!}
          isLoading={!share}
          recipientId={recipientId}
          sort={sort}
          setSort={setSort}
          headerExtra={viewToggle}
        />
      ) : (
        <FileList
          files={filteredFiles}
          share={share!}
          isLoading={!share}
          recipientId={recipientId}
          sort={sort}
          setSort={setSort}
          headerExtra={viewToggle}
        />
      )}
    </>
  );
};

export default Share;
