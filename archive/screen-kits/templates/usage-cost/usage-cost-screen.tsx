"use client";

/**
 * A usage and cost screen composed from the four kit components. They share
 * one budget: moving the limit moves the line in the forecast and the amounts
 * behind the alerts. Opening an item in the breakdown shows its own
 * forecast, and so does an alert's button.
 */
import { useState } from "react";
import { CostBreakdown } from "@/library/cost-breakdown/cost-breakdown";
import { SpendAlerts } from "@/library/spend-alerts/spend-alerts";
import { SpendForecast } from "@/library/spend-forecast/spend-forecast";
import { SpendLimit } from "@/library/spend-limit/spend-limit";
import { ALERTS, ALERT_ABOUT, CHANNELS, COMPANY, COSTS, DAYS, FORECAST, LIMIT, NOVEMBER, PERIOD, PERIOD_END, POINTS, SPENT, TEAM_LIMITS, daysFor } from "./sample-data";
import "./usage-cost-screen.css";

export function UsageCostScreen() {
  const [limit, setLimit] = useState(LIMIT);
  const [teamLimits, setTeamLimits] = useState(() => Object.fromEntries(TEAM_LIMITS.map((t) => [t.id, t.limit])));
  const [focus, setFocus] = useState<{ groupId: string; id: string; name: string } | null>(null);

  // Counts jumps from an alert, so the breakdown opens afresh on what the alert is about.
  const [jump, setJump] = useState(0);

  return (
    <div className="fduc">
      <header className="fduc-head">
        <h2>Usage and cost</h2>
        <p>
          {COMPANY}, {PERIOD}
        </p>
      </header>
      <div className="fduc-main">
        <div className="fduc-work">
          <SpendForecast
            title={focus ? focus.name : "All spend"}
            days={focus ? daysFor(focus.groupId, focus.id) : DAYS}
            end={PERIOD_END}
            previous={focus ? undefined : NOVEMBER}
            previousLabel="November"
            limit={focus ? (focus.groupId === "team" ? teamLimits[focus.id] : null) : limit}
          />
          <CostBreakdown
            key={jump}
            groups={COSTS}
            period={PERIOD}
            previousLabel="November"
            defaultGroupId={focus?.groupId}
            defaultOpenId={focus?.id}
            onSelect={(item, group) => setFocus(item && { groupId: group.id, id: item.id, name: item.name })}
          />
        </div>
        <div className="fduc-side">
          <SpendLimit
            title="December limit"
            spent={SPENT}
            limit={limit}
            onLimitChange={setLimit}
            forecast={FORECAST}
            whenReached="slow"
            groups={TEAM_LIMITS}
            onGroupLimitChange={(id, next) => setTeamLimits((all) => ({ ...all, [id]: next }))}
          />
          <SpendAlerts
            spent={SPENT}
            limit={limit}
            points={POINTS}
            channels={CHANNELS}
            alerts={ALERTS}
            forecast={FORECAST}
            onAction={(alert) => {
              setFocus(ALERT_ABOUT[alert.id]);
              setJump((n) => n + 1);
            }}
          />
        </div>
      </div>
    </div>
  );
}
