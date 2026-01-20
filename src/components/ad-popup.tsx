"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "./ui/skeleton";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import React from "react";

type AdPopupProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

export function AdPopup({ isOpen, onOpenChange }: AdPopupProps) {
  const { announcement, loadingAnnouncement } = useAppContext();
  const [zoomedImage, setZoomedImage] = React.useState<string | null>(null);
  
  const images = announcement?.imageUrls || ((announcement as any)?.imageUrl ? [(announcement as any).imageUrl] : []);

  if (loadingAnnouncement || !announcement?.enabled || images.length === 0) {
    return null;
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{announcement.title}</DialogTitle>
            <DialogDescription>
              {announcement.description}
            </DialogDescription>
          </DialogHeader>
          
          <Carousel
            className="w-full mx-auto"
            opts={{
              loop: true,
            }}
          >
            <CarouselContent>
              {images.map((url, index) => (
                <CarouselItem key={index} onClick={() => setZoomedImage(url)}>
                  <div className="p-1 cursor-pointer">
                      <div className="relative aspect-video">
                        <Image
                            src={url}
                            alt={`${announcement.title} image ${index + 1}`}
                            fill
                            className="rounded-lg object-contain"
                        />
                      </div>
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="absolute left-2" />
            <CarouselNext className="absolute right-2" />
          </Carousel>
          
          <p className="text-sm text-muted-foreground mt-4">
              {announcement.text}
          </p>
          <DialogFooter>
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {zoomedImage && (
        <Dialog open={!!zoomedImage} onOpenChange={() => setZoomedImage(null)}>
          <DialogContent className="max-w-screen-lg p-2">
            <div className="relative aspect-video w-full">
              <Image
                src={zoomedImage}
                alt="Zoomed Announcement"
                fill
                className="object-contain"
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}