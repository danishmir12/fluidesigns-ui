"use client";

import { useEffect, useState } from "react";
import type { HighlighterCore } from "shiki/core";

let highlighterPromise: Promise<HighlighterCore> | null = null;

function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = (async () => {
      const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([
        import("shiki/core"),
        import("shiki/engine/javascript"),
      ]);
      return createHighlighterCore({
        themes: [import("@shikijs/themes/github-light-default")],
        langs: [
          import("@shikijs/langs/tsx"),
          import("@shikijs/langs/typescript"),
          import("@shikijs/langs/css"),
          import("@shikijs/langs/html"),
          import("@shikijs/langs/shellscript"),
        ],
        engine: createJavaScriptRegexEngine(),
      });
    })();
  }
  return highlighterPromise;
}

const LANG: Record<string, string> = { tsx: "tsx", ts: "typescript", css: "css", html: "html", bash: "shellscript" };

export function CodeBlock({ code, language }: { code: string; language: string }) {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getHighlighter()
      .then((h) => {
        if (cancelled) return;
        setHtml(h.codeToHtml(code, { lang: LANG[language] ?? "tsx", theme: "github-light-default" }));
      })
      .catch(() => setHtml(null));
    return () => {
      cancelled = true;
    };
  }, [code, language]);

  if (html) return <div className="fd-code" dangerouslySetInnerHTML={{ __html: html }} />;
  return (
    <div className="fd-code">
      <pre>
        <code>
          {code.split("\n").map((l, i) => (
            <span key={i} className="line">
              {l}
              {"\n"}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
