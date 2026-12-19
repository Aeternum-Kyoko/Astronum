"use server";
import { cookies } from "next/headers";
import { birthInputSchema } from "./birthSchema";
import type { BirthParams } from "./birthParams";

export async function storeToolEntry(path: string, input: BirthParams) {
  if (
    ![
      "/rudraksha",
      "/hi/rudraksha",
      "/varshphal",
      "/sade-sati",
      "/nakshatra-finder",
      "/horoscope/personal",
    ].includes(path)
  )
    throw Error("Invalid tool");
  const birth = birthInputSchema.parse(input);
  const id = crypto.randomUUID();
  const jar = await cookies();
  // Scope temporary details to this tool. The URL alone cannot open a reading.
  const entries = jar.getAll().filter((c) => c.name.startsWith("astro-tool-"));
  for (const old of entries.slice(0, Math.max(0, entries.length - 2)))
    jar.set(old.name, "", { path, maxAge: 0 });
  jar.set(
    "astro-tool-" + id,
    Buffer.from(JSON.stringify(birth)).toString("base64url"),
    {
      path,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 1800,
    },
  );
  return id;
}
