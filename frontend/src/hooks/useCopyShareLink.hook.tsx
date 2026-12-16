import { useClipboard } from "@mantine/hooks";
import { useModals } from "@mantine/modals";
import showShareLinkModal from "../components/account/showShareLinkModal";
import { shareLinkFor } from "../utils/share.util";
import toast from "../utils/toast.util";
import useConfig from "./config.hook";
import useTranslate from "./useTranslate.hook";

// Copies the public link of a share, or shows it for manual copying when the
// clipboard isn't available (it needs a secure context, i.e. HTTPS)
const useCopyShareLink = () => {
  const clipboard = useClipboard();
  const config = useConfig();
  const modals = useModals();
  const t = useTranslate();

  return (shareId: string) => {
    const appUrl = config.get("general.appUrl");
    const defaultAppUrl = config.get("general.appUrl", true);

    if (window.isSecureContext) {
      clipboard.copy(shareLinkFor(shareId, appUrl, defaultAppUrl));
      toast.success(t("common.notify.copied-link"));
    } else {
      showShareLinkModal(modals, shareId, appUrl, defaultAppUrl);
    }
  };
};

export default useCopyShareLink;
