import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="flex flex-col items-center justify-center gap-4">
        <h1 className="sr-only">Page not found</h1>
        <Image
          src="/assets/not-found.jpg"
          alt="404, page not found"
          width={780}
          height={400}
          priority
          className="max-h-100 w-auto max-w-full"
        />
        <Link
          href="/"
          className="rounded-lg bg-azure px-4 py-1 text-white transition-colors hover:bg-azure-hover"
        >
          Back To Home
        </Link>
      </div>
    </main>
  );
}
