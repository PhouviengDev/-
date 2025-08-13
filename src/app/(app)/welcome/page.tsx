
"use client"

import { useAppContext } from "@/context/app-context";
import { useRouter } from "next/navigation";
import { useEffect }from "react";
import Image from "next/image";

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
        <div className="w-20 h-20 flex items-center justify-center">
            <Image 
                src="https://res.cloudinary.com/dde9imf5w/image/upload/v1754448818/CSE_Logo_none_Letter_h4iy8i.jpg" 
                alt="Logo"
                width={80}
                height={80}
                className="rounded-2xl shadow-lg"
            />
        </div>
    )
}

export default function WelcomePage() {
    const { user, loadingAuth, signIn } = useAppContext();
    const router = useRouter();

    useEffect(() => {
        if (!loadingAuth && user) {
          router.replace('/home');
        }
      }, [user, loadingAuth, router]);

    if (loadingAuth || user) {
        return null; // Don't render anything while loading or if user is logged in
    }

    return (
        <div className="relative flex items-center justify-center min-h-screen bg-gradient-to-br from-sky-100 via-white to-purple-100 overflow-hidden">
            {/* Floating orbs */}
            <div className="absolute top-10 -left-20 w-72 h-72 bg-purple-200 rounded-full opacity-50 animate-blob"></div>
            <div className="absolute bottom-10 -right-20 w-72 h-72 bg-sky-200 rounded-full opacity-50 animate-blob animation-delay-2000"></div>
            <div className="absolute top-1/2 left-1/4 w-48 h-48 bg-purple-200 rounded-full opacity-40 animate-blob animation-delay-4000"></div>
            <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-sky-200 rounded-full opacity-40 animate-blob animation-delay-6000"></div>


            <main className="relative z-10 flex flex-col items-center justify-center text-center p-4">
                <div className="bg-white/50 backdrop-blur-xl rounded-2xl shadow-lg p-8 max-w-md w-full transition-all duration-300 hover:shadow-2xl">
                    <div className="flex justify-center mb-6">
                        <Logo />
                    </div>
                    <h1 className="text-3xl font-bold text-gray-800 font-headline mb-2">
                        Welcome Back
                    </h1>
                    <p className="text-gray-500 mb-8 font-body">
                        Transforming Your Digital Future
                    </p>

                    <button
                        onClick={signIn}
                        className="w-full bg-white flex items-center justify-center gap-3 text-gray-700 font-semibold py-3 px-4 rounded-lg border border-gray-200 shadow-sm hover:shadow-md hover:scale-105 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                    >
                        <GoogleIcon />
                        Continue with Google
                    </button>

                    <div className="my-6">
                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-200"></div>
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-2 bg-white/0 text-gray-400 font-medium tracking-wider">
                                    SECURE & PRIVATE
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-center items-center text-xs text-gray-400 space-x-4">
                        <a href="#" className="hover:text-primary transition-colors">Privacy Policy</a>
                        <div className="h-4 border-l border-gray-300"></div>
                        <a href="#" className="hover:text-primary transition-colors">Terms of Service</a>
                    </div>
                </div>

                <footer className="mt-8 text-gray-400 text-sm">
                    Join thousands of users worldwide
                </footer>
            </main>
        </div>
    );
}
