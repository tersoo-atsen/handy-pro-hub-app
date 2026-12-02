import Image from 'next/image';

interface AppLogoProps {
  className?: string;
  priority?: boolean;
}

/**
 * Renders the HandyPro Hub brand logo image.
 */
export function AppLogo({ className = 'h-6 w-auto', priority = false }: AppLogoProps) {
  return (
    <Image
      src="/handy_pro_logo_no_white_bg.png"
      alt="HandyPro Hub"
      width={1163}
      height={244}
      priority={priority}
      className={`object-contain ${className}`.trim()}
    />
  );
}
