
"use client"

import { useAppContext } from "@/context/app-context";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { CheckCircle2, LoaderCircle } from "lucide-react";

function GoogleIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"></path>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
            <path d="M1 1h22v22H1z" fill="none"></path>
        </svg>
    )
}

function Logo() {
    return (
        <div className="flex h-24 w-24 items-center justify-center rounded-[24px] border border-primary/20 bg-primary/[0.05] shadow-[inset_0_1px_rgba(255,255,255,0.08),0_0_28px_rgba(75,225,229,0.12)]">
            <Image 
                src="/icons/logo-transparent.png"
                alt="Logo"
                width={80}
                height={80}
                className="h-20 w-20 object-contain drop-shadow-[0_0_14px_rgba(75,225,229,0.2)]"
            />
        </div>
    )
}

export default function WelcomePage() {
    const { signIn, signingIn, authBridgeOverlayDone } = useAppContext();

    // Redirection logic is now handled globally by the AuthGuard in layout.tsx
    // to prevent conflicting loops and flickering.

    return (
        <div className="app-shell-premium relative flex min-h-screen items-center justify-center overflow-hidden">
            <div className="absolute -left-28 top-8 h-80 w-80 rounded-full bg-[#3d4796]/10 blur-3xl"></div>
            <div className="absolute -right-28 bottom-8 h-80 w-80 rounded-full bg-primary/[0.07] blur-3xl"></div>


            <main className="relative z-10 flex flex-col items-center justify-center p-4 text-center">
                <div className="glass-panel w-full max-w-md rounded-[22px] border p-7 sm:p-8">
                    <div className="flex justify-center mb-6">
                        <Logo />
                    </div>
                    {authBridgeOverlayDone ? (
                        <>
                            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
                                <CheckCircle2 className="size-6" aria-hidden="true" />
                            </div>
                            <h1 className="mb-2 font-headline text-2xl font-semibold text-foreground">
                                ເຂົ້າສູ່ລະບົບສຳເລັດແລ້ວ
                            </h1>
                            <p className="mb-2 font-body text-sm leading-relaxed text-muted-foreground">
                                ກະລຸນາກົດປຸ່ມ <span className="font-semibold text-foreground">✕</span> (ຫຼື <span className="font-semibold text-foreground">Done</span>) ດ້ານເທິງຊ້າຍ ເພື່ອກັບເຂົ້າສູ່ແອັບ
                            </p>
                        </>
                    ) : (
                        <>
                            <h1 className="mb-2 font-headline text-3xl font-semibold text-foreground">
                                ລະບົບຈອງລົດ
                            </h1>
                            <p className="mb-8 font-body text-muted-foreground">
                                ທ່ານສາມາດຈອງໄດ້ເລີຍ
                            </p>

                            <Button
                                onClick={signIn}
                                disabled={signingIn}
                                variant="outline"
                                size="lg"
                                className="w-full gap-3 rounded-xl"
                            >
                                {signingIn ? (
                                    <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                                ) : (
                                    <GoogleIcon />
                                )}
                                {signingIn ? "ກຳລັງເຂົ້າສູ່ລະບົບ..." : "ເຂົ້າສູ່ລະບົບ"}
                            </Button>
                        </>
                    )}

                    <div className="my-6">
                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-white/[0.1]"></div>
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="bg-transparent px-2 text-xs font-medium tracking-wider text-muted-foreground">
                                    ບໍລິການວ່ອງໄວທັນໃຈ
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <footer className="mt-8 text-sm text-muted-foreground">
                    CSE Vehicle App
                </footer>
            </main>
        </div>
    );
}
