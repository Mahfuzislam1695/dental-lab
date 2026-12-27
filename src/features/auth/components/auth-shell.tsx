import Image from "next/image";

import { LottiePlayer } from "@/components/shared/lottie-player";
import { ThemeMenu } from "@/components/shared/theme-menu";

interface AuthShellProps {
  /** One line below the product name that says what the page is for. */
  subtitle: string;
  children: React.ReactNode;
}

/** The split layout of the public account pages: artwork on the left, the form on the right. */
export function AuthShell({ subtitle, children }: AuthShellProps) {
  return (
    <div className="relative flex min-h-screen overflow-hidden">
      <ThemeMenu className="absolute top-3 right-3 z-20 border border-rule" />
      <div className="flex min-w-0 flex-auto flex-col items-center bg-surface sm:flex-row sm:justify-center">
        <div
          className="relative hidden h-full flex-auto items-center justify-center overflow-hidden bg-violet-900 bg-cover bg-no-repeat p-10 sm:w-1/2 md:flex xl:w-3/5"
          style={{ backgroundImage: "url(/assets/dentalLab.jpg)" }}
        >
          <div
            aria-hidden
            className="absolute inset-0 bg-linear-to-b from-indigo-600 to-blue-500 opacity-85"
          />
          <LottiePlayer
            src="/assets/lottie/login-hero.json"
            autoplay
            loop
            aria-hidden
            className="relative z-10 aspect-square w-full max-w-2xl"
          />
        </div>

        <main className="w-full bg-surface px-8 py-4 sm:w-auto sm:rounded-lg md:flex md:min-h-screen md:w-2/5 md:items-center md:justify-center md:rounded-none md:p-10">
          <div className="w-full max-w-md">
            <div className="flex items-center justify-center">
              <Image
                src="/assets/tooth.png"
                alt=""
                width={80}
                height={80}
                priority
                className="mt-2.5 h-20 w-auto"
              />
            </div>
            <div className="text-center">
              <h1 className="mt-6 text-3xl font-bold text-gray-900">DENTAL LAB</h1>
              <p className="mt-2 text-sm text-gray-500">{subtitle}</p>
            </div>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
