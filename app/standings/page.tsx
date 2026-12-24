import type { Metadata } from "next"
import Link from "next/link"
import { ExternalLink } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PageHeader, TeamLink } from "@/components/history/team"
import { GamesCard, LiveUnavailable, StandingsTables } from "@/components/season/live"
import { fmt, ordinal, record } from "@/lib/history"
import { FINAL_WEEK, REGULAR_WEEKS, SLEEPER_LEAGUE_URL, getLiveSeason, type LiveSeason } from "@/lib/sleeper"

export const revalidate = 300

export const metadata: Metadata = {
  title: "Standings | Major League Fantasy Football",
  description: "Live MLFF standings, scores and matchups for the current season.",
}

export default async function StandingsPage() {
  const season = await getLiveSeason()
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {season ? <Season season={season} /> : <><PageHeader title="Standings" /><LiveUnavailable /></>}
      </div>
    </div>
  )
}

function Season({ season }: { season: LiveSeason }) {
  const { year, scoredWeek, currentWeek, divisions, games, upcoming } = season
  const teams = divisions.flatMap((d) => d.teams)
  const regularWeek = Math.min(scoredWeek, REGULAR_WEEKS)
  const weeks = [...new Set(games.map((g) => g.week))].sort((a, b) => b - a)
  const postseasonSet = scoredWeek >= REGULAR_WEEKS

  const byPoints = [...teams].sort((a, b) => b.PF - a.PF)[0]
  const byWeeks = [...teams].sort((a, b) => b.weeksWon - a.weeksWon || b.PF - a.PF)[0]
  const scores = games.flatMap((g) => [
    { id: g.away, pts: g.awayPts, week: g.week },
    { id: g.home, pts: g.homePts, week: g.week },
  ])
  const high = [...scores].sort((a, b) => b.pts - a.pts)[0]
  const low = [...scores].sort((a, b) => a.pts - b.pts)[0]

  return (
    <>
      <PageHeader
        title={`${year} Standings`}
        subtitle={scoredWeek === 0 ? "The season has not kicked off yet." : `Through week ${regularWeek} of ${REGULAR_WEEKS}`}
      >
        <Link href={SLEEPER_LEAGUE_URL} target="_blank" className="mt-2 inline-flex items-center text-sm text-green-700 hover:underline">
          Live from Sleeper <ExternalLink className="w-3.5 h-3.5 ml-1" />
        </Link>
      </PageHeader>

      <section className="mb-10">
        <StandingsTables season={season} />
        <p className="text-xs text-muted-foreground mt-2">
          Ties in the standings break on points for, then division record. Top wk counts weeks with the league&apos;s high score.
        </p>
      </section>

      {scoredWeek > 0 && (
        <section className="mb-10 grid lg:grid-cols-3 gap-4">
          {upcoming.length > 0 && <GamesCard title={`Week ${currentWeek} matchups`} games={upcoming} season={season} />}
          <GamesCard title={`Week ${scoredWeek} results`} games={games.filter((g) => g.week === scoredWeek)} season={season} />
          {scoredWeek < FINAL_WEEK && divisions.length === 2 && (
            <Card className="border-yellow-200 bg-yellow-50">
              <CardHeader className="py-3">
                <CardTitle className="text-base">
                  {postseasonSet ? "Week 17 pairings" : "Week 17 if the season ended today"}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 divide-y divide-yellow-200">
                {divisions[0].teams.map((t, i) => (
                  <div key={t.franchise} className="py-2 text-sm">
                    <p className="text-xs text-muted-foreground">
                      {i === 0 ? "Triangle Bowl" : `${ordinal(2 * i + 1)} place game`}
                    </p>
                    <p className={i === 0 ? "font-semibold" : ""}>
                      <TeamLink id={t.franchise} /> v <TeamLink id={divisions[1].teams[i].franchise} />
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </section>
      )}

      {scoredWeek > 0 && (
        <section className="mb-10">
          <h2 className="text-2xl font-bold mb-4">Season leaders</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Leader label="Most points" value={fmt(byPoints.PF, 2)} id={byPoints.franchise} note={`${record(byPoints)}, weeks 1–${regularWeek}`} />
            <Leader label="Most weekly high scores" value={fmt(byWeeks.weeksWon, Number.isInteger(byWeeks.weeksWon) ? 0 : 1)} id={byWeeks.franchise} note={`Best week: ${fmt(byWeeks.high, 2)}`} />
            <Leader label="High game" value={fmt(high.pts, 2)} id={high.id} note={`Week ${high.week}`} />
            <Leader label="Low game" value={fmt(low.pts, 2)} id={low.id} note={`Week ${low.week}`} />
          </div>
        </section>
      )}

      {weeks.length > 1 && (
        <section>
          <h2 className="text-2xl font-bold mb-4">Week by week</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {weeks.filter((w) => w !== scoredWeek).map((w) => (
              <GamesCard key={w} title={`Week ${w}`} games={games.filter((g) => g.week === w)} season={season} />
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Winner in bold. <span className="text-green-700 font-semibold">Green</span> marks the week&apos;s top score.
          </p>
        </section>
      )}
    </>
  )
}

function Leader({ label, value, id, note }: { label: string; value: string; id: string; note: string }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold tabular-nums">{value}</p>
        <p className="font-medium"><TeamLink id={id} logo /></p>
        <p className="text-xs text-muted-foreground mt-1">{note}</p>
      </CardContent>
    </Card>
  )
}
