import Link from "next/link";
import Image from "next/image";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <Image src="/logo.png" alt="" width={180} height={165} className="mx-auto" />
      <h1 className="mt-6 text-4xl text-ink">Properly lost.</h1>
      <p className="mt-3 text-muted">This page doesn't exist or has been moved.</p>
      <Link href="/store" className="btn mt-8">Go to the store</Link>
    </div>
  );
}
