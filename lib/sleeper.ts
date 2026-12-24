// Server-only: the season in progress, read live from the Sleeper API (public, no key).
// Finished seasons live in data/history/league.json; see lib/history.ts.

export const SLEEPER_LEAGUE_ID = "1389281969950441472"
export const SLEEPER_LEAGUE_URL = `https://sleeper.com/leagues/${SLEEPER_LEAGUE_ID}`

const API = `https://api.sleeper.app/v1/league/${SLEEPER_LEAGUE_ID}`
const REVALIDATE_SECONDS = 300

/** Weeks 1-16 count in the standings; week 17 is the Triangle Bowl and placement games; week 18 is the All-Star game. */
export const REGULAR_WEEKS = 16
export const FINAL_WEEK = 17

// Keyed on Sleeper user id, because managers can rename their team at any time.
const FRANCHISE_BY_OWNER: Record<string, string> = {
  "1389281243119501312": "masters-of-disaster",
  "862375856780316672": "munich-cowboys",
  "735299416059138048": "kentucky-football-club",
  "1312536856532893696": "rock-stars",
  "1389297913393348608": "generals",
  "862379473201397760": "leeds-united",
  "1389303301241057281": "homers-heroes",
  "1389752917413609472": "la-losers",
  "1392647476908949504": "egyptian-magicians",
  "1392988088761876480": "relegators",
}

type SleeperLeague = {
  season: string
  settings: { leg?: number; last_scored_leg?: number; divisions?: number }
  metadata: Record<string, string> | null
}
type SleeperRoster = { roster_id: number; owner_id: string; settings: { division?: number } }
type SleeperMatchup = { roster_id: number; matchup_id: number | null; points: number | null }

export type LiveGame = { week: number; home: string; away: string; homePts: number; awayPts: number }
export type LiveTeam = {
  franchise: string
  division: string
  W: number
  L: number
  T: number
  divW: number
  divL: number
  divT: number
  PF: number
  PA: number
  high: number
  /** Weeks with the league's top score (ties split). */
  weeksWon: number
  streak: string
  /** Place within the division. */
  place: number
  status: "clinched" | "eliminated" | null
}
export type LiveSeason = {
  year: number
  /** Last week whose scores are final. */
  scoredWeek: number
  /** Week on the board now (at most 17). */
  currentWeek: number
  divisions: Array<{ name: string; teams: LiveTeam[] }>
  /** Every game with a final score, weeks 1-17. */
  games: LiveGame[]
  /** Games in the current week if it is not final yet, else empty. */
  upcoming: LiveGame[]
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { next: { revalidate: REVALIDATE_SECONDS } })
  if (!res.ok) throw new Error(`Sleeper API ${path || "/"} returned ${res.status}`)
  return res.json()
}

const round2 = (n: number) => Math.round(n * 100) / 100
const winPct = (w: number, l: number, t: number) => (w + t / 2) / Math.max(1, w + l + t)

function pairGames(week: number, matchups: SleeperMatchup[], teamOf: Map<number, string>): LiveGame[] {
  const byId = new Map<number, SleeperMatchup[]>()
  for (const m of matchups) {
    if (m.matchup_id === null) continue
    byId.set(m.matchup_id, [...(byId.get(m.matchup_id) ?? []), m])
  }
  return [...byId.values()]
    .filter((pair) => pair.length === 2)
    .map(([a, b]) => ({
      week,
      away: teamOf.get(a.roster_id)!,
      home: teamOf.get(b.roster_id)!,
      awayPts: a.points ?? 0,
      homePts: b.points ?? 0,
    }))
}

async function loadSeason(): Promise<LiveSeason> {
  const [league, rosters] = await Promise.all([get<SleeperLeague>(""), get<SleeperRoster[]>("/rosters")])
  const scoredWeek = Math.min(league.settings.last_scored_leg ?? 0, FINAL_WEEK)
  const currentWeek = Math.min(Math.max(league.settings.leg ?? 1, 1), FINAL_WEEK)

  const teamOf = new Map(
    rosters.map((r) => {
      const id = FRANCHISE_BY_OWNER[r.owner_id]
      if (!id) throw new Error(`Sleeper roster ${r.roster_id} belongs to an unknown owner; add it to FRANCHISE_BY_OWNER`)
      return [r.roster_id, id] as const
    }),
  )

  const weeks = Array.from({ length: Math.max(scoredWeek, currentWeek) }, (_, i) => i + 1)
  const all = (
    await Promise.all(weeks.map(async (w) => pairGames(w, await get<SleeperMatchup[]>(`/matchups/${w}`), teamOf)))
  ).flat()
  const games = all.filter((g) => g.week <= scoredWeek)
  const upcoming = all.filter((g) => g.week === currentWeek && g.week > scoredWeek)

  // Records come from the games, not Sleeper's own totals, which would add week 17 to the regular season.
  const teams = new Map<string, LiveTeam>()
  for (const r of rosters) {
    const franchise = teamOf.get(r.roster_id)!
    teams.set(franchise, {
      franchise,
      division: league.metadata?.[`division_${r.settings.division}`] ?? "League",
      W: 0, L: 0, T: 0, divW: 0, divL: 0, divT: 0, PF: 0, PA: 0, high: 0, weeksWon: 0,
      streak: "", place: 0, status: null,
    })
  }
  const regular = games.filter((g) => g.week <= REGULAR_WEEKS)
  const results = new Map<string, string[]>([...teams.keys()].map((id) => [id, []]))
  for (const g of regular) {
    for (const [me, op, mine, theirs] of [
      [g.away, g.home, g.awayPts, g.homePts],
      [g.home, g.away, g.homePts, g.awayPts],
    ] as const) {
      const t = teams.get(me)!
      const r = mine > theirs ? "W" : mine < theirs ? "L" : "T"
      t[r]++
      if (teams.get(op)!.division === t.division) t[`div${r}`]++
      t.PF = round2(t.PF + mine)
      t.PA = round2(t.PA + theirs)
      t.high = Math.max(t.high, mine)
      results.get(me)!.push(r)
    }
  }
  for (const w of new Set(regular.map((g) => g.week))) {
    const scores = regular
      .filter((g) => g.week === w)
      .flatMap((g) => [{ id: g.away, pts: g.awayPts }, { id: g.home, pts: g.homePts }])
    const top = Math.max(...scores.map((s) => s.pts))
    const winners = scores.filter((s) => s.pts === top)
    for (const s of winners) teams.get(s.id)!.weeksWon += 1 / winners.length
  }

  const weeksLeft = REGULAR_WEEKS - Math.min(scoredWeek, REGULAR_WEEKS)
  const divisions = [...new Set([...teams.values()].map((t) => t.division))].sort().map((name) => {
    // League tiebreakers: win pct, then points for, then division record.
    const rows = [...teams.values()]
      .filter((t) => t.division === name)
      .sort(
        (a, b) =>
          winPct(b.W, b.L, b.T) - winPct(a.W, a.L, a.T) ||
          b.PF - a.PF ||
          winPct(b.divW, b.divL, b.divT) - winPct(a.divW, a.divL, a.divT),
      )
    const wins = (t: LiveTeam) => t.W + t.T / 2
    const lead = wins(rows[0])
    rows.forEach((t, i) => {
      t.place = i + 1
      const run = results.get(t.franchise)!
      const last = run.at(-1)
      if (last) {
        const broke = [...run].reverse().findIndex((r) => r !== last)
        t.streak = `${last}${broke === -1 ? run.length : broke}`
      }
      if (i === 0) {
        const clinched = weeksLeft === 0 || rows.slice(1).every((o) => wins(o) + weeksLeft < lead)
        t.status = clinched ? "clinched" : null
      } else {
        t.status = weeksLeft === 0 || wins(t) + weeksLeft < lead ? "eliminated" : null
      }
    })
    return { name, teams: rows }
  })

  return { year: Number(league.season), scoredWeek, currentWeek, divisions, games, upcoming }
}

/**
 * The live season. Throws when Sleeper is down so a page that is being refreshed keeps its last good
 * version; during the build there is no earlier version, so it returns null instead of failing the deploy.
 */
export async function getLiveSeason(): Promise<LiveSeason | null> {
  try {
    return await loadSeason()
  } catch (e) {
    if (process.env.NEXT_PHASE !== "phase-production-build") throw e
    console.error("Sleeper data unavailable during build:", e)
    return null
  }
}
