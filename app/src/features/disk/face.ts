/** How each state reads on the faceplate: LED, readout, slot. */

import type { ComponentProps } from "react";
import type { Faceplate } from "@/components/Faceplate";
import { it } from "@/i18n/it";
import { fillOf } from "@/lib/format";
import type { UploadSummary } from "@/features/activity/uploads";
import type { DiskStatus } from "@/lib/types";

type FaceProps = ComponentProps<typeof Faceplate>;

/** True while the app moves data: a warmup or a free it started. */
export function isBusy(s: DiskStatus): boolean {
  return s.state === "connected" && (s.job?.kind === "warmup" || s.job?.kind === "free");
}

/** The faceplate for a status, and this Mac's uploads when they come first. */
export function faceFor(s: DiskStatus, up?: UploadSummary): FaceProps {
  const used = s.space?.cache_used_mb ?? null;
  const limit = s.space?.cache_limit_mb ?? null;
  const fill = fillOf(used, limit);
  // The slot fills with the copies but carries no figure: "0 / 0,5 GB" beside
  // the name read as the disk's size (DECISIONS #36).
  switch (s.state) {
    case "connected":
      // A team disk that stays failed lights the faceplate red; the others
      // keep working and the row says which one.
      if ((s.team?.failing ?? 0) > 0) return { led: "err", readout: it.face.problem, fill };
      if (up?.phase === "incomplete") return { led: "err", readout: it.uploads.face.incomplete, fill };
      if (isBusy(s)) return { led: "dl", blink: true, readout: it.face.activity, fill, activity: true };
      if (up?.phase === "paused") return { led: "dl", readout: it.uploads.face.paused, fill };
      if (up?.phase === "sending") return { led: "dl", blink: true, readout: it.uploads.face.sending, fill, activity: true };
      return { led: "ok", readout: it.face.connected, fill };
    case "starting":
      return { led: "dl", blink: true, readout: it.face.starting, fill };
    case "stopping":
      return { led: "dl", blink: true, readout: it.face.stopping, fill };
    case "unreachable":
      return { led: "err", readout: it.face.unreachable, fill };
    case "off":
      return { led: "off", readout: it.face.off, fill, dim: true };
    case "no_disks":
      return { led: "off", readout: it.face.noDisks, fill };
    case "needs_setup":
      return { led: "off", readout: it.face.needsSetup, fill: 0 };
    case "not_installed":
      return { led: "off", readout: it.face.notInstalled, fill: 0 };
  }
}
