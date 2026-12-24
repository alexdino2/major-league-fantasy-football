import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TeamLink } from "@/components/history/team"
import { fmt, pct, record } from "@/lib/history"
import { FINAL_WEEK, type LiveGame, type LiveSeason } from "@/lib/sleeper"

/** Division tables. `compact` keeps only record and points, for the home page. */
export function StandingsTables({ season, compact = false }: { season: LiveSeason; compact?: boolean }) {
  return (
    <div className={`grid gap-4 ${compact ? "lg:grid-cols-2" : "xl:grid-cols-2"}`}>
      {season.divisions.map((d) => (
        <Card key={d.name} className="min-w-0">
          <CardHeader className="pb-0">
            <CardTitle className="text-lg">{d.name} Division</CardTitle>
          </CardHeader>
          <CardContent className="p-0 pt-2">
            <Table className="[&_th]:px-2 [&_td]:px-2 [&_td]:py-3 [&_tr>:first-child]:pl-4 [&_tr>:last-child]:pr-4">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8 pr-0">#</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead className="text-right">Record</TableHead>
                  {!compact && <TableHead className="text-right hidden sm:table-cell">Pct</TableHead>}
                  {!compact && <TableHead className="text-right hidden sm:table-cell">Div</TableHead>}
                  <TableHead className="text-right">PF</TableHead>
                  {!compact && <TableHead className="text-right hidden sm:table-cell">PA</TableHead>}
                  {!compact && <TableHead className="text-right hidden md:table-cell" title="Weeks with the league's top score"><span className="whitespace-nowrap">Top wk</span></TableHead>}
                  <TableHead className="text-right hidden sm:table-cell">Streak</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {d.teams.map((t) => (
                  <TableRow key={t.franchise} className={t.status === "clinched" ? "bg-green-50" : ""}>
                    <TableCell className="pr-0 text-xs text-muted-foreground tabular-nums">{t.place}</TableCell>
                    <TableCell className="font-medium">
                      <TeamLink id={t.franchise} logo />
                      {t.status === "clinched" && <Badge className="ml-2 bg-green-600 hover:bg-green-600">Clinched</Badge>}
                    </TableCell>
                    <TableCell className="text-right tabular-nums whitespace-nowrap">{record(t)}</TableCell>
                    {!compact && <TableCell className="text-right tabular-nums hidden sm:table-cell">{pct(t)}</TableCell>}
                    {!compact && (
                      <TableCell className="text-right tabular-nums whitespace-nowrap hidden sm:table-cell">
                        {record({ W: t.divW, L: t.divL, T: t.divT })}
                      </TableCell>
                    )}
                    <TableCell className="text-right tabular-nums">{fmt(t.PF, 2)}</TableCell>
                    {!compact && <TableCell className="text-right tabular-nums hidden sm:table-cell">{fmt(t.PA, 2)}</TableCell>}
                    {!compact && (
                      <TableCell className="text-right tabular-nums hidden md:table-cell">
                        {t.weeksWon ? fmt(t.weeksWon, Number.isInteger(t.weeksWon) ? 0 : 1) : "—"}
                      </TableCell>
                    )}
                    <TableCell className="text-right tabular-nums hidden sm:table-cell">{t.streak || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

/** The two division winners play for the title in week 17. */
function isTriangleBowl(g: LiveGame, season: LiveSeason): boolean {
  const winners = season.divisions.map((d) => d.teams[0].franchise)
  return g.week === FINAL_WEEK && winners.includes(g.home) && winners.includes(g.away)
}

export function GamesCard({ title, games, season }: { title: string; games: LiveGame[]; season: LiveSeason }) {
  const top = Math.max(...games.flatMap((g) => [g.awayPts, g.homePts]))
  return (
    <Card>
      <CardHeader className="py-3">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0 divide-y">
        {games.map((g) => {
          const started = g.awayPts > 0 || g.homePts > 0
          const final = g.week <= season.scoredWeek
          return (
            <div key={`${g.away}-${g.home}`} className="py-2 text-sm">
              {isTriangleBowl(g, season) && <p className="text-xs font-semibold text-yellow-700">Triangle Bowl</p>}
              {([[g.away, g.awayPts, g.homePts], [g.home, g.homePts, g.awayPts]] as const).map(([id, pts, opp]) => (
                <div key={id} className={`flex justify-between gap-2 ${final && pts > opp ? "font-semibold" : "text-gray-600"}`}>
                  <TeamLink id={id} />
                  <span className={`tabular-nums ${final && pts === top ? "text-green-700" : ""}`}>{started || final ? fmt(pts, 2) : "–"}</span>
                </div>
              ))}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

export function LiveUnavailable() {
  return (
    <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      Live standings from Sleeper are unavailable right now. Check back in a few minutes.
    </p>
  )
}
