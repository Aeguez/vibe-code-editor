import { auth } from "@/auth";
import { MongoClient } from "mongodb";

type Feature = "chat" | "completion";
type Message = { role: "user" | "assistant"; content: string };
type Prompt = { instructions: string; input: Message[] };

const model = "gpt-5.4-mini";
const dailyBudget = 1_000_000;
const totalBudget = 4_500_000;
const limits = {
  chat: { daily: 10, output: 3000 },
  completion: { daily: 20, output: 384 },
};
const pool = globalThis as typeof globalThis & { demoMongo?: MongoClient };

// All amounts are microdollars. Charge uncached rates even for cache hits.
function cost(input: number, output: number) {
  return Math.ceil(input * 0.75 + output * 4.5);
}

async function reserve(user: string, feature: Feature, amount: number) {
  const client = (pool.demoMongo ??= new MongoClient(
    process.env.DATABASE_URL!,
    {
      maxPoolSize: 4,
      serverSelectionTimeoutMS: 5000,
    },
  ));
  const ledger = client
    .db()
    .collection<{ _id: string; total: number }>("ai_demo_budget");
  const day = new Date().toISOString().slice(0, 10);
  const daily = "cost_" + day;
  const count = [feature, day, Buffer.from(user).toString("base64url")].join(
    "_",
  );
  const id = { _id: "linkedin-v1" };
  await ledger.updateOne(id, { $setOnInsert: { total: 0 } }, { upsert: true });

  // Check all three limits and reserve before sending, even across instances.
  const result = await ledger.updateOne(
    {
      ...id,
      total: { $lte: totalBudget - amount },
      [daily]: { $not: { $gt: dailyBudget - amount } },
      [count]: { $not: { $gte: limits[feature].daily } },
    },
    { $inc: { total: amount, [daily]: amount, [count]: 1 } },
  );
  if (!result.matchedCount) {
    const usage = await ledger.findOne<Record<string, number>>(id, {
      projection: { _id: 0, total: 1, [daily]: 1, [count]: 1 },
    });
    if ((usage?.total ?? 0) + amount > totalBudget)
      return failure(
        429,
        "The remaining demo budget cannot cover this request.",
      );
    if ((usage?.[daily] ?? 0) + amount > dailyBudget)
      return failure(
        429,
        "The daily demo budget cannot cover this request. It resets at midnight UTC.",
      );
    if ((usage?.[count] ?? 0) >= limits[feature].daily) {
      const label = feature === "chat" ? "chat requests" : "code completions";
      return failure(
        429,
        `You've used all ${limits[feature].daily} daily ${label}. Your allowance resets at midnight UTC.`,
      );
    }
    return failure(429, "The demo was busy. Please try again.");
  }

  return async (actual: number) => {
    const delta = actual - amount;
    await ledger.updateOne(id, { $inc: { total: delta, [daily]: delta } });
  };
}

function failure(status: number, error: string) {
  return Response.json({ error }, { status });
}

export async function runAI(
  req: Request,
  feature: Feature,
  parse: (body: unknown) => Prompt | null,
) {
  const session = await auth();
  if (!session?.user?.id) return failure(401, "Sign in to use AI.");
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return failure(503, "AI is not configured yet.");

  const prompt = parse(await req.json().catch(() => null));
  if (!prompt)
    return failure(400, "Check your input or try a shorter message.");

  const max = limits[feature].output;
  // UTF-8 bytes bound text tokens conservatively. Allow extra message framing.
  const bytes = Buffer.byteLength(JSON.stringify(prompt));
  if (bytes > 32000)
    return failure(413, "Please shorten the code or start a new chat.");
  try {
    const settle = await reserve(
      session.user.id,
      feature,
      cost(bytes + 1024, max),
    );
    if (settle instanceof Response) return settle;

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...prompt,
        model,
        max_output_tokens: max,
        store: false,
        reasoning: { effort: "none" },
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (!response.ok) {
      console.warn(
        "OpenAI request failed",
        response.status,
        response.headers.get("x-request-id"),
      );
      if ([400, 401, 403, 404, 429].includes(response.status)) await settle(0);
      return failure(
        503,
        "AI is unavailable right now. Please try again later.",
      );
    }

    const data = await response.json();
    const usage = data.usage;
    if (
      Number.isSafeInteger(usage?.input_tokens) &&
      Number.isSafeInteger(usage?.output_tokens)
    ) {
      await settle(cost(usage.input_tokens, usage.output_tokens));
    }
    const text = data.output
      ?.flatMap((item: { content?: unknown[] }) => item.content ?? [])
      .filter((part: { type: string }) => part.type === "output_text")
      .map((part: { text: string }) => part.text)
      .join("");
    const hitLimit =
      data.status === "incomplete" &&
      data.incomplete_details?.reason === "max_output_tokens";
    const partial = feature === "chat" && hitLimit;
    if (!text?.trim() || (data.status !== "completed" && !partial)) {
      return failure(
        502,
        hitLimit
          ? "The reply reached its length limit. Ask for one file at a time."
          : "AI returned no usable response. Please try again.",
      );
    }
    return Response.json(
      feature === "chat"
        ? {
            response: text,
            partial,
            model,
            tokens: usage?.total_tokens,
            timestamp: new Date().toISOString(),
          }
        : {
            suggestion: text.replace(
              /^\x60{3}[^\n]*\n([\s\S]*?)\n\x60{3}\s*$/,
              "$1",
            ),
          },
    );
  } catch {
    // Keep the reservation when billing is uncertain, including timeouts.
    console.error("AI request or budget update failed");
    return failure(
      503,
      "AI is temporarily unavailable. Please try again later.",
    );
  }
}
