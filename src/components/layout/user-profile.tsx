
"use client"

import { useAppContext } from "@/context/app-context";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Button } from "../ui/button";
import { Skeleton } from "../ui/skeleton";
import { LogOut, User as UserIcon } from "lucide-react";
import Image from "next/image";

function GoogleIcon() {
    return (
      <Image src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" width={20} height={20} />
    )
}

export function UserProfile() {
    const { user, loadingAuth, signIn, signOut } = useAppContext();

    if (loadingAuth) {
        return (
            <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-1">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-32" />
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <>
                <Button onClick={signIn} className="w-full hidden md:flex">
                    <GoogleIcon />
                    <span className="ml-2">Sign In</span>
                </Button>
                <Button onClick={signIn} size="icon" variant="ghost" className="md:hidden">
                    <GoogleIcon />
                </Button>
            </>
        );
    }
    
    return (
        <div className="flex items-center justify-between">
             <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                    {user.photoURL ? (
                        <AvatarImage src={user.photoURL} alt={user.displayName || "User"} />
                    ) : (
                        <UserIcon className="h-5 w-5" />
                    )}
                    <AvatarFallback>
                        {user.displayName ? user.displayName.charAt(0).toUpperCase() : <UserIcon />}
                    </AvatarFallback>
                </Avatar>
                <div>
                    <p className="text-sm font-semibold truncate">{user.displayName}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                </div>
            </div>
            <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out">
                <LogOut className="h-5 w-5" />
            </Button>
        </div>
    );
}
