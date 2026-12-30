import type { SVGProps } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  BedDouble,
  Bell,
  Bike,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ConciergeBell,
  ExternalLink,
  FileCheck2,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Printer,
  Receipt,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Trash2,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";

type IconProps = SVGProps<SVGSVGElement>;

export function DeskIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <LayoutDashboard strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function CalendarIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <CalendarDays strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function EventsIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <CalendarCheck strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function GridCalendarIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <CalendarRange strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function BedIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <BedDouble strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function UsersIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Users strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function UtensilsIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <UtensilsCrossed strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function SparkleCleanIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <ConciergeBell strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function ReceiptIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Receipt strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function FileCheckIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <FileCheck2 strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function ClockBadgeIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Clock strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function SettingsIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Settings strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function ShieldIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Shield strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function BellIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Bell strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function AlertTriangleIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <AlertTriangle strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function WalletIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Wallet strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function CheckCircleIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <CheckCircle2 strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function ArrowRightIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <ArrowRight strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function MenuIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Menu strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function CloseIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <X strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function PlusIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Plus strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function SearchIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Search strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function PrinterIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Printer strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function TrashIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Trash2 strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function EditIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Pencil strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function ExternalLinkIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <ExternalLink strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function PhoneIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Phone strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function BikeRideIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Bike strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function ShoppingBagIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <ShoppingBag strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function BuildingIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Building2 strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function CheckIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <Check strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function ChevronDownIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <ChevronDown strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function ChevronLeftIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <ChevronLeft strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function ChevronRightIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <ChevronRight strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function MoreHorizontalIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return <MoreHorizontal strokeWidth={1.75} aria-hidden="true" className={className} {...props} />;
}

export function ChevronSortIcon({
  direction,
  className = "h-4 w-4",
}: {
  direction: "asc" | "desc" | null;
  className?: string;
}) {
  if (direction === "asc") {
    return <ArrowUp strokeWidth={1.75} aria-hidden="true" className={className} />;
  }
  if (direction === "desc") {
    return <ArrowDown strokeWidth={1.75} aria-hidden="true" className={className} />;
  }
  return <ArrowUpDown strokeWidth={1.75} aria-hidden="true" className={className} />;
}
