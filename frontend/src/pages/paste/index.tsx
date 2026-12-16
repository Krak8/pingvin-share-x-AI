import {
  Alert, Anchor, Button, Container, Group, Select, Stack, Text, TextInput, Textarea, Title,
} from "@mantine/core";
import axios from "axios";
import { useState } from "react";
import { useRouter } from "next/router";
import Meta from "../../components/Meta";

const languages = ["text", "log", "bash", "json", "yaml", "xml", "html", "css", "javascript", "typescript", "python", "sql", "ini", "diff", "markdown"].map((value) => ({ value, label: value }));

export default function NewPaste() {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState("text");
  const [customId, setCustomId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      const { data } = await axios.post("/api/pastes", { content, title, language, ...(customId.trim() ? { id: customId.trim() } : {}) });
      await router.push(`/paste/${data.id}`);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Could not create paste");
    } finally {
      setBusy(false);
    }
  };

  return <>
    <Meta title="New Paste" />
    <Container size="lg" py="xl">
      <Stack spacing="md">
        <Title order={2}>New paste</Title>
        <Text color="dimmed">Share logs, code snippets, and plain text. Pastes expire after 30 days.</Text>
        <Group><Anchor href="/paste/manage">Manage my pastes</Anchor></Group>
        {error && <Alert color="red">{error}</Alert>}
        <div>
          <Text size="sm" weight={500} mb={5}>Upload a text file</Text>
          <input type="file" accept=".txt,.log,.json,.yaml,.yml,.xml,.sh,.py,.js,.ts,.conf,.ini,.sql,.md" onChange={async (event) => {
            const file = event.currentTarget.files?.[0];
            if (!file) return;
            if (file.size > 2 * 1024 * 1024) { setError("File exceeds the 2 MiB limit"); return; }
            setContent(await file.text());
            setTitle((current) => current || file.name);
            const ext = file.name.split(".").pop()?.toLowerCase() || "text";
            const detected = ext === "yml" ? "yaml" : ext === "sh" ? "bash" : ext === "py" ? "python" : ext === "js" ? "javascript" : ext === "ts" ? "typescript" : ext;
            setLanguage(languages.some((item) => item.value === detected) ? detected : "text");
          }} />
        </div>
        <TextInput label="Title (optional)" value={title} onChange={(e) => setTitle(e.currentTarget.value)} maxLength={160} />
        <TextInput label="Custom paste URL (optional)" placeholder="Leave blank to generate one automatically" description="3–64 characters: letters, numbers, hyphens and underscores. The URL must be available." value={customId} onChange={(e) => setCustomId(e.currentTarget.value)} maxLength={64} error={customId.length > 0 && !/^[a-zA-Z0-9_-]{3,64}$/.test(customId) ? "Use 3–64 letters, numbers, hyphens or underscores." : undefined} />
        <Select label="Syntax" data={languages} value={language} onChange={(v) => setLanguage(v || "text")} searchable />
        <Textarea label="Paste content" placeholder="Paste your logs or text here…" value={content} onChange={(e) => setContent(e.currentTarget.value)} minRows={18} autosize maxRows={32} styles={{ input: { fontFamily: "monospace", fontSize: 13 } }} />
        <Group position="apart">
          <Text size="xs" color="dimmed">Maximum size: 2 MiB</Text>
          <Button onClick={submit} loading={busy} disabled={!content.trim() || (customId.length > 0 && !/^[a-zA-Z0-9_-]{3,64}$/.test(customId))}>Create paste</Button>
        </Group>
      </Stack>
    </Container>
  </>;
}
