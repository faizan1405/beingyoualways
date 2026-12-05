import { spawn } from "node:child_process";
import { createWriteStream, realpathSync, statSync, unlinkSync } from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import { argValue } from "./prompt.js";

// MySQL credentials are read by the dump tool from an owner-only private config file,
// never passed in process arguments or printed. Run only in a private SSH session.
const output = argValue("output"), defaults = argValue("defaults-file"), url = process.env["DATABASE_URL"];
if (!output || !defaults || !url || !path.isAbsolute(output) || !path.isAbsolute(defaults)) {
  console.error("Usage: npm run db:backup -- --defaults-file /private/mysql.cnf --output /private/backups/store.sql.gz");
  process.exit(1);
}
let opened = false;
try {
  const directory = realpathSync(path.dirname(output));
  const repository = realpathSync(path.resolve(process.cwd(), ".."));
  const media = process.env["MEDIA_ROOT"];
  const inside = (p: string) => directory === p || directory.startsWith(p + path.sep);
  if (inside(repository) || (media && inside(realpathSync(media)))) throw new Error("Private backup path required.");
  if ((statSync(defaults).mode & 0o077) !== 0) throw new Error("MySQL defaults file must be owner-only (chmod 600).");
  const database = decodeURIComponent(new URL(url).pathname.slice(1));
  if (!/^[A-Za-z0-9_-]+$/.test(database)) throw new Error("Invalid database name.");
  const dump = spawn(argValue("dump-tool") ?? "mariadb-dump", [`--defaults-extra-file=${defaults}`, "--single-transaction", "--quick", "--hex-blob", database], { stdio: ["ignore", "pipe", "ignore"] });
  const finished = new Promise<void>((resolve, reject) => { dump.once("error", reject); dump.once("close", (code) => code === 0 ? resolve() : reject(new Error("Database dump failed."))); });
  // Attach a rejection handler immediately while the output stream is being consumed.
  void finished.catch(() => undefined);
  const file = createWriteStream(output, { flags: "wx", mode: 0o600 });
  file.once("open", () => { opened = true; });
  try { await pipeline(dump.stdout, createGzip(), file); await finished; }
  catch (error) { dump.kill(); throw error; }
  console.log("Private compressed database backup completed. Verify restoration on a separate database before relying on it.");
} catch {
  if (opened) unlinkSync(output);
  console.error("Backup failed; incomplete output removed. Check private paths, tool availability and database access. No credentials were logged.");
  process.exitCode = 1;
}