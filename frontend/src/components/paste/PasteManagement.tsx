import { ActionIcon, Badge, Button, Group, Modal, Select, Stack, Table, Text, TextInput, Textarea, Tooltip } from "@mantine/core";
import { useEffect, useState } from "react";
import { TbCopy, TbEdit, TbExternalLink, TbFileText, TbRefresh, TbTrash } from "react-icons/tb";
import Meta from "../Meta";
import api from "../../services/api.service";
import toast from "../../utils/toast.util";

type Paste = { id: string; title: string | null; language: string; createdAt: string; updatedAt: string; expiresAt: string; views: number; owner?: { username: string; email: string } | null };
const languages = ["text", "log", "bash", "shell", "json", "yaml", "xml", "html", "css", "javascript", "typescript", "python", "java", "go", "rust", "sql", "nginx", "dockerfile", "ini", "diff", "markdown"].map((v) => ({ value: v, label: v }));

export default function PasteManagement({ admin = false }: { admin?: boolean }) {
  const [pastes, setPastes] = useState<Paste[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Paste | null>(null);
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState("text");
  const [content, setContent] = useState("");
  const [expiryDays, setExpiryDays] = useState("30");
  const [saving, setSaving] = useState(false);

  const load = async (query = search) => {
    setLoading(true);
    try {
      const { data } = await api.get(admin ? "pastes/admin/all" : "pastes/mine", { params: { search: query || undefined } });
      setPastes(data);
    } catch (error) { toast.axiosError(error); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(search); }, [admin, search]);

  const filtered = pastes;

  const openEdit = async (paste: Paste) => {
    try {
      const { data } = await api.get(`pastes/${paste.id}`);
      setEditing(paste); setTitle(data.title || ""); setLanguage(data.language || "text"); setContent(data.content || "");
      const remaining = Math.max(1, Math.ceil((new Date(data.expiresAt).getTime() - Date.now()) / 86400000));
      setExpiryDays(String(Math.min(365, remaining)));
    } catch (error) { toast.axiosError(error); }
  };
  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await api.patch(admin ? `pastes/admin/${editing.id}` : `pastes/${editing.id}`, { title, language, content, expiryDays: Number(expiryDays) });
      setEditing(null); await load();
    } catch (error) { toast.axiosError(error); }
    finally { setSaving(false); }
  };
  const remove = async (paste: Paste) => {
    if (!window.confirm(`Permanently delete paste ${paste.title || paste.id}?`)) return;
    try { await api.delete(admin ? `pastes/admin/${paste.id}` : `pastes/${paste.id}`); setPastes((items) => items.filter((p) => p.id !== paste.id)); }
    catch (error) { toast.axiosError(error); }
  };
  const copy = async (value: string) => { try { await navigator.clipboard.writeText(value); } catch { toast.error("Could not access clipboard"); } };

  return <>
    <Meta title={admin ? "Manage all pastes" : "My pastes"} />
    <Stack spacing="md">
      <Group position="apart"><div><Text weight={700} size="xl">{admin ? "All pastes" : "My pastes"}</Text><Text color="dimmed" size="sm">{admin ? "Review, edit and remove pastes across this instance." : "Manage the pastes you have created."}</Text></div><Button variant="light" leftIcon={<TbRefresh />} onClick={() => load(search)} loading={loading}>Refresh</Button></Group>
      <TextInput placeholder="Search title, content, ID, language or owner…" value={search} onChange={(e) => setSearch(e.currentTarget.value)} />
      <Text size="xs" color="dimmed">{filtered.length} of {pastes.length} pastes{pastes.length === 500 ? " (showing the latest 500)" : ""}</Text>
      <Table striped highlightOnHover horizontalSpacing="sm" verticalSpacing="sm">
        <thead><tr><th>Paste</th>{admin && <th>Owner</th>}<th>Language</th><th>Views</th><th>Created</th><th>Expires</th><th>Actions</th></tr></thead>
        <tbody>
          {loading ? <tr><td colSpan={admin ? 7 : 6}>Loading…</td></tr> : filtered.length === 0 ? <tr><td colSpan={admin ? 7 : 6}><Text color="dimmed" align="center">No pastes found.</Text></td></tr> : filtered.map((paste) => <tr key={paste.id}>
            <td><Text weight={500}>{paste.title || "Untitled paste"}</Text><Text size="xs" color="dimmed">{paste.id}</Text></td>
            {admin && <td>{paste.owner?.username || <Badge color="gray">Anonymous / legacy</Badge>}</td>}
            <td><Badge variant="light">{paste.language}</Badge></td><td>{paste.views}</td><td>{new Date(paste.createdAt).toLocaleDateString()}</td><td>{new Date(paste.expiresAt).toLocaleDateString()}</td>
            <td><Group spacing={4} noWrap>
              <Tooltip label="Open"><ActionIcon component="a" href={`/paste/${paste.id}`} target="_blank"><TbExternalLink /></ActionIcon></Tooltip>
              <Tooltip label="Copy link"><ActionIcon onClick={() => copy(`${window.location.origin}/paste/${paste.id}`)}><TbCopy /></ActionIcon></Tooltip>
              <Tooltip label="Copy raw URL"><ActionIcon onClick={() => copy(`${window.location.origin}/api/pastes/${paste.id}/raw`)}><TbFileText /></ActionIcon></Tooltip>
              <Tooltip label="Edit"><ActionIcon color="blue" onClick={() => void openEdit(paste)}><TbEdit /></ActionIcon></Tooltip>
              <Tooltip label="Delete"><ActionIcon color="red" onClick={() => void remove(paste)}><TbTrash /></ActionIcon></Tooltip>
            </Group></td>
          </tr>)}
        </tbody>
      </Table>
    </Stack>
    <Modal opened={!!editing} onClose={() => setEditing(null)} title="Edit paste" size="xl">
      <Stack spacing="sm">
        <TextInput label="Title" value={title} onChange={(e) => setTitle(e.currentTarget.value)} maxLength={160} />
        <Select label="Syntax language" data={languages} searchable value={language} onChange={(v) => setLanguage(v || "text")} />
        <Select label="Expiry from now" data={[{ value: "1", label: "1 day" }, { value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }, { value: "180", label: "180 days" }, { value: "365", label: "365 days" }]} value={expiryDays} onChange={(v) => setExpiryDays(v || "30")} />
        <Textarea label="Content" value={content} onChange={(e) => setContent(e.currentTarget.value)} minRows={14} autosize maxRows={28} styles={{ input: { fontFamily: "monospace" } }} />
        <Group position="right"><Button variant="default" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save} loading={saving} disabled={!content.trim()}>Save changes</Button></Group>
      </Stack>
    </Modal>
  </>;
}
