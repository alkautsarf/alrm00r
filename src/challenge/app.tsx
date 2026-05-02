import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useRenderer, useKeyboard } from "@opentui/react";
import { theme } from "../theme";
import type { Alarm } from "../lib/types";
import { buildChallengeText } from "../lib/words";
import { setSilence } from "../lib/flags";

type CharState = "upcoming" | "current" | "typed" | "error";
interface TypedChar {
  char: string;
  state: CharState;
  hadError?: boolean;
}

interface TypedLine {
  chars: TypedChar[];
}

function splitIntoLines(text: string, maxWidth = 50): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= maxWidth) cur += " " + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

interface AppProps {
  alarm: Alarm;
  onComplete(): void;
}

export function ChallengeApp({ alarm, onComplete }: AppProps) {
  const renderer = useRenderer();
  const targetText = useMemo(() => buildChallengeText(alarm.challenge.wordCount), [alarm.id]);
  const [chars, setChars] = useState<TypedChar[]>(() =>
    targetText.split("").map((c, i) => ({
      char: c,
      state: i === 0 ? "current" : "upcoming",
    }))
  );
  const [errors, setErrors] = useState(0);
  const [totalTyped, setTotalTyped] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [isComplete, setIsComplete] = useState(false);
  const isCompleteRef = useRef(false);

  useEffect(() => {
    if (!startedAt || isComplete) return;
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, [startedAt, isComplete]);

  const cursorIdx = chars.findIndex((c) => c.state === "current");

  const completeChallenge = useCallback(() => {
    if (isCompleteRef.current) return;
    isCompleteRef.current = true;
    setIsComplete(true);
    setSilence(alarm.id);
    setTimeout(() => {
      onComplete();
    }, 900);
  }, [alarm.id, onComplete]);

  const handleChar = useCallback((key: string) => {
    if (isCompleteRef.current) return;
    if (!startedAt) setStartedAt(Date.now());
    setTotalTyped((t) => t + 1);
    setChars((prev) => {
      const idx = prev.findIndex((c) => c.state === "current");
      if (idx < 0) return prev;
      const target = prev[idx];
      const correct = key === target.char;
      const next = [...prev];
      if (!correct) {
        setErrors((e) => e + 1);
        next[idx] = { ...target, state: "current", hadError: true };
        return next;
      }
      next[idx] = { ...target, state: target.hadError ? "error" : "typed" };
      const newIdx = idx + 1;
      if (newIdx >= next.length) {
        completeChallenge();
        return next;
      }
      next[newIdx] = { ...next[newIdx], state: "current" };
      return next;
    });
  }, [startedAt, completeChallenge]);

  useKeyboard((key) => {
    key.preventDefault?.();
    if (isComplete) return;
    if (key.name === "space") {
      handleChar(" ");
      return;
    }
    if (key.ctrl || key.meta || key.option) return;
    if (typeof key.name === "string" && key.name.length === 1) {
      const ch = key.shift ? key.name.toUpperCase() : key.name;
      handleChar(ch);
    }
  });

  const lines = useMemo<TypedLine[]>(() => {
    const lineTexts = splitIntoLines(targetText, 50);
    const result: TypedLine[] = [];
    let charIdx = 0;
    for (let li = 0; li < lineTexts.length; li++) {
      const lineText = lineTexts[li];
      const lineChars: TypedChar[] = [];
      for (let i = 0; i < lineText.length; i++) {
        if (charIdx < chars.length) {
          lineChars.push(chars[charIdx]);
          charIdx++;
        }
      }
      if (li < lineTexts.length - 1 && charIdx < chars.length && chars[charIdx]?.char === " ") {
        lineChars.push(chars[charIdx]);
        charIdx++;
      }
      result.push({ chars: lineChars });
    }
    return result;
  }, [chars, targetText]);

  const elapsed = startedAt ? Math.floor((now - startedAt) / 1000) : 0;
  const accuracy = totalTyped > 0 ? Math.round(((totalTyped - errors) / totalTyped) * 1000) / 10 : 100;
  const progress = chars.length > 0 ? Math.round((cursorIdx / chars.length) * 100) : 0;

  useEffect(() => {
    if (isComplete) {
      setTimeout(() => {
        try { renderer.destroy(); } catch {}
        process.exit(0);
      }, 1000);
    }
  }, [isComplete, renderer]);

  return (
    <box style={{ flexDirection: "column", width: "100%", height: "100%", justifyContent: "center", alignItems: "center" }}>
      <box style={{ flexDirection: "column", alignItems: "center", gap: 0 }}>
        <text fg={theme.red}><b>⏰ ALARM: {alarm.id}</b></text>
        <text fg={theme.fgFaint}>type the words below to silence the alarm. you cannot ctrl-c out.</text>
        <text />

        <box style={{ flexDirection: "row", justifyContent: "center", gap: 4 }}>
          <text>
            <span fg={theme.fgFaint}>progress </span>
            <span fg={theme.green}>{String(progress).padStart(3)}%</span>
          </text>
          <text>
            <span fg={theme.fgFaint}>elapsed </span>
            <span fg={theme.cyan}>{elapsed}s</span>
          </text>
          <text>
            <span fg={theme.fgFaint}>accuracy </span>
            <span fg={theme.yellow}>{accuracy.toFixed(1)}%</span>
          </text>
          <text>
            <span fg={theme.fgFaint}>errors </span>
            <span fg={errors > 0 ? theme.red : theme.fgFaint}>{errors}</span>
          </text>
        </box>
        <text />
        <text />

        <box style={{ flexDirection: "column", gap: 0 }}>
          {lines.map((line, i) => <TextLine key={i} line={line} />)}
        </box>

        {isComplete && (
          <>
            <text />
            <text />
            <text fg={theme.green}><b>✓ alarm silenced. closing window...</b></text>
          </>
        )}
      </box>
    </box>
  );
}

function TextLine({ line }: { line: TypedLine }) {
  const groups: { state: CharState; text: string }[] = [];
  for (const ch of line.chars) {
    const last = groups[groups.length - 1];
    if (last && last.state === ch.state && ch.state !== "current") {
      last.text += ch.char;
    } else {
      groups.push({ state: ch.state, text: ch.char });
    }
  }
  return (
    <text>
      {groups.map((g, i) => {
        switch (g.state) {
          case "upcoming":
            return <span key={i} fg={theme.fg}>{g.text}</span>;
          case "current":
            return <span key={i} fg={theme.fg}><u>{g.text === " " ? "_" : g.text}</u></span>;
          case "error":
            return <span key={i} fg={theme.red}>{g.text}</span>;
          case "typed":
          default:
            return <span key={i} fg={theme.fgDim}>{g.text}</span>;
        }
      })}
    </text>
  );
}
