import { createPrisma } from "../src/db.js";
import { auditProductionData } from "../src/services/productionAudit.js";
const url = process.env["DATABASE_URL"];
if (!url) { console.error("DATABASE_URL is required."); process.exit(1); }
const prisma = createPrisma(url);
try { console.log(JSON.stringify(await auditProductionData(prisma), null, 2)); }
catch { console.error("Could not audit production data; no changes were made."); process.exitCode = 1; }
finally { await prisma.$disconnect(); }