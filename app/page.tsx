import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Calendar, Trophy, Users, Video } from "lucide-react"
import Link from "next/link"
import { FeaturedMedia } from "@/components/featured-media"
import { GamesCard, LiveUnavailable, StandingsTables } from "@/components/season/live"
import { history } from "@/lib/history"
import { REGULAR_WEEKS, SLEEPER_LEAGUE_URL, getLiveSeason } from "@/lib/sleeper"

export const revalidate = 300

export default async function HomePage() {
  const season = await getLiveSeason()

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      {/* Hero Section */}
      <section className="relative py-20 px-4 text-center bg-gradient-to-r from-green-600 to-blue-600 text-white">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl font-bold mb-4">Major League Fantasy Football</h1>
          <p className="text-xl mb-8 opacity-90">The ultimate destination for MLFF history, stats, and memories</p>
          <div className="flex flex-wrap justify-center gap-4 mb-8">
            <Badge variant="secondary" className="text-lg px-4 py-2">
              <Users className="w-4 h-4 mr-2" />
              10 Teams
            </Badge>
            <Badge variant="secondary" className="text-lg px-4 py-2">
              <Trophy className="w-4 h-4 mr-2" />
              Est. 1994
            </Badge>
          </div>
          <div className="flex flex-wrap justify-center gap-4">
            <Button asChild size="lg" variant="secondary">
              <Link href="/standings">Standings</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="bg-orange-500 text-white hover:bg-orange-600 border-orange-500"
            >
              <Link href={SLEEPER_LEAGUE_URL} target="_blank">
                Sleeper League
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Quick Stats */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-16">
            <Link href="/history" className="contents">
              <Card className="text-center cursor-pointer hover:shadow-lg transition-shadow">
                <CardHeader>
                  <Trophy className="w-8 h-8 mx-auto text-yellow-500" />
                  <CardTitle>Championships</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{history.seasons.length}</p>
                  <p className="text-sm text-muted-foreground">Seasons Completed</p>
                </CardContent>
              </Card>
            </Link>
            <Link href="/teams" className="contents">
              <Card className="text-center cursor-pointer hover:shadow-lg transition-shadow">
                <CardHeader>
                  <Users className="w-8 h-8 mx-auto text-blue-500" />
                  <CardTitle>Active Teams</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">10</p>
                  <p className="text-sm text-muted-foreground">Competing Franchises</p>
                </CardContent>
              </Card>
            </Link>
            <Link href="/media" className="contents">
              <Card className="text-center cursor-pointer hover:shadow-lg transition-shadow">
                <CardHeader>
                  <Video className="w-8 h-8 mx-auto text-red-500" />
                  <CardTitle>Media Files</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">150+</p>
                  <p className="text-sm text-muted-foreground">Videos & Articles</p>
                </CardContent>
              </Card>
            </Link>
            <Card className="text-center">
              <CardHeader>
                <Calendar className="w-8 h-8 mx-auto text-green-500" />
                <CardTitle>News Articles</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">200+</p>
                <p className="text-sm text-muted-foreground">Stories Published</p>
              </CardContent>
            </Card>
          </div>

          {/* Current season, live from Sleeper */}
          <div className="mb-16">
            <div className="flex justify-between items-center gap-4 mb-8">
              <div>
                <h2 className="text-3xl font-bold">{season ? `${season.year} Season` : "This Season"}</h2>
                {season && season.scoredWeek > 0 && (
                  <p className="text-muted-foreground">Standings through week {Math.min(season.scoredWeek, REGULAR_WEEKS)}</p>
                )}
              </div>
              <Button asChild variant="outline">
                <Link href="/standings">Full Standings</Link>
              </Button>
            </div>
            {season ? (
              <div className="space-y-4">
                <StandingsTables season={season} compact />
                <div className="grid md:grid-cols-2 gap-4">
                  {season.upcoming.length > 0 && (
                    <GamesCard title={`Week ${season.currentWeek} matchups`} games={season.upcoming} season={season} />
                  )}
                  {season.scoredWeek > 0 && (
                    <GamesCard
                      title={`Week ${season.scoredWeek} results`}
                      games={season.games.filter((g) => g.week === season.scoredWeek)}
                      season={season}
                    />
                  )}
                </div>
              </div>
            ) : (
              <LiveUnavailable />
            )}
          </div>

          <FeaturedMedia />
        </div>
      </section>
    </div>
  )
}
