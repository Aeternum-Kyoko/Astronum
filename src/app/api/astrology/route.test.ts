import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

const { findFirst, getCurrentUser } = vi.hoisted(() => ({
  findFirst: vi.fn(),
  getCurrentUser: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ prisma: { savedChart: { findFirst } } }));
vi.mock("@/lib/currentUser", () => ({ getCurrentUser }));

const request = (body: unknown) => new Request("http://localhost/api/astrology", {
  method: "POST",
  body: JSON.stringify(body),
});

describe("/api/astrology", () => {
  beforeEach(() => vi.resetAllMocks());

  it("advertises independent defaults", async () => {
    expect(await GET().json()).toMatchObject({ defaults: { ayanamsa: "lahiri", systems: ["parashari"] } });
  });

  it("rejects invalid settings", async () => {
    const response = await POST(request({ chartId: "chart-1", settings: { ayanamsa: "parashari" } }));
    expect(response.status).toBe(400);
    expect(findFirst).not.toHaveBeenCalled();
  });

  it("requires authentication for saved charts and scopes lookups to the owner", async () => {
    expect((await POST(request({ chartId: "chart-1" }))).status).toBe(401);
    getCurrentUser.mockResolvedValue({ id: "user-1" });
    findFirst.mockResolvedValue(null);
    expect((await POST(request({ chartId: "chart-1" }))).status).toBe(404);
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "chart-1", userId: "user-1" } }));
  });

  it("reopens a chart using saved settings and allows an analysis override", async () => {
    getCurrentUser.mockResolvedValue({ id: "user-1" });
    findFirst.mockResolvedValue({
      name: "Example", date: "1990-04-12", time: "06:45",
      place: "Delhi", latitude: 28.61, longitude: 77.21, timezone: "Asia/Kolkata",
      timeAccuracy: "approximate",
      astrologySettings: JSON.stringify({ ayanamsa: "raman", systems: [] }),
    });
    const input = { chartId: "chart-1", at: "2026-12-09T00:00:00Z" };
    const response = await POST(request(input));
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toMatchObject({
      settings: { ayanamsa: "raman", systems: [] },
      natal: { timeAccuracy: "approximate", utcDate: "1990-04-12T01:15:00.000Z" },
      systems: {},
    });
    const override = await POST(request({ ...input, settings: { ayanamsa: "krishnamurti", systems: [] } }));
    expect(await override.json()).toMatchObject({ settings: { ayanamsa: "krishnamurti" } });
  });
});
