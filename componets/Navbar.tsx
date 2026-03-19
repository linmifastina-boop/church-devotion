"use client";
import { auth, googleProvider } from "@/lib/firebase";
import { signInWithPopup, signOut } from "firebase/auth";
import { useAuthState } from "react-firebase-hooks/auth";
import Link from "next/link";
import { Home, Share2, Users, LogIn, LogOut } from "lucide-react";

export default function Navbar() {
  const [user] = useAuthState(auth);

  return (
    <nav className="fixed bottom-0 w-full bg-white border-t border-gray-200 md:top-0 md:bottom-auto p-4 flex justify-around items-center z-50">
      <Link href="/" className="flex flex-col items-center text-blue-500"><Home size={24} /><span className="text-xs">首頁</span></Link>
      <Link href="/feed" className="flex flex-col items-center text-gray-600"><Users size={24} /><span className="text-xs">分享牆</span></Link>
      <Link href="/create" className="flex flex-col items-center text-gray-600"><Share2 size={24} /><span className="text-xs">分享</span></Link>
      {user ? (
        <button onClick={() => signOut(auth)} className="flex flex-col items-center text-red-400">
          <LogOut size={24} /><span className="text-xs">登出</span>
        </button>
      ) : (
        <button onClick={() => signInWithPopup(auth, googleProvider)} className="flex flex-col items-center text-blue-600">
          <LogIn size={24} /><span className="text-xs">登入</span>
        </button>
      )}
    </nav>
  );
}