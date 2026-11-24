# Backlog

Open work nobody is about to do, by area and in no order, with what it takes to pick it up. A milestone of [ROADMAP.md](ROADMAP.md) is drawn from here; an item leaves when it is done (the story goes to [CYCLES.md](CYCLES.md)) or dropped (the reason, if it binds the future, goes to [DECISIONS.md](DECISIONS.md)). Most of it waits for what the pilot shows.

## Data path

- **Cold reads and small files on a fast line**: on the first instance (ARCHITECTURE, Measured performance, 18/10/2026) cold reads are a quarter of a 1.3 Gbps line, probably the 4 MB readahead against 20 ms to S3, and each small file costs about 200 ms to write. Neither blocks the pilot; the data-path spike's choices are in DECISIONS #15.
- **Fast failure when a file cannot be read**: with the network down, a read of blocks not in cache waits for JuiceFS's retries and for the Mac's SMB timeout, which Floppy raised to 600 s. It should fail at once, the way JuiceMount refuses reads of files not kept offline in 4-67 ms from a local index. It needs to know, per path, what is in the cache: `floppy cached` (DECISIONS #33) answers that for a folder through JuiceFS's `warmup --check`, in about a second for thousands of blocks, which is not yet the index a read could consult.
- **Keep on this Mac**: only if, in the pilot, a project prepared with "Make available" turns slow again. The cache drops blocks only when it is full or after 30 days (`CACHE_EXPIRE`), and whether a team fills it is not known yet; LucidLink and Dropbox let a folder be kept on the Mac. It needs the same per-path record of the cache as fast failure.

## JuiceFS

- **Keeping the patches alive**: JuiceFS stays pinned (v1.4.1) and moves only when a release brings something we need (a security or bug fix, performance), not with every Floppy release. The patches (0001 metadata replica, 0002 whole-block reads, 0003 keys from the environment) move from the files in `spike/juicefs-replica/` to a branch of a fork (`essedev/juicefs`), one commit per change, so an update is a rebase. A scheduled GitHub Actions job applies them to each new JuiceFS release and runs the Go tests, so a break shows up before we need the update. An update ships only after the Go tests, JuiceFS's own Redis metadata tests and the acceptance suite pass, and after a run with mixed versions (some Macs on the old JuiceFS, some on the new, one Valkey); if mixed versions do not hold, the control plane enforces a minimum version. Checked on 17/10/2026: no JuiceFS release after v1.4.1 yet; against `main` (212 commits later) 25 of the patch's 27 hunks in `redis.go` apply, and `doCleanStaleSession` and `doRemoveXattr` conflict. The steps of an update are in ARCHITECTURE, macOS package.
- **The patch upstream**: propose the read replica and the optimistic transactions to JuiceFS, so the fork does not have to live forever.

## Control plane

- **Backups outside Dokploy**: a nightly `juicefs dump` and `pg_dump` by the control plane, with the last success in the admin web. Before a team keeps its only copy there, the nightly copy of the bucket to a second provider (the first instance's disk is on a bucket with Object Lock, which covers a misused key but not the provider account).
- **Managed mode beyond Garage**: the OVH, AWS and MinIO adapters, and cleanup of provider keys orphaned by a failed commit.
- **The hosted service**: a shared store for rate limits.
- **The disk in the web**: browsing a disk, its trash and its activity from the web, for whoever has access to that disk (restoring with write access), so a deletion can be fixed away from the Mac. Listing folders, the trash and restores touch only the metadata, which the meta service already holds; the activity reaches the control plane anyway (DECISIONS #27). Previews and downloads cost more: JuiceFS keeps files as blocks, so a file must be put back together on the server (a JuiceFS mount or its WebDAV or S3 gateway) and its bytes pass through it. To decide after the pilot.

## App

- **Finder Quick Actions**: "Make available" and "Free up space" on a file or folder in the Finder, for now `floppy warmup` and `floppy free`, the app's panel and `floppy-mac`.
- **Only the cask**: drop "Later" in the first run, and retire the tester zip and its docs once nobody installs from it; the first instance's team already installs from the cask.

## Docs

- **The team architecture in ARCHITECTURE.md**: the rest of [architecture.html](architecture.html) (flows, app states, failure modes, the three ways to run it); architecture.html itself still draws the key scopes of DECISIONS #22 instead of #24.

## Alongside

- **Name**: Floppy is chosen and the repository renamed (DECISIONS #14); the old `essedev/fluix` address redirects. Left: the Italian marks from the 1990s on UIBM (FLOPPYNEWS in classes 9 and 42 first; no live FLOPPY mark for software in the EU). Domains are set aside for now.
- **Site**: online at `floppy.esse.dev` (DECISIONS #13). Left for when the hosted cloud exists: a domain of its own and the header's sign-in link to the hosted web (`brand.dashboard`, `app.` on the domain). The teaser's music, chosen among the sketches in `promo/music/`.
- **Comparison with SpaceFS**: their 7-day trial on the same project as the pilot.
- **At the end of the tests**: revoke the test S3 key and empty the test bucket.
