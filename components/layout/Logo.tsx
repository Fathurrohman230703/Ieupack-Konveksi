import Image from "next/image";
import Link from "next/link";

interface LogoProps {
  showSubtitle?: boolean;
  size?: "sm" | "md";
}

export default function Logo({ showSubtitle = false, size = "md" }: LogoProps) {
  const px = size === "sm" ? 32 : 36;

  return (
    <Link href="/" className="flex items-center gap-3">
      <Image
        src="/IeupackLogo.png"
        alt="IEUPACK"
        width={px}
        height={px}
        className="rounded-lg object-contain"
        priority
      />
      <div className="leading-tight">
        <p className="text-base font-bold tracking-tight text-slate-900">IEUPACK</p>
        {showSubtitle && (
          <p className="text-[11px] text-slate-500">Convection Management</p>
        )}
      </div>
    </Link>
  );
}