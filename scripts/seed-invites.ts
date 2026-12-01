import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { z } from "zod";

const DEFAULT_TESTERS_PATH = path.resolve(
  process.cwd(),
  "scripts/testers.local.json",
);
const OUTPUT_CSV_PATH = path.resolve(
  process.cwd(),
  "scripts/generated-invites.local.csv",
);

const testerEntrySchema = z.object({
  name: z.string().trim().min(1, "Tester name is required."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Tester email must be a valid email address.")),
});

const testersFileSchema = z
  .array(testerEntrySchema)
  .min(1, "Tester list must contain at least one entry.");

function generateInviteCode(): string {
  const raw = randomBytes(10).toString("hex").toUpperCase();
  const groups = raw.match(/.{1,4}/g);
  if (!groups) {
    throw new Error("Failed to format generated invite code.");
  }
  return groups.join("-");
}

function hashNormalizedCode(code: string): string {
  const normalized = code.trim().toUpperCase();
  return createHash("sha256").update(normalized).digest("hex");
}

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error(
      "DATABASE_URL is not set. Configure .env before running seed:invites.",
    );
    process.exitCode = 1;
    return;
  }

  const inputArg = process.argv[2];
  const testersPath = inputArg
    ? path.resolve(process.cwd(), inputArg)
    : DEFAULT_TESTERS_PATH;

  if (!existsSync(testersPath)) {
    console.error(
      `Tester list not found at ${path.relative(process.cwd(), testersPath)}. Copy scripts/testers.example.json to scripts/testers.local.json (or pass a JSON file path) and try again.`,
    );
    process.exitCode = 1;
    return;
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(readFileSync(testersPath, "utf8"));
  } catch {
    console.error("Failed to parse tester list JSON file.");
    process.exitCode = 1;
    return;
  }

  const parsedTesters = testersFileSchema.safeParse(parsedJson);
  if (!parsedTesters.success) {
    const issue = parsedTesters.error.issues[0];
    console.error(`Invalid tester list: ${issue?.message ?? "schema error"}`);
    process.exitCode = 1;
    return;
  }

  const sql = neon(databaseUrl);
  const generatedRows: Array<{
    name: string;
    email: string;
    plainCode: string;
  }> = [];

  for (const tester of parsedTesters.data) {
    const plainCode = generateInviteCode();
    const codeHash = hashNormalizedCode(plainCode);

    await sql`
      INSERT INTO invite_codes (code, tester_name, tester_email)
      VALUES (${codeHash}, ${tester.name}, ${tester.email})
    `;

    generatedRows.push({
      name: tester.name,
      email: tester.email,
      plainCode,
    });
  }

  const csvLines = [
    "tester_name,tester_email,invite_code",
    ...generatedRows.map((row) =>
      [
        escapeCsvField(row.name),
        escapeCsvField(row.email),
        escapeCsvField(row.plainCode),
      ].join(","),
    ),
  ];

  writeFileSync(OUTPUT_CSV_PATH, `${csvLines.join("\n")}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });

  // Never print invite codes to stdout/stderr; only report count and local file path.
  console.log(
    `Seeded ${generatedRows.length} invite code(s). Plaintext codes were written once to ${path.relative(process.cwd(), OUTPUT_CSV_PATH)} (git-ignored).`,
  );
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unexpected error during seeding.";
  console.error(`seed:invites failed: ${message}`);
  process.exitCode = 1;
});
