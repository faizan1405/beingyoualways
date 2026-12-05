# Production deployment — Being You – Always

**Status: PARTIAL. No deployment authorized or performed.** This guide supplements `server/README.md` and `docs/hostinger-staging.md`; its disabled-service and owner instructions supersede older setup examples.

## Before setup

1. Use Hostinger Node.js hosting with Node 22, MySQL/MariaDB and SSH. Create separate staging and production databases and media folders outside the GitHub deployment folder.
2. Attach the website and API domains in hPanel; enable SSL. Set the exact HTTPS website origin in `PUBLIC_SITE_URL` and `CORS_ORIGINS`. Never change DNS until authorization and staging sign-off.
3. Enter private values in hPanel only. Use `server/.env.example` for names, not credentials. Do not commit private configuration. Leave all four `*_ENABLED=false`; `MAIL_TRANSPORT=outbox` until approved tests. The templates now start without half-configured Google/Meta examples.
4. Resolve the dependency-audit findings before launch: server audit reports 6 high production dependency findings (including Prisma's CLI dependencies, Sharp and Zod); full development audit reports 9 including test tooling. Do not apply forced major updates without regression checks.

## First installation

Backend app root is `server/`, installation `npm ci`, build `npm run build`, startup `npm start`. Run privately via SSH:

```bash
npm ci
npm run build
npm run db:migrate
npm run db:seed:prod
mkdir -p ~/bya-private ~/bya-backups
chmod 700 ~/bya-private ~/bya-backups
npm run owner:setup -- --credential-file "$HOME/bya-private/initial-owner.json"
npm run production:audit
```

The owner is `admin@beingyoualways.com`, Owner role. The initial password is generated on the server, Argon2id-hashed in MySQL, and saved only in the requested 0600 private file. Retrieve privately over SSH/SFTP, sign in, change it in Admin → Settings, then delete that private file. Never paste it in chat or deployment logs. Running setup again does not reset credentials or duplicate the owner. Existing inactive/non-owner rows are refused rather than elevated.

Recovery is the existing private `npm run admin:reset-password -- --email admin@beingyoualways.com` hidden-input command; it revokes sessions. Emailed **admin** recovery is not implemented. Shopper email recovery already exists but SMTP delivery remains disabled until verified.

Frontend: install from `bun.lock` with `bun install --frozen-lockfile`; set `VITE_API_BASE_URL=https://api.your-domain` and `VITE_SITE_ENV=production`; Hostinger's Node deployment needs `NITRO_PRESET=node-server` for the existing Nitro build and starts the generated `.output/server/index.mjs`. Configure this in the hosting build settings, never replace the framework. The new frontend production build was **not independently run this task**; automatic preview compilation passed. Fresh Hostinger install/start remains NOT TESTED.

## Approved campaign portability

Before Hostinger launch, import the seven approved campaign files through the normal permission-checked media API:

```bash
npm run media:import-campaigns -- --api-origin https://api.your-domain --credential-file "$HOME/bya-private/initial-owner.json"
```

After changing the password, omit `--credential-file` and enter the new password at the hidden prompt. Successful files are recorded in MySQL as the import proceeds; reruns reuse them, preserve custom CMS URLs and update the site content with permanent media URLs. Both desktop and portrait creatives are retained. Original customer videos/photos remain bundled genuine assets; their publication flags are now editable in MySQL through Customer Stories.

## Production data and business setup

- Fresh seed creates genuine catalogue and hidden drafts, **no orders/customers/payments/reviews/campaigns**; inventory starts uncounted (`null`). Enter actual inventory, shipping/COD amounts and delivery estimate in admin. Do not copy staging/test records.
- `production:audit` is read-only. It reports marked test rows and counts; it does not infer whether unknown rows are fake. Existing production cleanup is pending access, backup and owner classification/authorization. Never truncate tables or blanket-delete customers/reviews.
- Four combos stay unpublished without confirmed prices/photos; two skincare sets also need the Night Serum identity. Component mapping and stock deduction are implemented, as are included-item values on the product page. No substitute serum or prices invented.
- Historical rating import requires an average, genuine count, evidence and UTC cutoff. It replaces one snapshot per product; only newer verified/consented/published reviews are added. Never import design/test counts.
- Enable the online policy in Settings for the approved 5% offer; the strip follows that configuration and hides on failed reads or disabled policy. COD never gets the discount. Razorpay remains unavailable until separately enabled.

## Backups, restoration, jobs and health

Create a private `mysql.cnf` containing `[client]` and database host/user/password/port; `chmod 600`. Do not store it in Git or media. Run:

```bash
npm run db:backup -- --defaults-file "$HOME/bya-private/mysql.cnf" --output "$HOME/bya-backups/store-$(date +%F-%H%M%S).sql.gz"
tar -czf "$HOME/bya-backups/media-$(date +%F-%H%M%S).tar.gz" -C "$HOME" bya-media
```

Use `--dump-tool mysqldump` if Hostinger provides that rather than `mariadb-dump`. Keep backups access-restricted/off-host and pair database with media. Restore into a **new isolated database** with `gzip -dc BACKUP | mariadb --defaults-extra-file=PRIVATE_CONFIG RESTORE_DB`; verify counts, credentials and media before recovery use. A local MySQL backup/restore was exercised this task; Hostinger restoration remains NOT TESTED.

Schedule the backup command nightly through hPanel cron with a dated output name; protect log files and set retention according to the client's policy (not supplied). Do not schedule the payment/WhatsApp workers again: the API already sweeps payments every five minutes and uses leased MySQL-backed WhatsApp jobs. Keep one supervised API process; hPanel restarts failures.

Check `/api/health` (database readiness), `/api/health/live` (process), and `npm run deploy:check -- --api-url https://api.your-domain`. The gate now checks permanent owner and explicitly marked test data. Provider checks require separate authorized configuration. Monitor failed health probes, payment reconciliation, queue/API errors and admin activity.

## Redeployment and rollback

Back up before migrations. Use `npm ci`, `npm run build`, `npm run db:migrate`; never `migrate reset`, `db push` or dev migrations in production. Seed is idempotent and preserves edited products/categories and existing accounts/orders. No automatic seed/reset on startup.

Rollback code by deploying a previously approved release through hPanel/GitHub. Database rollback is not a migration reset: stop writes, restore the paired pre-deploy backup to a new database, preserve/reconcile newer genuine orders, select compatible code and run health/preflight checks before reopening. Do not change branches or history as part of this preparation task.

## Required launch checks still outstanding

Latest logo file (header/footer/admin/email/favicon), approved combo identities/prices/photos, real inventory/shipping/COD inputs, dependency remediation, production frontend install/build/start, Hostinger HTTPS/cookie/media persistence, real Google sign-in, Razorpay payment/refund/webhooks, WhatsApp send/receive, SMTP acceptance, Safari/iOS playback, and complete fresh-browser production walkthrough. Automated refund initiation is not implemented; current refunds use the Razorpay dashboard and verified webhook handling. **Do not label the store production-ready until these checks pass.**