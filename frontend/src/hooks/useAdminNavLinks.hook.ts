import { TbFileText, TbFiles, TbLink, TbRefresh, TbSettings, TbUsers } from "react-icons/tb";
import type { IconType } from "react-icons";
import useTranslate from "./useTranslate.hook";
import { useEffect, useState } from "react";
import configService from "../services/config.service";

export type AdminNavLink = {
  title: string;
  icon: IconType;
  route: string;
  external?: boolean;
};

const useAdminNavLinks = () => {
  const t = useTranslate();

  const [links, setLinks] = useState<AdminNavLink[]>([
    {
      title: t("admin.button.config"),
      icon: TbSettings,
      route: "/admin/config/general",
    },
    {
      title: t("admin.button.users"),
      icon: TbUsers,
      route: "/admin/users",
    },
    {
      title: t("admin.button.shares"),
      icon: TbLink,
      route: "/admin/shares",
    },
    { title: "Manage pastes", icon: TbFileText, route: "/admin/pastes" },
    { title: "Manage files", icon: TbFiles, route: "/admin/files" },
  ]);

  useEffect(() => {
    let cancelled = false;
    configService
      .isNewReleaseAvailable()
      .then((isNewReleaseAvailable) => {
        if (cancelled || !isNewReleaseAvailable) return;
        setLinks((prev) => {
          if (
            prev.some(
              (link) =>
                link.route ===
                "https://github.com/Krak8/pingvin-share-x-AI/releases/latest",
            )
          ) {
            return prev;
          }
          return [
            ...prev,
            {
              title: t("admin.button.update"),
              icon: TbRefresh,
              route: "https://github.com/Krak8/pingvin-share-x-AI/releases/latest",
              external: true,
            },
          ];
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return links;
};

export default useAdminNavLinks;
