import type * as Preset from "@docusaurus/preset-classic";
import type { Config } from "@docusaurus/types";
import { themes as prismThemes } from "prism-react-renderer";

const config: Config = {
  title: "Pingvin Share X",
  tagline:
    "Pingvin Share X is a self-hosted file sharing platform and an alternative for WeTransfer.",
  favicon: "img/pingvinshare.svg",

  url: "https://krak8.github.io",
  baseUrl: "/pingvin-share-x-AI/",
  organizationName: "Krak8",
  projectName: "pingvin-share-x-AI",

  onBrokenLinks: "warn",
  onBrokenMarkdownLinks: "warn",

  i18n: {
    defaultLocale: "en",
    locales: ["en"],
  },

  presets: [
    [
      "classic",
      {
        docs: {
          routeBasePath: "/",
          sidebarPath: "./sidebars.ts",
          editUrl: "https://github.com/Krak8/pingvin-share-x-AI/edit/main/docs",
          lastVersion: "current",
          versions: {
            v1: {
              label: "v1.x.x",
              path: "v1",
              banner: "unmaintained",
            },
            current: {
              label: "v2.x.x",
              banner: "none",
            },
          },
        },
        blog: false,
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: "img/pingvinshare.svg",
    colorMode: {
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: "Pingvin Share X",
      logo: {
        alt: "Pingvin Share Logo",
        src: "img/pingvinshare.svg",
      },
      items: [
        {
          type: "docsVersionDropdown",
          position: "right",
        },
        {
          href: "https://github.com/Krak8/pingvin-share-x-AI",
          label: "GitHub",
          position: "right",
        },
        {
          href: "https://smp46.github.io/pingvin-share-x/",
          label: "Upstream docs",
          position: "right",
        },
      ],
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
