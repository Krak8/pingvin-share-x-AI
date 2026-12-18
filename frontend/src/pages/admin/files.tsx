import { ActionIcon, Badge, Button, Group, Modal, Stack, Table, Text, TextInput, Tooltip } from "@mantine/core";
import { useEffect, useMemo, useState } from "react";
import { TbCopy, TbEdit, TbExternalLink, TbRefresh, TbTrash } from "react-icons/tb";
import Meta from "../../components/Meta";
import api from "../../services/api.service";
import toast from "../../utils/toast.util";
import DirectFileLinkActions from "../../components/share/DirectFileLinkActions";
import { getMimeType } from "../../utils/file.util";

type ManagedFile = { id: string; name: string; size: string; createdAt: string; share: { id: string; name: string; creator?: { username: string } | null; _count: { files: number } } };
export default function AdminFiles() {
  const [files, setFiles] = useState<ManagedFile[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ManagedFile | null>(null);
  const [editName, setEditName] = useState("");
  const [saving, setSaving] = useState(false);
  const load = async () => { setLoading(true); try { const { data } = await api.get("admin/files"); setFiles(data); } catch (e) { toast.axiosError(e); } finally { setLoading(false); } };
  useEffect(() => { void load(); }, []);
  const visible = useMemo(() => { const q = search.toLowerCase().trim(); return files.filter((f) => !q || [f.name, f.id, f.share.id, f.share.name, f.share.creator?.username || ""].some((v) => v.toLowerCase().includes(q))); }, [files, search]);
  const copy = async (value: string) => { try { await navigator.clipboard.writeText(value); toast.success("Copied to clipboard"); } catch { toast.error("Could not access clipboard"); } };
  const openEdit = (file: ManagedFile) => { setEditing(file); setEditName(file.name); };
  const saveEdit = async () => {
    if (!editing || !editName.trim()) return;
    setSaving(true);
    try {
      const { data } = await api.patch(`admin/files/${editing.share.id}/${editing.id}`, { name: editName.trim() });
      setFiles((items) => items.map((item) => item.id === editing.id ? { ...item, name: data.name } : item));
      setEditing(null);
      toast.success("File name updated");
    } catch (e) { toast.axiosError(e); }
    finally { setSaving(false); }
  };
  const remove = async (file: ManagedFile) => { if (!window.confirm(`Permanently delete ${file.name} from share ${file.share.id}?`)) return; try { await api.delete(`admin/files/${file.share.id}/${file.id}`); setFiles((items) => items.filter((v) => v.id !== file.id)); toast.success("File deleted"); } catch (e) { toast.axiosError(e); } };
  return <>
    <Meta title="Manage files" />
    <Stack spacing="md">
      <Group position="apart"><div><Text weight={700} size="xl">All shared files</Text><Text size="sm" color="dimmed">Instance-wide file inventory. Deleting a file removes it from local or S3 storage.</Text></div><Button leftIcon={<TbRefresh />} variant="light" onClick={load} loading={loading}>Refresh</Button></Group>
      <TextInput placeholder="Search file, share, ID or owner…" value={search} onChange={(e) => setSearch(e.currentTarget.value)} />
      <Text size="xs" color="dimmed">Showing {visible.length} of {files.length} files{files.length === 500 ? " (latest 500 only)" : ""}</Text>
      <Table striped highlightOnHover horizontalSpacing="sm"><thead><tr><th>File</th><th>Share</th><th>Owner</th><th>Size</th><th>Uploaded</th><th /></tr></thead><tbody>
        {loading ? <tr><td colSpan={6}>Loading…</td></tr> : visible.length === 0 ? <tr><td colSpan={6}><Text align="center" color="dimmed">No files found.</Text></td></tr> : visible.map((file) => <tr key={`${file.share.id}:${file.id}`}>
          <td><Text weight={500}>{file.name}</Text><Text size="xs" color="dimmed">{file.id}</Text></td>
          <td><Text>{file.share.name}</Text><Text size="xs" color="dimmed">{file.share.id}</Text></td>
          <td>{file.share.creator?.username || <Badge color="gray">Anonymous</Badge>}</td><td>{Number(file.size).toLocaleString()} bytes</td><td>{new Date(file.createdAt).toLocaleString()}</td>
          <td><Group spacing={4} noWrap>
            <Tooltip label="Open share"><ActionIcon component="a" href={`/s/${file.share.id}`} target="_blank"><TbExternalLink /></ActionIcon></Tooltip>
            <Tooltip label="Copy share link"><ActionIcon onClick={() => void copy(`${window.location.origin}/s/${file.share.id}`)}><TbCopy /></ActionIcon></Tooltip>
            {file.share._count.files === 1 && (
              <DirectFileLinkActions
                url={`${window.location.origin}/api/d/${file.share.id}`}
                isResizableImage={
                  getMimeType(file.name).startsWith("image/") &&
                  getMimeType(file.name) !== "image/svg+xml"
                }
                compact
              />
            )}
            <Tooltip label="Edit file name"><ActionIcon color="blue" onClick={() => openEdit(file)}><TbEdit /></ActionIcon></Tooltip>
            <Tooltip label="Delete file"><ActionIcon color="red" onClick={() => void remove(file)}><TbTrash /></ActionIcon></Tooltip>
          </Group></td>
        </tr>)}
      </tbody></Table>
    </Stack>
    <Modal opened={!!editing} onClose={() => setEditing(null)} title="Edit file name">
      <Stack spacing="sm">
        <Text size="sm" color="dimmed">This changes the file name shown to recipients and in downloads. It does not modify the stored file contents.</Text>
        <TextInput label="File name" value={editName} onChange={(event) => setEditName(event.currentTarget.value)} maxLength={255} />
        <Group position="right"><Button variant="default" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={() => void saveEdit()} loading={saving} disabled={!editName.trim()}>Save changes</Button></Group>
      </Stack>
    </Modal>
  </>;
}
