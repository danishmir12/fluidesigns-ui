"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, FileArchive, Info } from "lucide-react";
import type { CodeTab } from "@/registry/types";
import { cn } from "@/lib/cn";
import { CodeBlock } from "./code-block";

function download(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers/contexts without async clipboard access.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function CodePanel({ tabs, componentSlug }: { tabs: CodeTab[]; componentSlug: string }) {
  const [tabId, setTabId] = useState<CodeTab["id"]>(tabs[0]?.id ?? "react");
  const [fileIndex, setFileIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const tab = tabs.find((t) => t.id === tabId) ?? tabs[0];
  const file = tab.files[Math.min(fileIndex, tab.files.length - 1)];

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const onCopy = async () => {
    if (await copyText(file.code)) setCopied(true);
  };

  const onDownloadFile = () => {
    const name = file.filename === "terminal" ? "install.sh" : file.filename.split("/").pop()!;
    download(name, new Blob([file.code], { type: "text/plain;charset=utf-8" }));
  };

  const onDownloadZip = async () => {
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    const folder = zip.folder(`fluidesigns-${componentSlug}`)!;
    for (const t of tabs) {
      const dir = folder.folder(t.id)!;
      for (const f of t.files) dir.file(f.filename === "terminal" ? "install.sh" : f.filename, f.code);
    }
    folder.file(
      "README.md",
      `# Fluidesigns ${componentSlug}\n\nExported from the Fluidesigns component library with the configuration selected in the playground.\n\n- react/ – component source, stylesheet, types and a usage example\n- next/ – Next.js App Router page and client component\n- html/ – semantic HTML + CSS (framework-free)\n- css/ – generated theme + component stylesheet\n- tailwind/ – static Tailwind markup\n- typescript/ – types and typed config\n\nInstall: \`npm install radix-ui lucide-react\`\n`,
    );
    const blob = await zip.generateAsync({ type: "blob" });
    download(`fluidesigns-${componentSlug}.zip`, blob);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-2 pt-2">
        <div role="tablist" aria-label="Code format" className="scrollbar-thin -mb-px flex overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={t.id === tab.id}
              onClick={() => {
                setTabId(t.id);
                setFileIndex(0);
              }}
              className={cn(
                "relative h-9 px-3 text-[13px] font-medium whitespace-nowrap transition-colors",
                t.id === tab.id
                  ? "text-ink after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:rounded-full after:bg-ink"
                  : "text-muted hover:text-ink",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="mb-2 flex items-center gap-1">
          <button
            type="button"
            onClick={onDownloadZip}
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-muted hover:bg-surface-2 hover:text-ink"
            title="Download every format as a .zip"
          >
            <FileArchive size={13} /> Download component
          </button>
        </div>
      </div>

      {tab.note && (
        <div className="flex items-start gap-2 border-b border-line bg-canvas px-4 py-2.5 text-[12.5px] text-muted">
          <Info size={13} className="mt-[3px] flex-none text-subtle" />
          <span>{tab.note}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface px-2">
        <div role="tablist" aria-label="Files" className="scrollbar-thin flex overflow-x-auto py-1.5">
          {tab.files.map((f, i) => (
            <button
              key={f.filename}
              role="tab"
              type="button"
              aria-selected={f === file}
              onClick={() => setFileIndex(i)}
              className={cn(
                "h-7 rounded-md px-2.5 font-mono text-[11.5px] whitespace-nowrap transition-colors",
                f === file ? "bg-surface-2 text-ink" : "text-subtle hover:text-ink",
              )}
            >
              {f.filename}
            </button>
          ))}
        </div>
        <div className="flex flex-none items-center gap-1">
          <button
            type="button"
            onClick={onDownloadFile}
            aria-label={`Download ${file.filename}`}
            title="Download file"
            className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-ink"
          >
            <Download size={14} />
          </button>
          <button
            type="button"
            onClick={onCopy}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-medium transition-colors",
              copied ? "border-success/30 bg-success-soft text-success" : "border-line bg-surface text-ink hover:bg-surface-2",
            )}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span aria-live="polite">{copied ? "Copied" : "Copy code"}</span>
          </button>
        </div>
      </div>

      <div className="scrollbar-thin max-h-[560px] overflow-auto bg-[#fcfcfb]">
        <CodeBlock code={file.code} language={file.language} />
      </div>
    </div>
  );
}
