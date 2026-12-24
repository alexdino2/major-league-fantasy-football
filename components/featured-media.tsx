"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Video } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function FeaturedMedia() {
  const [featuredVideos, setFeaturedVideos] = useState<any[]>([])
  useEffect(() => {
    fetch("/api/media/list")
      .then((res) => res.json())
      .then((data) => setFeaturedVideos(data.slice(0, 2)))
      .catch(() => setFeaturedVideos([]))
  }, [])

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold">Featured Media</h2>
        <Button asChild variant="outline">
          <Link href="/media">View All Media</Link>
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {featuredVideos.length === 0 ? (
          <>
            <Card>
              <CardHeader>
                <CardTitle>No Videos Yet</CardTitle>
                <CardDescription>
                  Videos submitted by the community will appear here.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                  <Video className="w-12 h-12 text-gray-400" />
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          featuredVideos.map((item) => (
            <Card key={item.id}>
              <CardHeader>
                <CardTitle>YouTube Video</CardTitle>
                <CardDescription>
                  Video ID: {item.videoId}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center relative overflow-hidden">
                  <iframe
                    src={`https://www.youtube.com/embed/${item.videoId}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="absolute inset-0 w-full h-full"
                    title="YouTube video"
                  />
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
