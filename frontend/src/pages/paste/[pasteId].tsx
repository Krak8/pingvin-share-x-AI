import { Alert, Anchor, Button, Container, Group, Stack, Text, Title } from "@mantine/core";
import { GetServerSidePropsContext } from "next";
import Meta from "../../components/Meta";
import { useState } from "react";
import type { ReactNode } from "react";

function highlightLine(line: string, language: string): ReactNode {
  const severity = /\b(error|fatal|critical)\b/i.test(line) ? "#f87171" : /\b(warn|warning)\b/i.test(line) ? "#fbbf24" : /\b(info|debug|trace)\b/i.test(line) ? "#60a5fa" : undefined;
  const parts = line.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:true|false|null|undefined|const|let|var|function|return|class|import|from|if|else|await|async|new|throw|try|catch|sudo|systemctl|docker|npm)\b|\b\d+(?:\.\d+)?\b)/g);
  return <>{parts.map((part, index) => {
    let color = severity;
    if (/^("|').*("|')$/.test(part)) color = "#a5d6a7";
    else if (/^(true|false|null|undefined)$/.test(part)) color = "#f78c6c";
    else if (/^(const|let|var|function|return|class|import|from|if|else|await|async|new|throw|try|catch)$/.test(part)) color = "#c4b5fd";
    else if (/^\d/.test(part)) color = "#fbbf24";
    else if (/^(sudo|systemctl|docker|npm)$/.test(part)) color = "#67e8f9";
    return <span key={index} style={color ? { color } : undefined}>{part}</span>;
  })}</>;
}

type Paste = { id: string; title: string | null; content: string; language: string; createdAt: string; expiresAt: string };

export async function getServerSideProps(ctx: GetServerSidePropsContext) {
  const id = ctx.params!.pasteId as string;
  const apiURL = process.env.API_URL || "http://localhost:8080";
  try {
    const response = await fetch(`${apiURL}/api/pastes/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return { notFound: true };
    return { props: { paste: await response.json() } };
  } catch {
    return { notFound: true };
  }
}

export default function PastePage({ paste }: { paste: Paste }) {
  const [copied, setCopied] = useState(false);
  const rawUrl = `/api/pastes/${paste.id}/raw`;
  const copy = async () => {
    await navigator.clipboard.writeText(paste.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const lines = paste.content.split("\n");
  return <>
    <Meta title={paste.title || `Paste ${paste.id}`} description="Shared text paste" />
    <Container size="xl" py="xl">
      <Stack spacing="md">
        <Group position="apart" align="center">
          <div>
            <Title order={2}>{paste.title || `Paste ${paste.id}`}</Title>
            <Text size="xs" color="dimmed">{paste.language} · Expires {new Date(paste.expiresAt).toLocaleDateString()}</Text>
          </div>
          <Group>
            <Button variant="default" component="a" href={rawUrl} target="_blank">Raw</Button>
            <Button onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
          </Group>
        </Group>
        <Alert color="blue" variant="light">Raw URL: <Anchor href={rawUrl}>{rawUrl}</Anchor></Alert>
        <div style={{ overflowX: "auto", borderRadius: 8, background: "#111827", color: "#e5e7eb", padding: 16, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 13, lineHeight: 1.6 }}>
          <table style={{ borderCollapse: "collapse", width: "100%" }}><tbody>{lines.map((line, i) => <tr key={i}>
            <td style={{ color: "#64748b", textAlign: "right", paddingRight: 16, userSelect: "none", verticalAlign: "top" }}>{i + 1}</td>
            <td style={{ whiteSpace: "pre", paddingRight: 12 }}>{highlightLine(line || " ", paste.language)}</td>
          </tr>)}</tbody></table>
        </div>
        <Group position="right"><Button variant="subtle" component="a" href="/paste">Create another paste</Button></Group>
      </Stack>
    </Container>
  </>;
}
