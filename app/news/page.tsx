import type { Metadata } from "next"
import Link from "next/link"
import { Newspaper } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export const metadata: Metadata = {
  title: "News | Major League Fantasy Football",
}

export default function NewsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-4xl font-bold mb-8">MLFF News</h1>
        <Card>
          <CardContent className="py-16 text-center">
            <Newspaper className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-xl font-semibold mb-6">No articles posted yet</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link href="/standings">Current standings</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/media">League media</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
