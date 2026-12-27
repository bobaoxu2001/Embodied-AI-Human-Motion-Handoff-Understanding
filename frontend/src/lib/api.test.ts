import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useStream } from "../hooks/useStream";
import { api } from "./api";

function StreamStatus() {
  return createElement("span", null, useStream().status);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("dashboard backend access", () => {
  it("starts offline and never sends a clip or health probe in the static demo", async () => {
    vi.stubEnv("VITE_STATIC_DEMO", "true");
    const request = vi.fn();
    vi.stubGlobal("fetch", request);

    expect(renderToStaticMarkup(createElement(StreamStatus))).toContain("offline");
    await expect(api.analyzeVideo(new File([], "sample.mp4"))).rejects.toThrow("disabled");
    await expect(api.health()).rejects.toThrow("disabled");
    expect(request).not.toHaveBeenCalled();
  });

  it.each([undefined, "false"])("keeps backend access with VITE_STATIC_DEMO=%s", async (value) => {
    vi.stubEnv("VITE_STATIC_DEMO", value);
    const request = vi.fn().mockResolvedValue(Response.json({ meta: { analysis_id: "fixture" } }));
    vi.stubGlobal("fetch", request);

    expect(renderToStaticMarkup(createElement(StreamStatus))).toContain("connecting");
    const clip = new File([], "sample.mp4");
    expect((await api.analyzeVideo(clip)).meta.analysis_id).toBe("fixture");
    const [url, init] = request.mock.calls[0];
    expect(url).toBe("/api/analyze-video");
    expect(init.method).toBe("POST");
    expect(init.body.get("file")).toBe(clip);
    expect(init.body.get("demo_mode")).toBe("false");
  });

  it("rejects a 200 SPA response so the player can fall back to the demo", async () => {
    vi.stubEnv("VITE_STATIC_DEMO", undefined);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<!doctype html>")));
    await expect(api.analyzeVideo()).rejects.toThrow(SyntaxError);
  });
});
