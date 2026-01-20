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

type AdPopupProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

export function AdPopup({ isOpen, onOpenChange }: AdPopupProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Special Announcement</DialogTitle>
          <DialogDescription>
            Check out our latest news and offers!
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-center">
            <Image
                src="https://picsum.photos/seed/ad/400/200"
                alt="Advertisement"
                width={400}
                height={200}
                className="rounded-lg"
                data-ai-hint="advertisement banner"
            />
        </div>
        <p className="text-sm text-muted-foreground mt-4">
            We are excited to announce new features and special promotions. Visit our website for more details.
        </p>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
