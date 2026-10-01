"use client"

import { useAppContext } from "@/context/app-context";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Button } from "../ui/button";
import { Skeleton } from "../ui/skeleton";
import { LogOut, User as UserIcon, LogIn } from "lucide-react";
import Image from "next/image";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { cn } from "@/lib/utils";

function LogoIcon() {
    return (
      <Image src="https://res.cloudinary.com/dde9imf5w/image/upload/v1754448818/CSE_Logo_none_Letter_h4iy8i.jpg" alt="Logo" width={24} height={24} className="rounded-md" />
    )
}

export function UserProfile({ isCollapsed = false }: { isCollapsed?: boolean }) {
    const { user, loadingAuth, signIn, signOut, attendees } = useAppContext();

    const attendeeProfile = user ? attendees.find(a => a.email === user.email) : null;
    const profileImageUrl = attendeeProfile?.imageUrl || user?.photoURL;
    const displayName = attendeeProfile?.name || user?.displayName;
    const displayInitial = displayName ? displayName.charAt(0).toUpperCase() : <UserIcon />;

    if (loadingAuth) {
        return (
            <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-md" />
                <div className={cn("space-y-1", isCollapsed && "hidden")}>
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-32" />
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <>
                {isCollapsed ? (
                    <Button onClick={signIn} size="icon" className="w-full">
                        <LogIn className="h-5 w-5" />
                    </Button>
                ) : (
                    <Button onClick={signIn} className="w-full hidden md:flex">
                        <LogoIcon />
                        <span className="ml-2">Sign In</span>
                    </Button>
                )}
                 <Button onClick={signIn} size="icon" variant="ghost" className="md:hidden">
                    <LogIn className="h-5 w-5" />
                </Button>
            </>
        );
    }
    
    return (
        <>
        {/* Desktop View */}
        <div className={cn("hidden md:flex items-center w-full", isCollapsed ? "justify-center" : "justify-between")}>
             <div className="flex items-center gap-3 overflow-hidden">
                <Avatar className="h-10 w-10 flex-shrink-0">
                    {profileImageUrl ? (
                        <AvatarImage src={profileImageUrl} alt={displayName || "User"} />
                    ) : (
                        <UserIcon className="h-5 w-5" />
                    )}
                    <AvatarFallback>
                        {displayInitial}
                    </AvatarFallback>
                </Avatar>
                <div className={cn("transition-opacity", isCollapsed && "sr-only")}>
                    <p className="text-sm font-semibold truncate">{displayName}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                </div>
            </div>
            <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out" className={cn("transition-opacity", isCollapsed && "sr-only")}>
                <LogOut className="h-5 w-5" />
            </Button>
        </div>

        {/* Mobile View */}
        <div className="md:hidden">
            <Popover>
                <PopoverTrigger asChild>
                    <Avatar className="h-10 w-10 cursor-pointer border border-primary/45 shadow-[0_0_16px_hsl(var(--primary)/0.18)]">
                        {profileImageUrl ? (
                            <AvatarImage src={profileImageUrl} alt={displayName || "User"} />
                        ) : (
                            <UserIcon className="h-5 w-5" />
                        )}
                        <AvatarFallback>
                            {displayInitial}
                        </AvatarFallback>
                    </Avatar>
                </PopoverTrigger>
                <PopoverContent className="w-56 p-2">
                    <div className="space-y-2">
                        <div className="p-2">
                            <p className="text-sm font-semibold truncate">{displayName}</p>
                            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                        </div>
                        <Button variant="ghost" className="w-full justify-start" onClick={signOut}>
                            <LogOut className="mr-2 h-4 w-4" />
                            Sign Out
                        </Button>
                    </div>
                </PopoverContent>
            </Popover>
        </div>
        </>
    );
}
