// Run privately on Hostinger, never during an unattended deployment with captured logs.
import { randomBytes } from "node:crypto";
import { closeSync, existsSync, openSync, realpathSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createPrisma } from "../src/db.js";
import { OWNER_EMAIL, ensureOwner } from "../src/services/ownerSetup.js";
import { argValue } from "./prompt.js";

const url = process.env["DATABASE_URL"];
const output = argValue("credential-file");
if (!url || !output || !path.isAbsolute(output)) {
  console.error("Usage: npm run owner:setup -- --credential-file /private-directory/initial-owner.json");
  process.exit(1);
}
const prisma = createPrisma(url);
let fd: number | undefined;
let created = false;
try {
  const existing = await prisma.user.findUnique({ where: { email: OWNER_EMAIL } });
  if (existing) {
    await ensureOwner(prisma, "unused-existing-owner");
    console.log("Owner already exists; account and password unchanged. Use the private recovery command if needed.");
  } else {
    const directory = realpathSync(path.dirname(output));
    const repository = realpathSync(path.resolve(process.cwd(), ".."));
    const media = process.env["MEDIA_ROOT"];
    const inside = (parent: string) => directory === parent || directory.startsWith(parent + path.sep);
    if (inside(repository) || (media && existsSync(media) && inside(realpathSync(media)))) throw new Error("Credential file must be outside the repository and all served media directories.");
    fd = openSync(output, "wx", 0o600);
    const password = randomBytes(36).toString("base64url") + "!aA7";
    // The private file is written before the database commit, so a disk failure cannot lose the only copy.
    writeFileSync(fd, JSON.stringify({ email: OWNER_EMAIL, password, instruction: "Change this password at Admin → Settings after first sign-in; delete this file after secure retrieval." }) + "\n");
    const result = await ensureOwner(prisma, password);
    created = result.created;
    if (!created) throw new Error("Owner was created concurrently; this credential file does not apply.");
    console.log("Owner created. Initial credentials saved privately with owner-only file permissions; no password was printed. Retrieve over SSH/SFTP, change it, then delete the file.");
  }
} catch {
  console.error("Owner setup did not complete. Check database/roles, private directory and existing account; no credentials were logged.");
  process.exitCode = 1;
} finally {
  if (fd !== undefined) {
    closeSync(fd);
    if (!created) unlinkSync(output);
  }
  await prisma.$disconnect();
}