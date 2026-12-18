// One import per icon: the package's barrel would pull every icon (2 MB+) into the web bundle.
import ArrowDown from 'lucide-react-native/icons/arrow-down';
import ArrowLeftRight from 'lucide-react-native/icons/arrow-left-right';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import ArrowUpDown from 'lucide-react-native/icons/arrow-up-down';
import BatteryFull from 'lucide-react-native/icons/battery-full';
import Bell from 'lucide-react-native/icons/bell';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Camera from 'lucide-react-native/icons/camera';
import ChartPie from 'lucide-react-native/icons/chart-pie';
import Check from 'lucide-react-native/icons/check';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Circle from 'lucide-react-native/icons/circle';
import CircleAlert from 'lucide-react-native/icons/circle-exclamation-point';
import CircleArrowDown from 'lucide-react-native/icons/circle-arrow-down';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleUserRound from 'lucide-react-native/icons/circle-user-round';
import Clock from 'lucide-react-native/icons/clock';
import Cloud from 'lucide-react-native/icons/cloud';
import CloudDownload from 'lucide-react-native/icons/cloud-download';
import Coffee from 'lucide-react-native/icons/coffee';
import Copy from 'lucide-react-native/icons/copy';
import CreditCard from 'lucide-react-native/icons/credit-card';
import Download from 'lucide-react-native/icons/download';
import Fingerprint from 'lucide-react-native/icons/fingerprint-pattern';
import Settings from 'lucide-react-native/icons/settings';
import Gauge from 'lucide-react-native/icons/gauge';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import Gift from 'lucide-react-native/icons/gift';
import Globe from 'lucide-react-native/icons/globe';
import Headset from 'lucide-react-native/icons/headset';
import Info from 'lucide-react-native/icons/info';
import KeyRound from 'lucide-react-native/icons/key-round';
import Leaf from 'lucide-react-native/icons/leaf';
import Lightbulb from 'lucide-react-native/icons/lightbulb';
import LifeBuoy from 'lucide-react-native/icons/life-buoy';
import Lock from 'lucide-react-native/icons/lock';
import LogOut from 'lucide-react-native/icons/log-out';
import type { LucideIcon } from 'lucide-react-native';
import Mail from 'lucide-react-native/icons/mail';
import MessageSquareMore from 'lucide-react-native/icons/message-square-more';
import MessagesSquare from 'lucide-react-native/icons/messages-square';
import Microchip from 'lucide-react-native/icons/microchip';
import PackageCheck from 'lucide-react-native/icons/package-check';
import Phone from 'lucide-react-native/icons/phone';
import Plane from 'lucide-react-native/icons/plane';
import Plus from 'lucide-react-native/icons/plus';
import QrCode from 'lucide-react-native/icons/qr-code';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Repeat from 'lucide-react-native/icons/repeat';
import ScanBarcode from 'lucide-react-native/icons/scan-barcode';
import ScanFace from 'lucide-react-native/icons/scan-face';
import Share from 'lucide-react-native/icons/share';
import ShoppingBag from 'lucide-react-native/icons/shopping-bag';
import Signal from 'lucide-react-native/icons/signal';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Sparkle from 'lucide-react-native/icons/sparkle';
import Star from 'lucide-react-native/icons/star';
import Tag from 'lucide-react-native/icons/tag';
import Ticket from 'lucide-react-native/icons/ticket';
import Trash2 from 'lucide-react-native/icons/trash';
import Truck from 'lucide-react-native/icons/truck';
import Undo2 from 'lucide-react-native/icons/undo-2';
import User from 'lucide-react-native/icons/user';
import Users from 'lucide-react-native/icons/users';
import Wallet from 'lucide-react-native/icons/wallet';
import Wifi from 'lucide-react-native/icons/wifi';
import X from 'lucide-react-native/icons/x';
import Zap from 'lucide-react-native/icons/zap';

import { Platform } from 'react-native';

import { type Palette, useColors } from '@/theme';

/** Hide from assistive tech without leaking native-only props onto web DOM nodes. */
const HIDDEN = Platform.OS === 'web' ? { 'aria-hidden': true } : { accessibilityElementsHidden: true, importantForAccessibility: 'no' as const };

/** One icon family (Lucide), keyed by the names screens use. "-outline" suffixes are ignored. */
const ICONS: Record<string, LucideIcon> = {
  add: Plus,
  airplane: Plane,
  'alert-circle': CircleAlert,
  'arrow-down': ArrowDown,
  'arrow-down-circle': CircleArrowDown,
  'arrow-forward': ArrowRight,
  'arrow-up': ArrowUp,
  'bag-add': ShoppingBag,
  'bag-check': PackageCheck,
  barcode: ScanBarcode,
  'battery-full': BatteryFull,
  bell: Bell,
  bulb: Lightbulb,
  cafe: Coffee,
  calendar: CalendarDays,
  call: Phone,
  camera: Camera,
  card: CreditCard,
  cellular: Signal,
  'chatbox-ellipses': MessageSquareMore,
  chatbubbles: MessagesSquare,
  checkmark: Check,
  'checkmark-circle': CircleCheck,
  'chevron-back': ChevronLeft,
  'chevron-forward': ChevronRight,
  close: X,
  cloud: Cloud,
  'cloud-download': CloudDownload,
  copy: Copy,
  download: Download,
  'finger-print': Fingerprint,
  settings: Settings,
  flash: Zap,
  gift: Gift,
  globe: Globe,
  grid: LayoutGrid,
  'hardware-chip': Microchip,
  headset: Headset,
  'help-buoy': LifeBuoy,
  'information-circle': Info,
  key: KeyRound,
  leaf: Leaf,
  'lock-closed': Lock,
  'log-out': LogOut,
  mail: Mail,
  notifications: Bell,
  options: SlidersHorizontal,
  people: Users,
  'person-circle': CircleUserRound,
  person: User,
  'phone-portrait': Smartphone,
  'pie-chart': ChartPie,
  pricetag: Tag,
  'qr-code': QrCode,
  refresh: RefreshCw,
  repeat: Repeat,
  scan: ScanFace,
  share: Share,
  sparkle: Sparkle,
  speedometer: Gauge,
  star: Star,
  'swap-horizontal': ArrowLeftRight,
  'swap-vertical': ArrowUpDown,
  ticket: Ticket,
  time: Clock,
  trash: Trash2,
  truck: Truck,
  undo: Undo2,
  wallet: Wallet,
  wifi: Wifi,
};

export type IconName = keyof typeof ICONS;

/** Decorative by default: the control around it carries the label. */
export function Icon({ name, size = 20, c = 'ink', stroke = 1.75 }: { name: string; size?: number; c?: keyof Palette; stroke?: number }) {
  const colors = useColors();
  const key = name.replace(/-outline$/, '');
  const Glyph = ICONS[key] ?? Circle;
  if (__DEV__ && !ICONS[key]) console.warn(`Icon "${name}" has no Lucide mapping`);
  return (
    <Glyph
      size={size}
      color={colors[c]}
      strokeWidth={stroke}
      absoluteStrokeWidth={false}
      {...HIDDEN}
    />
  );
}
