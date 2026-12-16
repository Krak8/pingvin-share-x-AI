import { Button, Group, Stack, Text, TextInput, Textarea } from "@mantine/core";
import { useForm } from "@mantine/form";
import { ModalsContextProps } from "@mantine/modals/lib/context";
import { useState } from "react";
import shareService from "../../services/share.service";
import { MyShare } from "../../types/share.type";
import toast from "../../utils/toast.util";

export default function showShareEmbedModal(
  modals: ModalsContextProps,
  share: MyShare,
  onUpdated?: (share: MyShare) => void,
) {
  const modalId = modals.openModal({
    title: "Edit link embed",
    size: "lg",
    children: <EditShareEmbed share={share} modals={modals} modalId="" onUpdated={onUpdated} />,
  });
  modals.updateModal({ modalId, children: <EditShareEmbed share={share} modals={modals} modalId={modalId} onUpdated={onUpdated} /> });
  return modalId;
}

function EditShareEmbed({ share, modals, modalId, onUpdated }: { share: MyShare; modals: ModalsContextProps; modalId: string; onUpdated?: (share: MyShare) => void }) {
  const [saving, setSaving] = useState(false);
  const form = useForm({
    initialValues: {
      title: share.embedTitle || "",
      description: share.embedDescription || "",
      image: share.embedImage || "",
      sharedBy: share.embedSharedBy || "",
      footerNote: share.embedFooterNote || "",
    },
  });

  const submit = form.onSubmit(async (values) => {
    if (values.image && !/^https?:\/\//i.test(values.image)) {
      form.setFieldError("image", "Enter a valid http(s) image URL.");
      return;
    }
    setSaving(true);
    try {
      const updated = await shareService.updateEmbed(share.id, {
        title: values.title || null,
        description: values.description || null,
        image: values.image || null,
        sharedBy: values.sharedBy || null,
        footerNote: values.footerNote || null,
      });
      onUpdated?.({ ...share, ...updated });
      toast.success("Embed settings saved.");
      modals.closeModal(modalId);
    } catch (error) {
      toast.axiosError(error);
    } finally {
      setSaving(false);
    }
  });



  return (
    <form onSubmit={submit}>
      <Stack spacing="sm">
        <Text size="xs" color="dimmed">
          These settings are independent from the share name and description. Leave a field blank to use its default value.
        </Text>
        <TextInput label="Title" placeholder={share.name || share.id} {...form.getInputProps("title")} />
        <Textarea label="Description" minRows={3} {...form.getInputProps("description")} />
        <TextInput label="Image" placeholder="https://example.com/image.jpg" description="Publicly accessible image URL" {...form.getInputProps("image")} />
        <TextInput label="Shared By" placeholder={share.creator?.displayName || share.creator?.username || "Default sender"} {...form.getInputProps("sharedBy")} />
        <TextInput label="Footer note" placeholder="Default footer" {...form.getInputProps("footerNote")} />
        <Group position="right">
          <Button type="submit" loading={saving}>Save embed</Button>
        </Group>
      </Stack>
    </form>
  );
}
