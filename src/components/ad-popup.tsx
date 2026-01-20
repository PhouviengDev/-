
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

type AdPopupProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

export function AdPopup({ isOpen, onOpenChange }: AdPopupProps) {
  const { announcement, loadingAnnouncement } = useAppContext();

  if (loadingAnnouncement || !announcement) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{announcement.title}</DialogTitle>
          <DialogDescription>
            {announcement.description}
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-center">
            <Image
                src={announcement.imageUrl}
                alt="Advertisement"
                width={400}
                height={200}
                className="rounded-lg"
            />
        </div>
        <p className="text-sm text-muted-foreground mt-4">
            {announcement.text}
        </p>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
