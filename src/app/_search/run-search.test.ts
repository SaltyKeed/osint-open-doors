import { afterEach, describe, expect, it, vi } from "vitest";
import type { InvestigationEvent } from "@/server/investigation";
import { runSearch } from "./run-search";

// All values below are invented test data.

const lead: InvestigationEvent = {
  type: "lead",
  source: "a",
  identifier: { type: "NOM", value: "Léa Martin" },
  confidence: "confirmed",
  path: [],
};
const done: InvestigationEvent = { type: "done", hidden: { possible: 0, namesake: 0 } };
const line = (event: InvestigationEvent) => `${JSON.stringify(event)}\n`;
const bytes = (text: string) => new TextEncoder().encode(text);

function answer(chunks: Uint8Array[], end: "close" | "error" = "close") {
  const queue = [...chunks];
  return new Response(
    new ReadableStream<Uint8Array>({
      pull(controller) {
        const chunk = queue.shift();
        if (chunk) controller.enqueue(chunk);
        else if (end === "close") controller.close();
        else controller.error(new Error("broken"));
      },
    }),
  );
}

async function run(response: () => Response | Promise<Response>, signal = new AbortController().signal) {
  const fetchMock = vi.fn<typeof fetch>(async () => response());
  vi.stubGlobal("fetch", fetchMock);
  const events: InvestigationEvent[] = [];
  const outcome = await runSearch({ email: "lea@exemple.ch" }, signal, (received) => events.push(...received));
  return { outcome, events, fetchMock };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("runSearch", () => {
  it("reads events cut anywhere, even in the middle of a letter", async () => {
    const all = bytes(line(lead) + line(done));
    const accent = all.indexOf(0xc3) + 1;
    const { outcome, events } = await run(() => answer([all.slice(0, accent), all.slice(accent)]));
    expect(events).toEqual([lead, done]);
    expect(outcome).toBe("done");
  });

  it("reads a last line without end of line", async () => {
    const { outcome, events } = await run(() => answer([bytes(line(lead) + JSON.stringify(done))]));
    expect(events).toEqual([lead, done]);
    expect(outcome).toBe("done");
  });

  it("is interrupted when the stream ends without done, and keeps the events", async () => {
    const { outcome, events } = await run(() => answer([bytes(line(lead))]));
    expect(events).toEqual([lead]);
    expect(outcome).toBe("interrupted");
  });

  it("is interrupted, without throwing, by a line that is not JSON", async () => {
    const { outcome, events } = await run(() => answer([bytes(line(lead)), bytes("{oops\n")]));
    expect(events).toEqual([lead]);
    expect(outcome).toBe("interrupted");
  });

  it("closes the answer after a damaged line: the server must stop searching", async () => {
    const cancel = vi.fn();
    const stream = new ReadableStream<Uint8Array>({ start: (c) => c.enqueue(bytes("{oops\n")), cancel });
    expect((await run(() => new Response(stream))).outcome).toBe("interrupted");
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("is interrupted by a last line cut in the middle", async () => {
    expect((await run(() => answer([bytes(`${line(lead)}{"type":"do`)]))).outcome).toBe("interrupted");
  });

  it("is interrupted by a stream that breaks, and keeps the events", async () => {
    const { outcome, events } = await run(() => answer([bytes(line(lead))], "error"));
    expect(events).toEqual([lead]);
    expect(outcome).toBe("interrupted");
  });

  it("tells a refused input from a failing server", async () => {
    expect((await run(() => new Response("{}", { status: 400 }))).outcome).toBe("refused");
    expect((await run(() => new Response("", { status: 500 }))).outcome).toBe("failed");
    expect((await run(() => Promise.reject(new TypeError("fetch failed")))).outcome).toBe("failed");
  });

  it("gives nothing more once aborted", async () => {
    const controller = new AbortController();
    const events: InvestigationEvent[] = [];
    vi.stubGlobal("fetch", async () => answer([bytes(line(lead)), bytes(line(done))]));
    const outcome = await runSearch({}, controller.signal, (received) => {
      events.push(...received);
      controller.abort();
    });
    expect(events).toEqual([lead]);
    expect(outcome).toBe("aborted");
  });

  it("is aborted, not failed, when the visitor cancels before the answer", async () => {
    const controller = new AbortController();
    const { outcome } = await run(() => {
      controller.abort();
      throw new DOMException("aborted", "AbortError");
    }, controller.signal);
    expect(outcome).toBe("aborted");
  });

  it("sends the input in the body of a POST, never in the address", async () => {
    const { fetchMock } = await run(() => answer([bytes(line(done))]));
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/search");
    expect(init).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "lea@exemple.ch" }),
    });
  });
});
