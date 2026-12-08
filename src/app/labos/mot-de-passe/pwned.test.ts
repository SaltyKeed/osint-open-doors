import { describe, expect, it, vi } from "vitest";
import { checkPwned, PWNED_RANGE_URL, sha1Hex } from "./pwned";

// SHA-1 of "password" is 5BAA6 1E4C9B93F3F0682250B6CF8331B7EE68FD8. The bodies below are invented.
const SUFFIX = "1E4C9B93F3F0682250B6CF8331B7EE68FD8";
const OTHER = "0018A45C4D1DEF81644B54AB7F969B88D65";

const answering = (body: string, status = 200) => vi.fn(async () => new Response(body, { status }));

describe("sha1Hex", () => {
  it("hashes like SHA-1, in uppercase", async () => {
    expect(await sha1Hex("password")).toBe("5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8");
  });
});

describe("checkPwned", () => {
  it("sends only the first 5 characters, with padding", async () => {
    const fake = answering(`${SUFFIX}:42\r\n`);
    await checkPwned("password", fake);
    expect(fake).toHaveBeenCalledWith(
      `${PWNED_RANGE_URL}5BAA6`,
      expect.objectContaining({ headers: { "Add-Padding": "true" } }),
    );
  });

  it("returns the count when the suffix is listed", async () => {
    expect(await checkPwned("password", answering(`${OTHER}:3\r\n${SUFFIX}:42\r\n`))).toEqual({
      status: "found",
      count: 42,
    });
  });

  it("ignores padding lines with a count of 0", async () => {
    expect(await checkPwned("password", answering(`${SUFFIX}:0\r\n`))).toEqual({ status: "absent" });
  });

  it("is absent when the suffix is not listed", async () => {
    expect(await checkPwned("password", answering(`${OTHER}:3\n`))).toEqual({ status: "absent" });
  });

  it("is unavailable on an HTTP error", async () => {
    expect(await checkPwned("password", answering("", 503))).toEqual({ status: "unavailable" });
  });

  it("is unavailable when fetch throws", async () => {
    const failing = vi.fn(async () => {
      throw new TypeError("network");
    });
    expect(await checkPwned("password", failing)).toEqual({ status: "unavailable" });
  });

  it("gives up after the timeout when the service never answers", async () => {
    const hanging = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
    );
    expect(await checkPwned("password", hanging, 20)).toEqual({ status: "unavailable" });
  });

  it("is unavailable when a line is malformed", async () => {
    expect(await checkPwned("password", answering("pas une réponse"))).toEqual({ status: "unavailable" });
  });

  it("is unavailable without crypto.subtle (page not on https or localhost)", async () => {
    vi.stubGlobal("crypto", {});
    try {
      expect(await checkPwned("password", answering(`${SUFFIX}:42\r\n`))).toEqual({ status: "unavailable" });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
