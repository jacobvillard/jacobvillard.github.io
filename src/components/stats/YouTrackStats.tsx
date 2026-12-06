import { formatDay, percent, stats } from "@/content/stats";
import { StatTiles } from "./StatTiles";

/** Fallen Vestige's public YouTrack board in numbers: team totals and the owner's own share only. */
export function YouTrackStats({ className }: { className?: string }) {
  const y = stats.youtrack;
  return (
    <StatTiles
      className={className}
      tiles={[
        { value: String(y.issues), label: "Issues logged", note: `${y.resolved} resolved` },
        { value: String(y.sprints), label: "Sprints", note: `${formatDay(y.first)} → ${formatDay(y.last)}` },
        { value: String(y.reportedByMe), label: "Reported by me", note: `${percent(y.reportedByMe, y.issues)}% of all issues` },
        {
          value: String(y.resolvedAssignedToMe),
          label: "Resolved by me",
          note: `${percent(y.resolvedAssignedToMe, y.resolved)}% of resolved issues`,
        },
      ]}
      caption={`From the team's public YouTrack board (fygp.youtrack.cloud), team of five · snapshot ${formatDay(stats.fetchedAt)}`}
    />
  );
}
