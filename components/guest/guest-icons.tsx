import type { SVGProps } from "react";
import {
  Copy,
  Globe2,
  KeyRound,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  Star,
  Wifi,
  Wrench,
} from "lucide-react";

export * from "@/components/icons";

type IconProps = SVGProps<SVGSVGElement>;
type GuestIconProps = IconProps & { className?: string };

function iconProps({ className = "h-4 w-4", ...props }: GuestIconProps) {
  return { className, strokeWidth: 1.75, "aria-hidden": true as const, ...props };
}

export function WifiIcon(props: IconProps) {
  return <Wifi {...iconProps(props)} />;
}
export function PhoneIcon(props: IconProps) {
  return <Phone {...iconProps(props)} />;
}
export function MessageChatIcon(props: IconProps) {
  return <MessageCircle {...iconProps(props)} />;
}
export function KeyIcon(props: IconProps) {
  return <KeyRound {...iconProps(props)} />;
}
export function MapPinIcon(props: IconProps) {
  return <MapPin {...iconProps(props)} />;
}
export function StarIcon(props: IconProps) {
  return <Star {...iconProps(props)} />;
}
export function GlobeIcon(props: IconProps) {
  return <Globe2 {...iconProps(props)} />;
}
export function QrCodeIcon(props: IconProps) {
  return <QrCode {...iconProps(props)} />;
}
export function CopyIcon(props: IconProps) {
  return <Copy {...iconProps(props)} />;
}
export function WrenchIcon(props: IconProps) {
  return <Wrench {...iconProps(props)} />;
}
