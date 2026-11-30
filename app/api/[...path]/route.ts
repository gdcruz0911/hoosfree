import { env } from "cloudflare:workers";
import { easternWindow } from "@/lib/eastern-time";
import { and, eq, sql } from "drizzle-orm";
import { z, ZodError } from "zod";
import { getDb } from "@/db";
import { events, responses, parseLimits } from "@/db/schema";
import {
  configSchema,
  interpretationInstructions,
  outputFormat,
  validateInterpretation,
} from "@/lib/availability";
import {
  slotCount,
  datesFor,
  type EventConfig,
  type Level,
} from "@/lib/schedule";

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
const token = () => crypto.randomUUID() + crypto.randomUUID();
const hash = async (value: string) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  )
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });

async function handle(request: Request) {
  const url = new URL(request.url),
    path = url.pathname.split("/").filter(Boolean).slice(1),
    db = getDb();
  if (
    request.method !== "GET" &&
    request.headers.get("origin") &&
    request.headers.get("origin") !== url.origin
  )
    throw new HttpError(403, "Open this event directly to make changes.");
  let body: unknown = null;
  if (request.method !== "GET") {
    const raw = await request.text();
    if (raw.length > 16000)
      throw new HttpError(413, "That response is too long.");
    body = JSON.parse(raw);
  }
  if (path.length === 1 && path[0] === "events" && request.method === "POST") {
    const input = z
      .object({ config: configSchema, example: z.boolean().optional() })
      .parse(body);
    const id = crypto.randomUUID(),
      organizerToken = token();
    await db.insert(events).values({
      id,
      config: input.config,
      organizerHash: await hash(organizerToken),
      createdAt: Date.now(),
    });
    if (input.example) {
      const names = ["Alex", "Jordan", "Maya", "Sam", "Riley", "Taylor"];
      await db.insert(responses).values(
        await Promise.all(
          names.map(async (name, p) => ({
            id: crypto.randomUUID(),
            eventId: id,
            name,
            starred: p === 0 || p === 2,
            editHash: await hash(token()),
            updatedAt: Date.now(),
            slots: datesFor(input.config).flatMap((_, d) =>
              Array.from(
                {
                  length:
                    (input.config.endMinute - input.config.startMinute) / 30,
                },
                (_, t) => {
                  const minute = input.config.startMinute + t * 30;
                  if (d === 3 && minute >= 19 * 60 && minute < 21 * 60)
                    return p === 1 ? 1 : 2;
                  if (d === 1 && p === 0) return 0;
                  if (minute < (p % 3 === 0 ? 18 : 19) * 60) return 0;
                  return (p + d) % 5 === 0 ? 1 : (p + d + t) % 11 === 0 ? 0 : 2;
                },
              ),
            ) as Level[],
          })),
        ),
      );
    }
    return reply({ id, organizerToken }, 201);
  }
  const id = path[1];
  if (path[0] !== "events" || !id)
    throw new HttpError(404, "This page could not be found.");
  const event = await db.select().from(events).where(eq(events.id, id)).get();
  if (!event)
    throw new HttpError(
      404,
      "This event could not be found. Check the link with its organizer.",
    );
  const config = event.config as EventConfig;
  const admin = request.headers.get("x-organizer-token");
  const isOrganizer = !!admin && (await hash(admin)) === event.organizerHash;
  if (path.length === 2 && request.method === "GET") {
    const list = await db
      .select()
      .from(responses)
      .where(eq(responses.eventId, id));
    const edit = request.headers.get("x-edit-token"),
      editHash = edit ? await hash(edit) : null;
    return reply({
      id,
      config,
      organizer: isOrganizer,
      aiReady: !!env.OPENAI_API_KEY,
      mine: list.find((p) => p.editHash === editHash)?.id ?? null,
      people: list.map((p) => ({
        id: p.id,
        name: p.name,
        slots: p.slots,
        starred: p.starred,
      })),
    });
  }
  if (path[2] === "parse" && request.method === "POST") {
    const { text } = z
      .object({ text: z.string().trim().min(1).max(2000) })
      .parse(body);
    if (!env.OPENAI_API_KEY)
      throw new HttpError(
        503,
        "AI parsing is not connected yet. You can still fill in the grid by tapping its slots.",
      );
    const key = `${id}:${Math.floor(Date.now() / 600000)}`;
    const limit = await db
      .insert(parseLimits)
      .values({ key, count: 1 })
      .onConflictDoUpdate({
        target: parseLimits.key,
        set: { count: sql`${parseLimits.count} + 1` },
      })
      .returning()
      .get();
    if (limit.count > 60)
      throw new HttpError(
        429,
        "This event has had lots of AI requests. Try again in 10 minutes, or tap the grid.",
      );
    const result = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      signal: AbortSignal.timeout(45000),
      headers: {
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        store: false,
        instructions: interpretationInstructions(config),
        input: text,
        text: { format: outputFormat },
        max_output_tokens: 7000,
      }),
    });
    if (!result.ok)
      throw new HttpError(
        502,
        "The AI service could not read your schedule. Try again or use the grid.",
      );
    const output = (await result.json()) as {
      status: string;
      output: { type: string; content?: { type: string; text?: string }[] }[];
    };
    if (output.status !== "completed")
      throw new HttpError(
        502,
        "The AI could not finish the grid. Try a shorter description.",
      );
    const value = output.output
      .flatMap((item) => item.content ?? [])
      .find((item) => item.type === "output_text")?.text;
    if (!value)
      throw new HttpError(422, "Describe when you are free, then try again.");
    return reply(validateInterpretation(JSON.parse(value), config));
  }
  if (
    path[2] === "responses" &&
    path.length === 3 &&
    request.method === "POST"
  ) {
    const input = z
      .object({
        name: z.string().trim().min(1).max(40),
        slots: z
          .array(z.union([z.literal(0), z.literal(1), z.literal(2)]))
          .length(slotCount(config)),
        editToken: z.string().min(64).max(100),
      })
      .parse(body);
    const days = datesFor(config);
    const perDay = (config.endMinute - config.startMinute) / 30;
    if (
      input.slots.some((level, index) => {
        const start = config.startMinute + (index % perDay) * 30;
        return (
          level !== 0 &&
          !easternWindow(days[Math.floor(index / perDay)], start, start + 30)
        );
      })
    )
      throw new HttpError(
        400,
        "Skipped or repeated Eastern times cannot be marked available. Check the clock-change slots in your grid.",
      );
    const editHash = await hash(input.editToken);
    const existing = await db
      .select()
      .from(responses)
      .where(and(eq(responses.eventId, id), eq(responses.editHash, editHash)))
      .get();
    if (existing)
      await db
        .update(responses)
        .set({ name: input.name, slots: input.slots, updatedAt: Date.now() })
        .where(eq(responses.id, existing.id));
    else {
      const count = await db
        .select({ count: sql<number>`count(*)` })
        .from(responses)
        .where(eq(responses.eventId, id))
        .get();
      if ((count?.count ?? 0) >= 100)
        throw new HttpError(
          409,
          "This prototype supports up to 100 responses per event.",
        );
      await db
        .insert(responses)
        .values({
          id: crypto.randomUUID(),
          eventId: id,
          name: input.name,
          slots: input.slots,
          editHash,
          updatedAt: Date.now(),
        })
        .onConflictDoUpdate({
          target: [responses.eventId, responses.editHash],
          set: { name: input.name, slots: input.slots, updatedAt: Date.now() },
        });
    }
    return reply({ saved: true });
  }
  if (
    path[2] === "responses" &&
    path[3] &&
    path[4] === "star" &&
    request.method === "POST"
  ) {
    if (!isOrganizer)
      throw new HttpError(
        403,
        "Only the organizer can change must-haves. Open your private organizer link.",
      );
    const { starred } = z.object({ starred: z.boolean() }).parse(body);
    const updated = await db
      .update(responses)
      .set({ starred })
      .where(and(eq(responses.id, path[3]), eq(responses.eventId, id)))
      .returning({ id: responses.id });
    if (!updated.length)
      throw new HttpError(404, "That response no longer exists.");
    return reply({ saved: true });
  }
  throw new HttpError(404, "This action could not be found.");
}
async function boundary(request: Request) {
  try {
    return await handle(request);
  } catch (error) {
    if (error instanceof HttpError)
      return reply({ error: error.message }, error.status);
    if (error instanceof ZodError)
      return reply({ error: error.issues[0].message }, 400);
    if (error instanceof SyntaxError)
      return reply(
        { error: "That request could not be read. Please try again." },
        400,
      );
    console.error(
      "Scheduler request failed",
      error instanceof Error ? error.message : "Unknown error",
    );
    return reply(
      {
        error:
          "Something went wrong. Your saved response is unchanged. Please try again.",
      },
      500,
    );
  }
}
export const GET = boundary;
export const POST = boundary;
