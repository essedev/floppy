/** Wire types, mirrored from src-tauri/src/core.rs and engine.rs. */

/** The disk as the app shows it. */
export type DiskState =
  | "not_installed"
  | "needs_setup"
  | "off"
  | "starting"
  | "stopping"
  | "connected"
  | "unreachable"
  /** Team version, ready, with no disk to mount (not signed in, none given, all turned off). */
  | "no_disks";

/** Why the disk is unreachable. */
export type Problem =
  | "vm_stopped"
  | "vm_broken"
  | "drive_down"
  | "not_mounted"
  | "not_responding"
  | "engine";

/** What the app has running: one job at a time; `install` runs the bundled install.sh, `restart` stop then start. */
export type JobKind = "install" | "setup" | "start" | "stop" | "restart" | "warmup" | "free";

/** Read-only or read-write, per person and disk. */
export type Access = "read" | "write";

/** A team disk's mount in the VM (engine.rs, `RunState`). */
export type RunState = "mounted" | "starting" | "failed" | "stopped" | "disabled" | "other";

/** One team disk: the person's choice from disks.json, the rest from the engine (core.rs, `DiskView`). */
export interface DiskView {
  id: string;
  folder: string;
  /** Its folder in the Finder, while mounted. */
  path: string | null;
  access: Access;
  enabled: boolean;
  /** null before the engine has reported the disk. */
  state: RunState | null;
  mounted_access: Access | null;
  pending: "remount" | "remove" | "other" | null;
  cache_used_mb: number | null;
  cache_size_mb: number | null;
  /** What the disk holds for the whole team; null when not mounted. */
  size_mb: number | null;
  replica: "up" | "syncing" | "down" | "stopped" | "other" | null;
  meta_mode: "replica" | "master" | "offline" | "unknown" | "other" | null;
  online: boolean | null;
  /** The replica's lag, an upper bound; null when not mounted. */
  lag_ms: number | null;
  /** false: no longer given to this person, removed once nothing on it is open. */
  listed: boolean;
}

/** A disk the Mac may see but cannot mount. */
export interface RejectedDisk {
  id: string;
  name: string;
  reason: "name" | "duplicate_name" | "address" | "id";
}

/** The team's disks (core.rs, `TeamView`). */
export interface TeamView {
  disks: DiskView[];
  rejected: RejectedDisk[];
  /** `floppy disks apply` (or clear) is running. */
  applying: boolean;
  error: string | null;
  /** Floppy has to restart: more memory for the disks, or the space chosen
   *  for copies is bigger than what the disk runs with. */
  restart_needed: boolean;
  restart_reason: "memory" | "space" | null;
  /** The account has disks but this Mac runs the single-user volume. */
  refused_single: boolean;
  /** Disks in use that have stayed failed for a while: the faceplate shows a problem. */
  failing: number;
}

/** Space on this Mac and in the cache, in MB, with the command's reserve. */
export interface Space {
  cache_used_mb: number | null;
  cache_limit_mb: number | null;
  mac_free_mb: number | null;
  reserve_mb: number;
  low: boolean;
  /** Team: the space for copies chosen (Floppy's pick until changed), the
   *  most that may be chosen, and what the mounts get now. */
  chosen_mb: number | null;
  choice_max_mb: number | null;
  target_mb: number | null;
  /** The chosen space waits for a restart of Floppy. */
  waits_restart: boolean;
}

/** The running job. */
export interface JobInfo {
  kind: JobKind;
  path: string | null;
  name: string | null;
  started_ms: number;
}

/** A job that ended with an error, until dismissed. */
export interface JobError {
  kind: JobKind;
  name: string | null;
  message: string;
}

/** Everything the panel, the windows and the menu bar icon show. */
export interface DiskStatus {
  state: DiskState;
  problem: Problem | null;
  mount_point: string | null;
  wrong_mount_point: boolean;
  space: Space | null;
  job: JobInfo | null;
  last_error: JobError | null;
  engine_error: string | null;
  next_check_s: number;
  checked_ms: number;
  engine_path: string;
  /** What this Mac needs from the engine in the app (`installer.rs`), if anything. */
  install: "fresh" | "update" | null;
  /** The app carries an engine: a missing command can be installed. */
  bundled: boolean;
  /** The install this Mac runs, once the engine has answered. */
  mode: "single" | "team" | null;
  /** The team's disks, in the team version or when the account has some. */
  team: TeamView | null;
}

/** Where the install and `floppy setup` are: step 0 copy, 1 virtual disk, 2 start, 3 connect, 4 done. */
export interface SetupProgress {
  running: boolean;
  step: number;
  done: boolean;
  error: { kind: "space" | "other"; message: string } | null;
}

/** A folder at the top of the disk. */
export interface Folder {
  name: string;
  path: string;
}

/** How much of a file or folder is on this Mac (engine.rs, `Cached`), in bytes. */
export interface Cached {
  /** The path asked, on the Mac. */
  key: string;
  files: number | null;
  cached: number | null;
  size: number | null;
  error: string | null;
}

/** Facts about this app and this Mac. */
export interface AppInfo {
  version: string;
  engine_path: string;
  /** The Mac's name in Sharing settings: the default device name. */
  computer_name: string | null;
}

/** Why a waiting sign-in can no longer complete. */
export type EndReason = "expired" | "locked" | "elsewhere";

/** Where the sign-in is (src-tauri/src/account/mod.rs, `Phase`). */
export type AuthPhase =
  | { phase: "signed_out"; notice: OutNotice | null }
  | { phase: "code_sent"; email: string; device_name: string; expires_at: string; resend_at: string }
  | { phase: "ended"; reason: EndReason; email: string; device_name: string }
  | { phase: "registering"; email: string; device_name: string }
  | { phase: "signed_in"; email: string; device_name: string; organization: string | null; user_name: string | null };

/** Why the app is signed out: revoked, by the person, unknown to the server, already signed out. */
export type OutNotice = "revoked" | "signed_out" | "unknown" | "already_signed_out";

/** The step running now. */
export type AuthBusy = "sending" | "checking" | "linking" | "registering" | "signing_out" | "clearing";

/** What went wrong in the last step (`AuthError`). */
export type AuthError =
  | { code: "invalid_email" | "invalid_device_name" | "not_resent" | "mail_failed" | "metadata_unavailable" }
  | { code: "invalid_server"; reason: "not_an_address" | "insecure" | "extra" }
  | { code: "unreachable" | "sign_out_failed" | "disks_not_cleared" | "keychain" | "settings" | "server"; detail: string }
  | { code: "rate_limited"; until_ms: number }
  | { code: "invalid_code"; attempts_left: number | null };

/** Everything the windows show about the account. */
export type AuthView = AuthPhase & {
  server: string;
  server_display: string;
  default_server: string;
  busy: AuthBusy | null;
  error: AuthError | null;
  /** The last heartbeat got an answer. */
  reachable: boolean;
  /** A server a floppy://connect link offered, waiting for the person's yes. */
  offered_server: string | null;
  offered_display: string | null;
};

/** A notification raised by the native side. */
export type Notice = { kind: "reconnected" } | { kind: "warmup_done"; name: string };

/** An error from a command, rendered by `code` from the dictionary. */
export interface CommandError {
  code:
    | "busy"
    | "not_mounted"
    | "not_on_disk"
    | "nothing_to_cancel"
    | "list_timeout"
    | "no_bundle"
    | "not_team"
    | "no_such_disk"
    | "cache_size"
    | "update"
    | "update_check"
    | "not_in_trash"
    | "no_such_notice"
    | "server"
    | "engine"
    | "io"
    | "auth_busy"
    | "auth_state";
  message: string;
}

/** A deleted file or folder, or the version a save replaced (engine.rs, `TrashEntry`). */
export interface TrashEntry {
  /** What a restore takes: "<hour>/<parent inode>-<inode>". */
  id: string;
  name: string;
  kind: "file" | "folder";
  /** The folder it was in, relative to the disk ("" at the top); null when that folder is gone. */
  from: string | null;
  /** Unix seconds. */
  deleted_at: number;
  expires_at: number;
  /** Bytes; a folder's is everything deleted inside it. */
  size: number;
  /** A file of the same name is where it was: this is an older version. */
  replaced: boolean;
  /** This Mac's activity has the delete. */
  by_this_mac: boolean;
  /** A folder's files. */
  files?: number | null;
  /** Who deleted it, from the control plane when this Mac did not. */
  by?: PersonRef | null;
}

/** One disk's trash; `disk` is null for the single-user volume. */
export interface TrashDisk {
  disk: string | null;
  folder: string | null;
  /** false when this Mac has the disk read-only. */
  writable: boolean;
  trash_days: number;
  entries: TrashEntry[];
}

export interface TrashReport {
  disks: TrashDisk[];
}

/** A trash entry back on the disk (core.rs, `RestoredView`). */
export interface Restored {
  /** The trash entry it was. */
  id: string;
  disk: string | null;
  /** Relative to the disk. */
  path: string;
  name: string;
  /** The name was taken: it came back as "name (ripristinato)". */
  renamed: boolean;
  /** Its folder was gone: it came back at the top of the disk. */
  moved: boolean;
  /** Its path on this Mac, while the disk is mounted. */
  finder_path: string | null;
}

/** Who did something on a disk; `you` for this Mac's own person (account/api.rs). */
export interface PersonRef {
  name: string;
  you: boolean;
}

/** What happened to a file or folder (engine.rs, `Op`). */
export type Op = "created" | "added" | "written" | "replaced" | "renamed" | "deleted";

/** An event of the Activity tab (activity.rs, `FeedEvent`). */
export interface FeedEvent {
  id: string;
  disk: string | null;
  /** Unix seconds. */
  at: number;
  op: Op;
  kind: "file" | "folder";
  /** Relative to the disk. */
  path: string;
  to: string | null;
  size: number | null;
  by: PersonRef;
  this_mac: boolean;
}

/** A file being written now (activity.rs, `LiveFile`): `added` arrives, the others are in use. */
export interface LiveFile {
  disk: string | null;
  path: string;
  op: Op;
  since: number;
  size: number | null;
  /** Bytes a second since it was opened. */
  speed: number | null;
  by: PersonRef;
  this_mac: boolean;
}

/** A page of a disk's activity, newest first. */
export interface FeedPage {
  events: FeedEvent[];
  before: string | null;
  /** Colleagues' events are in. */
  shared: boolean;
  /** Since when the control plane has not answered. */
  offline_since_ms: number | null;
  live: LiveFile[];
}

/** Something deleted, as an undo puts it back. */
export interface DeletedItem {
  path: string;
  at: number;
}

/** A notice in the panel with its undo (activity.rs, `ActivityNotice`). */
export type ActivityNotice = {
  id: number;
  /** The disk's folder in the Finder; null for the single-user volume. */
  folder: string | null;
  can_undo: boolean;
  state: "open" | "working" | "done" | "failed";
  /** `taken`, `gone`, `no_folder`, `not_in_trash` or the engine's message. */
  error: string | null;
  finder_path: string | null;
} & (
  | { kind: "mass_delete"; disk: string | null; items: DeletedItem[]; name: string | null; files: number; bytes: number; at: number }
  | { kind: "renamed"; disk: string | null; path: string; to: string; by: PersonRef; at: number }
  | { kind: "renamed_back"; disk: string | null; path: string; to: string; by: PersonRef }
  | { kind: "warmup"; disk: string | null; path: string; finder: string; cached: number; size: number }
);

/** A file this Mac is sending to a disk now (activity.rs, `Sending`). */
export interface Sending {
  disk: string | null;
  path: string;
  /** Bytes written so far. */
  size: number;
  since: number;
  /** Still growing; otherwise all of it is on the disk and the rest is the sending. */
  copying: boolean;
}

/** One disk's upload to its bucket (engine.rs, `UploadDisk`). */
export interface UploadDisk {
  disk: string | null;
  /** Bytes written and not yet in the bucket. */
  waiting: number;
  /** Bytes a second. */
  rate: number;
  /** Bytes waiting and none sent for a while: the line is gone. */
  paused: boolean;
}

/** How a file this Mac wrote ended up (engine.rs, `UploadFile`). */
export interface UploadFile {
  disk: string | null;
  path: string;
  size: number | null;
  /** When the write closed, Unix seconds. */
  closed: number;
  state: "checking" | "done" | "incomplete" | "check";
  /** `finder` or `video` for an incomplete copy, `outage` for one to check. */
  reason: string | null;
  finder_path: string | null;
}

/** What this Mac uploads (activity.rs, `UploadsView`). */
export interface UploadsView {
  sending: Sending[];
  disks: UploadDisk[];
  files: UploadFile[];
}

/** The notices, what is being written now and what this Mac uploads. */
export interface ActivitySnapshot {
  notices: ActivityNotice[];
  live: LiveFile[];
  uploads: UploadsView;
}

/** A notification about the disks' activity, worded by the dictionary (activity.rs, `Alert`). */
export type Alert =
  | { kind: "mass_delete"; folder: string | null; name: string | null; files: number }
  | { kind: "renamed"; by: PersonRef; from: string; to: string }
  | { kind: "renamed_back"; by: string; from: string; to: string }
  | { kind: "arriving"; by: string; file: string; folder: string; size: number | null }
  | { kind: "arrived"; by: string; folder: string }
  | { kind: "uploads_done"; files: number }
  | { kind: "suggest_warmup"; folder: string; percent: number }
  | { kind: "upload_incomplete"; file: string };

/** Why a rename could not be undone (engine.rs, `RenameBackRefusal`). */
export type RenameRefusal = "gone" | "taken" | "no_folder";

/** Which disk and tab the disk window opens on. */
/** The sections of the Settings window, in the order of its sidebar. */
export type SettingsSection = "account" | "disks" | "space" | "general" | "updates" | "support";

export interface DiskWindowTarget {
  disk: string | null;
  tab: "activity" | "trash";
}

/** What a restore put back and what it could not (core.rs, `RestoreView`). */
export interface RestoreResult {
  restored: Restored[];
  /** `error` is the VM's reason, "not in the trash" for an entry already gone. */
  failed: { id: string; error: string }[];
}

/** A newer release of the app, found by the daily check, and its installation. */
export interface AppUpdate {
  version: string;
  state: "available" | "installing" | "failed";
  /** The last line Homebrew printed when it failed. */
  error: string | null;
  /** The DMG's size in bytes, from the release. */
  total: number | null;
  /** While installing: what Homebrew does, and the bytes downloaded so far. */
  step: "preparing" | "downloading" | "installing" | null;
  downloaded: number | null;
}
