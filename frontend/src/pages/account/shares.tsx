import {
  ActionIcon,
  Box,
  Button,
  Center,
  useMantineTheme,
  Group,
  Space,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { useModals } from "@mantine/modals";
import moment from "moment";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  TbAlertTriangle,
  TbEye,
  TbEyeOff,
  TbPlusMinus,
  TbInfoCircle,
  TbLink,
  TbLock,
  TbSearch,
  TbSquareNumber1,
  TbTrash,
  TbUsers,
} from "react-icons/tb";
import { FaUserLock } from "react-icons/fa";
import { FormattedMessage } from "react-intl";
import Meta from "../../components/Meta";
import showShareInformationsModal from "../../components/share/showShareInformationsModal";
import showShareContentsModal from "../../components/share/showShareContentsModal";
import showShareLinkModal from "../../components/account/showShareLinkModal";
import { HoverTip } from "../../components/core/HoverTip";
import SortableHeader, { TableSort } from "../../components/core/SortIcon";
import CenterLoader from "../../components/core/CenterLoader";
import useConfig from "../../hooks/config.hook";
import useUser from "../../hooks/user.hook";
import useTranslate from "../../hooks/useTranslate.hook";
import shareService from "../../services/share.service";
import { MyShare } from "../../types/share.type";
import toast from "../../utils/toast.util";
import usePasswordGeneratorConfig from "../../hooks/usePasswordGeneratorConfig.hook";

// Shares expiring within a day get a warning marker
const EXPIRING_SOON_MS = 24 * 60 * 60 * 1000;

const MyShares = () => {
  const modals = useModals();
  const clipboard = useClipboard();
  const config = useConfig();
  const { user } = useUser();
  const t = useTranslate();
  const theme = useMantineTheme();
  const passwordConfig = usePasswordGeneratorConfig();

  const [shares, setShares] = useState<MyShare[]>();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<TableSort>({
    property: undefined,
    direction: "asc",
  });

  useEffect(() => {
    shareService.getMyShares().then((shares) => setShares(shares));
  }, []);

  const visibleShares = useMemo(() => {
    if (!shares) return [];
    const query = search.trim().toLowerCase();
    const filtered = query
      ? shares.filter(
          (share) =>
            share.id.toLowerCase().includes(query) ||
            (share.name ?? "").toLowerCase().includes(query) ||
            (share.description ?? "").toLowerCase().includes(query),
        )
      : shares;

    if (!sort.property) return filtered;
    const dir = sort.direction === "asc" ? 1 : -1;
    // Shares that never expire count as "latest"
    const expiry = (share: MyShare) =>
      moment(share.expiration).unix() === 0
        ? Number.MAX_SAFE_INTEGER
        : moment(share.expiration).unix();
    return [...filtered].sort((a, b) => {
      switch (sort.property) {
        case "views":
          return (a.views - b.views) * dir;
        case "expiration":
          return (expiry(a) - expiry(b)) * dir;
        case "name":
          return (
            (a.name ?? "").localeCompare(b.name ?? "", undefined, {
              numeric: true,
            }) * dir
          );
        default:
          return a.id.localeCompare(b.id, undefined, { numeric: true }) * dir;
      }
    });
  }, [shares, search, sort]);

  if (!shares) return <CenterLoader />;

  return (
    <>
      <Meta title={t("account.shares.title")} />
      <Title mb={30} order={3}>
        <FormattedMessage id="account.shares.title" />
      </Title>
      {shares.length == 0 ? (
        <Center style={{ height: "70vh" }}>
          <Stack align="center" spacing={10}>
            <Title order={3}>
              <FormattedMessage id="account.shares.title.empty" />
            </Title>
            <Text>
              <FormattedMessage id="account.shares.description.empty" />
            </Text>
            {user?.allowShare !== false && (
              <>
                <Space h={5} />
                <Button component={Link} href="/upload" variant="light">
                  <FormattedMessage id="account.shares.button.create" />
                </Button>
              </>
            )}
          </Stack>
        </Center>
      ) : (
        <Box sx={{ display: "block", overflowX: "auto" }}>
          {shares.length > 1 && (
            <TextInput
              mb="md"
              maw={400}
              icon={<TbSearch size={16} />}
              placeholder={t("account.shares.search")}
              aria-label={t("account.shares.search")}
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              onKeyDown={(e) => e.key === "Escape" && setSearch("")}
            />
          )}
          <Table>
            <thead>
              <tr>
                <th>
                  <SortableHeader sort={sort} setSort={setSort} property="id">
                    <FormattedMessage id="account.shares.table.id" />
                  </SortableHeader>
                </th>
                <th>
                  <SortableHeader sort={sort} setSort={setSort} property="name">
                    <FormattedMessage id="account.shares.table.name" />
                  </SortableHeader>
                </th>

                <th>
                  <SortableHeader
                    sort={sort}
                    setSort={setSort}
                    property="views"
                  >
                    <FormattedMessage id="account.shares.table.visitors" />
                  </SortableHeader>
                </th>
                <th>
                  <SortableHeader
                    sort={sort}
                    setSort={setSort}
                    property="expiration"
                  >
                    <FormattedMessage id="account.shares.table.expiresAt" />
                  </SortableHeader>
                </th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visibleShares.map((share) => {
                return (
                  <tr key={share.id}>
                    <td>
                      <Group spacing="xs">
                        {share.id}{" "}
                        {share.security?.passwordProtected && (
                          <HoverTip label="Password Protected">
                            <span style={{ display: "inline-flex" }}>
                              <TbLock
                                color="orange"
                                title={t(
                                  "account.shares.table.password-protected",
                                )}
                              />
                            </span>
                          </HoverTip>
                        )}
                        {share.security?.oneTimeDownload && (
                          <HoverTip label={t("account.shares.table.one-time")}>
                            <span style={{ display: "inline-flex" }}>
                              <TbSquareNumber1
                                color={theme.colors.violet[5]}
                                aria-label={t("account.shares.table.one-time")}
                              />
                            </span>
                          </HoverTip>
                        )}
                        {share.security?.embedsDisabled && (
                          <HoverTip label={t("account.shares.table.no-embed")}>
                            <span style={{ display: "inline-flex" }}>
                              <TbEyeOff
                                color={theme.colors.gray[6]}
                                aria-label={t("account.shares.table.no-embed")}
                              />
                            </span>
                          </HoverTip>
                        )}
                        {config.get("share.enableUserRecipients") &&
                          (share.security?.restrictToRecipients ? (
                            <HoverTip label="Recipients Only">
                              <span style={{ display: "inline-flex" }}>
                                <FaUserLock
                                  color={theme.colors.gray[6]}
                                  title={t(
                                    "account.shares.table.restricted-to-recipients",
                                  )}
                                />
                              </span>
                            </HoverTip>
                          ) : share.recipients?.length ? (
                            <HoverTip label="Sent to Recipients">
                              <span style={{ display: "inline-flex" }}>
                                <TbUsers
                                  color={theme.colors.gray[6]}
                                  title={t(
                                    "account.shares.table.shared-with-recipients",
                                  )}
                                />
                              </span>
                            </HoverTip>
                          ) : null)}
                      </Group>
                    </td>
                    <td>{share.name}</td>
                    <td>
                      {share.security?.maxViews ? (
                        <FormattedMessage
                          id="account.shares.table.visitor-count"
                          values={{
                            count: share.views,
                            max: share.security.maxViews,
                          }}
                        />
                      ) : (
                        share.views
                      )}
                    </td>
                    <td>
                      {moment(share.expiration).unix() === 0 ? (
                        <FormattedMessage id="account.shares.table.expiry-never" />
                      ) : (
                        <Group spacing={6} noWrap>
                          <span>{moment(share.expiration).format("LLL")}</span>
                          {moment(share.expiration).diff(moment()) <
                            EXPIRING_SOON_MS && (
                            <HoverTip
                              label={t("account.shares.table.expiring-soon")}
                            >
                              <span style={{ display: "inline-flex" }}>
                                <TbAlertTriangle
                                  color={theme.colors.orange[6]}
                                  aria-label={t(
                                    "account.shares.table.expiring-soon",
                                  )}
                                />
                              </span>
                            </HoverTip>
                          )}
                        </Group>
                      )}
                    </td>
                    <td>
                      <Group position="right">
                        <HoverTip label="View share contents">
                          <ActionIcon
                            color="teal"
                            variant="light"
                            size={25}
                            onClick={() =>
                              showShareContentsModal(
                                modals,
                                share,
                                config.get("general.appUrl"),
                                config.get("general.appUrl", true),
                              )
                            }
                          >
                            <TbEye />
                          </ActionIcon>
                        </HoverTip>
                        <Link href={`/share/${share.id}/edit`}>
                          <HoverTip label={t("account.shares.button.edit")}>
                            <ActionIcon
                              color="orange"
                              variant="light"
                              size={25}
                            >
                              <TbPlusMinus />
                            </ActionIcon>
                          </HoverTip>
                        </Link>
                        <HoverTip label={t("common.button.info")}>
                          <ActionIcon
                            color="blue"
                            variant="light"
                            size={25}
                            onClick={() => {
                              showShareInformationsModal(
                                modals,
                                share,
                                parseInt(config.get("share.maxSize")),
                                config.get("general.appUrl"),
                                config.get("general.appUrl", true),
                                passwordConfig,
                                user?.isAdmin
                                  ? { value: 0, unit: "days" }
                                  : config.get("share.maxExpiration"),
                                (updatedShare) =>
                                  setShares(
                                    shares.map((item) =>
                                      item.id === updatedShare.id
                                        ? updatedShare
                                        : item,
                                    ),
                                  ),
                              );
                            }}
                          >
                            <TbInfoCircle />
                          </ActionIcon>
                        </HoverTip>
                        <HoverTip label={t("common.button.copy-link")}>
                          <ActionIcon
                            color="victoria"
                            variant="light"
                            size={25}
                            onClick={() => {
                              if (window.isSecureContext) {
                                clipboard.copy(
                                  `${config.get("general.appUrl") !== config.get("general.appUrl", true) ? config.get("general.appUrl") : window.location.origin}/s/${share.id}`,
                                );
                                toast.success(t("common.notify.copied-link"));
                              } else {
                                showShareLinkModal(
                                  modals,
                                  share.id,
                                  config.get("general.appUrl"),
                                  config.get("general.appUrl", true),
                                );
                              }
                            }}
                          >
                            <TbLink />
                          </ActionIcon>
                        </HoverTip>
                        <HoverTip label={t("common.button.delete")}>
                          <ActionIcon
                            color="red"
                            variant="light"
                            size={25}
                            onClick={() => {
                              modals.openConfirmModal({
                                title: t("account.shares.modal.delete.title", {
                                  share: share.id,
                                }),
                                children: (
                                  <Text size="sm">
                                    <FormattedMessage id="account.shares.modal.delete.description" />
                                  </Text>
                                ),
                                confirmProps: {
                                  color: "red",
                                },
                                labels: {
                                  confirm: t("common.button.delete"),
                                  cancel: t("common.button.cancel"),
                                },
                                onConfirm: () => {
                                  shareService.expire(share.id);
                                  setShares(
                                    shares.filter(
                                      (item) => item.id !== share.id,
                                    ),
                                  );
                                },
                              });
                            }}
                          >
                            <TbTrash />
                          </ActionIcon>
                        </HoverTip>
                      </Group>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          {visibleShares.length === 0 && (
            <Text color="dimmed" align="center" py="xl">
              <FormattedMessage id="account.shares.empty-search" />
            </Text>
          )}
        </Box>
      )}
    </>
  );
};

export default MyShares;
