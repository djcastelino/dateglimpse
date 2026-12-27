import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import objectsData from '../data/objects.json';
import {ObjectDominoStory} from '../types/playground';
import {navigate} from '../utils/router';
import {dateKeyToPath} from '../utils/dateSlugs';
import {SITE, syncPageSeo} from '../utils/seo';
import {playDominoClack, playSuccessChime} from '../utils/sfx';
import {trackEvent} from '../utils/analytics';
import {RoomSandBanner} from '../components/RoomSandBanner';

const OBJECTS = objectsData as ObjectDominoStory[];

function inferObjectTheme(obj: ObjectDominoStory): string {
  if (obj.theme) return obj.theme;
  if (['nutmeg', 'salt', 'coffee', 'pizza', 'tea', 'potato', 'chocolate'].includes(obj.slug)) {
    return 'Food & Spice';
  }
  if (['shipping-container', 'bicycle', 'compass', 'rubber', 'barbed-wire'].includes(obj.slug)) {
    return 'Trade & Travel';
  }
  if (['glass', 'printing-press', 'penicillin', 'transistor', 'plastic', 'clock', 'concrete', 'refrigerator', 'gunpowder'].includes(obj.slug)) {
    return 'Tech & Tools';
  }
  return 'Culture & Ideas';
}

function ObjectShelfIcon({icon, color, name}: {icon: string; color: string; name?: string}) {
  switch (icon) {
    case 'nutmeg':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <ellipse cx="40" cy="42" rx="22" ry="27" transform="rotate(-18 40 42)" fill={color} opacity="0.16" />
          <ellipse cx="40" cy="42" rx="16" ry="22" transform="rotate(-18 40 42)" fill={color} />
          <path d="M31 28 C38 35, 36 51, 47 58" stroke="#faf9f7" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.7" />
          <path d="M40 24 C45 34, 43 44, 52 50" stroke="#daaf4c" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.85" />
        </svg>
      );
    case 'salt':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="20" y="28" width="26" height="26" rx="3" transform="rotate(-12 33 41)" fill="#ffffff" stroke={color} strokeWidth="2.5" />
          <rect x="38" y="34" width="22" height="22" rx="3" transform="rotate(14 49 45)" fill={color} opacity="0.16" stroke={color} strokeWidth="2.2" />
          <rect x="32" y="16" width="16" height="16" rx="2" transform="rotate(24 40 24)" fill="#faf9f7" stroke={color} strokeWidth="2" />
        </svg>
      );
    case 'glass':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <polygon points="40,12 66,58 14,58" fill={color} opacity="0.14" stroke={color} strokeWidth="2.6" strokeLinejoin="round" />
          <line x1="28" y1="36" x2="48" y2="54" stroke="#faf9f7" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="52" y1="34" x2="72" y2="28" stroke="#daaf4c" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="55" y1="42" x2="72" y2="42" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'container':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="10" y="24" width="60" height="34" rx="3" fill={color} opacity="0.16" stroke={color} strokeWidth="2.5" />
          {[20, 30, 40, 50, 60].map((x) => (
            <line key={x} x1={x} y1="28" x2={x} y2="54" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          ))}
          <rect x="10" y="20" width="8" height="4" rx="1" fill="#141413" />
          <rect x="62" y="20" width="8" height="4" rx="1" fill="#141413" />
        </svg>
      );
    case 'bicycle':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <circle cx="22" cy="50" r="13" fill="none" stroke={color} strokeWidth="2.8" />
          <circle cx="58" cy="50" r="13" fill="none" stroke={color} strokeWidth="2.8" />
          <path d="M22 50 L36 32 L54 32 L58 50 M36 32 L40 50 L22 50 M40 50 L54 32" fill="none" stroke="#141413" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="52" y1="27" x2="60" y2="27" stroke="#daaf4c" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'coffee':
    case 'tea':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M18 32 H54 V50 C54 58 47 64 36 64 C25 64 18 58 18 50 Z" fill={color} opacity="0.16" stroke={color} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M54 36 H60 C65 36 65 49 60 49 H54" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M28 24 C26 19, 30 16, 28 12 M38 24 C36 19, 40 16, 38 12 M48 24 C46 19, 50 16, 48 12" fill="none" stroke="#daaf4c" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'pizza':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M16 62 L40 14 L64 62 Z" fill={color} opacity="0.14" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M14 58 Q40 68 66 58" fill="none" stroke="#daaf4c" strokeWidth="6" strokeLinecap="round" />
          <circle cx="40" cy="36" r="4.5" fill={color} />
          <circle cx="32" cy="48" r="4.2" fill={color} />
          <circle cx="49" cy="49" r="4" fill={color} />
        </svg>
      );
    case 'denim':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M24 14 H56 L58 66 H44 L40 38 L36 66 H22 Z" fill={color} opacity="0.18" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="25" y1="22" x2="55" y2="22" stroke="#daaf4c" strokeWidth="2.2" strokeDasharray="3 3" />
          <circle cx="29" cy="28" r="2.2" fill="#daaf4c" />
          <circle cx="51" cy="28" r="2.2" fill="#daaf4c" />
        </svg>
      );
    case 'paper':
    case 'printing-press':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="18" y="12" width="44" height="56" rx="4" fill={color} opacity="0.12" stroke={color} strokeWidth="2.5" />
          {[24, 34, 44, 54].map((y) => (
            <line key={y} x1="26" y1={y} x2={y === 54 ? 44 : 54} y2={y} stroke="#141413" strokeWidth="2.6" strokeLinecap="round" />
          ))}
          <rect x="26" y="18" width="14" height="3" fill="#daaf4c" />
        </svg>
      );
    case 'silk':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M16 56 C24 18, 56 18, 64 56" fill={color} opacity="0.15" stroke={color} strokeWidth="2.5" />
          <path d="M22 60 C30 28, 50 28, 58 60" fill="none" stroke="#daaf4c" strokeWidth="2.5" />
          <circle cx="40" cy="44" r="6" fill={color} />
        </svg>
      );
    case 'potato':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <ellipse cx="40" cy="42" rx="26" ry="18" transform="rotate(-14 40 42)" fill={color} opacity="0.18" stroke={color} strokeWidth="2.5" />
          <circle cx="29" cy="39" r="2.2" fill={color} />
          <circle cx="45" cy="36" r="2" fill={color} />
          <circle cx="52" cy="47" r="2.4" fill={color} />
          <circle cx="36" cy="49" r="1.8" fill={color} />
        </svg>
      );
    case 'rubber':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <circle cx="40" cy="40" r="24" fill={color} opacity="0.14" stroke={color} strokeWidth="5" />
          <circle cx="40" cy="40" r="11" fill="#ffffff" stroke="#141413" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="4" fill="#daaf4c" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <circle cx="40" cy="40" r="25" fill={color} opacity="0.1" stroke={color} strokeWidth="2.5" />
          <polygon points="40,18 46,40 40,44 34,40" fill="#9a3412" />
          <polygon points="40,62 46,40 40,36 34,40" fill="#141413" />
          <circle cx="40" cy="40" r="3.2" fill="#daaf4c" />
        </svg>
      );
    case 'gunpowder':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <circle cx="36" cy="46" r="19" fill={color} opacity="0.2" stroke={color} strokeWidth="2.6" />
          <path d="M46 31 L56 18 M56 18 L64 20 M56 18 L59 10" stroke="#daaf4c" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="59" cy="14" r="3.5" fill="#9a3412" />
        </svg>
      );
    case 'chocolate':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="18" y="16" width="44" height="48" rx="4" fill={color} opacity="0.2" stroke={color} strokeWidth="2.5" />
          <line x1="40" y1="16" x2="40" y2="64" stroke={color} strokeWidth="2.2" />
          <line x1="18" y1="32" x2="62" y2="32" stroke={color} strokeWidth="2.2" />
          <line x1="18" y1="48" x2="62" y2="48" stroke={color} strokeWidth="2.2" />
        </svg>
      );
    case 'penicillin':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="16" y="29" width="48" height="22" rx="11" transform="rotate(-32 40 40)" fill={color} opacity="0.18" stroke={color} strokeWidth="2.5" />
          <line x1="34" y1="31" x2="46" y2="49" stroke={color} strokeWidth="2.5" />
        </svg>
      );
    case 'transistor':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="24" y="20" width="32" height="24" rx="4" fill={color} opacity="0.18" stroke={color} strokeWidth="2.5" />
          <line x1="31" y1="44" x2="31" y2="62" stroke="#141413" strokeWidth="2.6" />
          <line x1="40" y1="44" x2="40" y2="62" stroke="#daaf4c" strokeWidth="2.6" />
          <line x1="49" y1="44" x2="49" y2="62" stroke="#141413" strokeWidth="2.6" />
          <circle cx="40" cy="32" r="5" fill={color} />
        </svg>
      );
    case 'plastic':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <polygon points="40,14 60,26 60,48 40,60 20,48 20,26" fill={color} opacity="0.14" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="40" cy="14" r="3.5" fill={color} />
          <circle cx="60" cy="26" r="3.5" fill="#daaf4c" />
          <circle cx="20" cy="48" r="3.5" fill="#141413" />
        </svg>
      );
    case 'clock':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <circle cx="40" cy="42" r="23" fill={color} opacity="0.1" stroke={color} strokeWidth="2.8" />
          <line x1="40" y1="42" x2="40" y2="27" stroke="#141413" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="40" y1="42" x2="52" y2="46" stroke="#daaf4c" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="40" cy="42" r="3" fill={color} />
        </svg>
      );
    case 'soap':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="16" y="34" width="44" height="24" rx="10" fill={color} opacity="0.16" stroke={color} strokeWidth="2.5" />
          <circle cx="52" cy="22" r="7" fill="#ffffff" stroke={color} strokeWidth="2" />
          <circle cx="38" cy="18" r="4.5" fill="#ffffff" stroke="#daaf4c" strokeWidth="2" />
        </svg>
      );
    case 'concrete':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M16 58 Q40 16 64 58 Z" fill={color} opacity="0.16" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="12" y1="58" x2="68" y2="58" stroke="#141413" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="28" r="5" fill="#faf9f7" stroke="#daaf4c" strokeWidth="2" />
        </svg>
      );
    case 'refrigerator':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="22" y="12" width="36" height="56" rx="5" fill={color} opacity="0.14" stroke={color} strokeWidth="2.6" />
          <line x1="22" y1="34" x2="58" y2="34" stroke={color} strokeWidth="2.4" />
          <line x1="29" y1="22" x2="29" y2="28" stroke="#141413" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="29" y1="42" x2="29" y2="52" stroke="#141413" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'barbed-wire':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <line x1="10" y1="40" x2="70" y2="40" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M24 28 L32 52 M32 28 L24 52 M48 28 L56 52 M56 28 L48 52" stroke="#141413" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'music':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <line x1="14" y1="26" x2="66" y2="26" stroke="#d6d3cd" strokeWidth="1.6" />
          <line x1="14" y1="36" x2="66" y2="36" stroke="#d6d3cd" strokeWidth="1.6" />
          <line x1="14" y1="46" x2="66" y2="46" stroke="#d6d3cd" strokeWidth="1.6" />
          <line x1="14" y1="56" x2="66" y2="56" stroke="#d6d3cd" strokeWidth="1.6" />
          <path d="M32 50 V22 L54 16 V44" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="26" cy="51" rx="7" ry="5" transform="rotate(-18 26 51)" fill={color} />
          <ellipse cx="48" cy="45" rx="7" ry="5" transform="rotate(-18 48 45)" fill="#daaf4c" stroke={color} strokeWidth="2" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M16 18 C16 14 20 12 24 12 H60 V62 H24 C20 62 16 64 16 66 Z" fill={color} opacity="0.16" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M16 62 C16 58 20 56 24 56 H60 V66 H24 C20 66 16 64 16 62 Z" fill="#ffffff" stroke={color} strokeWidth="2.2" />
          <line x1="28" y1="24" x2="50" y2="24" stroke="#daaf4c" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="28" y1="34" x2="48" y2="34" stroke="#141413" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="28" y1="43" x2="44" y2="43" stroke="#141413" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'sugar':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="18" y="34" width="24" height="24" rx="3" transform="rotate(-10 30 46)" fill="#ffffff" stroke={color} strokeWidth="2.5" />
          <rect x="38" y="30" width="24" height="24" rx="3" transform="rotate(12 50 42)" fill={color} opacity="0.16" stroke={color} strokeWidth="2.4" />
          <rect x="28" y="16" width="18" height="18" rx="3" transform="rotate(18 37 25)" fill="#faf9f7" stroke="#daaf4c" strokeWidth="2.2" />
        </svg>
      );
    case 'pepper':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <circle cx="30" cy="48" r="10" fill={color} opacity="0.88" />
          <circle cx="50" cy="46" r="10" fill="#141413" />
          <circle cx="40" cy="30" r="10" fill={color} />
          <circle cx="27" cy="44" r="2.2" fill="#faf9f7" opacity="0.6" />
          <circle cx="47" cy="42" r="2.2" fill="#faf9f7" opacity="0.6" />
          <circle cx="37" cy="26" r="2.2" fill="#daaf4c" />
        </svg>
      );
    case 'olive':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M18 58 Q38 38 62 20" stroke="#141413" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M44 33 C42 20, 56 16, 62 20 C56 30, 50 34, 44 33 Z" fill={color} opacity="0.35" stroke={color} strokeWidth="2" />
          <ellipse cx="32" cy="42" rx="9" ry="12" transform="rotate(-22 32 42)" fill={color} />
          <ellipse cx="47" cy="51" rx="8" ry="11" transform="rotate(20 47 51)" fill={color} opacity="0.8" />
          <circle cx="30" cy="39" r="2" fill="#faf9f7" opacity="0.6" />
        </svg>
      );
    case 'vanilla':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M22 60 C28 38, 42 26, 56 16" stroke={color} strokeWidth="5.5" fill="none" strokeLinecap="round" />
          <path d="M32 62 C40 44, 52 34, 64 24" stroke="#141413" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <circle cx="24" cy="26" r="6" fill="#daaf4c" opacity="0.3" stroke="#daaf4c" strokeWidth="2" />
          <circle cx="24" cy="26" r="2.2" fill="#daaf4c" />
        </svg>
      );
    case 'bread':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M16 48 C16 26, 64 26, 64 48 L60 58 H20 Z" fill={color} opacity="0.2" stroke={color} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M28 34 L34 46 M40 31 L44 45 M52 35 L54 45" stroke="#daaf4c" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="18" y1="58" x2="62" y2="58" stroke="#141413" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'corn':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <ellipse cx="40" cy="36" rx="13" ry="22" fill={color} opacity="0.28" stroke={color} strokeWidth="2.5" />
          <path d="M28 28 H52 M27 36 H53 M28 44 H52 M36 16 V56 M44 16 V56" stroke={color} strokeWidth="1.8" opacity="0.7" />
          <path d="M40 64 C24 58, 22 44, 27 38 C32 48, 36 55, 40 64 Z" fill="#4d7c0f" opacity="0.75" />
          <path d="M40 64 C56 58, 58 44, 53 38 C48 48, 44 55, 40 64 Z" fill="#4d7c0f" opacity="0.75" />
        </svg>
      );
    case 'steam':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="16" y="34" width="44" height="22" rx="6" fill={color} opacity="0.18" stroke={color} strokeWidth="2.6" />
          <rect x="22" y="20" width="10" height="14" fill="#141413" />
          <circle cx="26" cy="14" r="4" fill="#daaf4c" opacity="0.7" />
          <circle cx="34" cy="11" r="3" fill="#daaf4c" opacity="0.45" />
          <circle cx="26" cy="58" r="7" fill="#ffffff" stroke="#141413" strokeWidth="2.5" />
          <circle cx="50" cy="58" r="7" fill="#ffffff" stroke="#141413" strokeWidth="2.5" />
        </svg>
      );
    case 'railway':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <line x1="16" y1="64" x2="34" y2="16" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="64" y1="64" x2="46" y2="16" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="16" y1="56" x2="64" y2="56" stroke="#141413" strokeWidth="3" strokeLinecap="round" />
          <line x1="22" y1="44" x2="58" y2="44" stroke="#141413" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="27" y1="32" x2="53" y2="32" stroke="#141413" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="31" y1="22" x2="49" y2="22" stroke="#daaf4c" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'stamp':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="20" y="14" width="40" height="52" rx="2" fill={color} opacity="0.14" stroke={color} strokeWidth="2.5" strokeDasharray="4 3" />
          <rect x="26" y="20" width="28" height="40" fill="#ffffff" stroke={color} strokeWidth="2" />
          <circle cx="40" cy="36" r="8" fill={color} opacity="0.7" />
          <line x1="30" y1="52" x2="50" y2="52" stroke="#daaf4c" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'lighthouse':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <polygon points="32,64 36,24 44,24 48,64" fill={color} opacity="0.18" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="34" y="16" width="12" height="8" rx="1" fill="#daaf4c" stroke="#141413" strokeWidth="2" />
          <polygon points="33,16 40,9 47,16" fill={color} />
          <line x1="12" y1="16" x2="31" y2="20" stroke="#daaf4c" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="68" y1="16" x2="49" y2="20" stroke="#daaf4c" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="18" y1="64" x2="62" y2="64" stroke="#141413" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'atlas':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <circle cx="40" cy="40" r="24" fill={color} opacity="0.12" stroke={color} strokeWidth="2.5" />
          <ellipse cx="40" cy="40" rx="11" ry="24" fill="none" stroke={color} strokeWidth="2" />
          <line x1="16" y1="40" x2="64" y2="40" stroke="#daaf4c" strokeWidth="2.2" />
          <line x1="20" y1="28" x2="60" y2="28" stroke={color} strokeWidth="1.6" opacity="0.7" />
          <line x1="20" y1="52" x2="60" y2="52" stroke={color} strokeWidth="1.6" opacity="0.7" />
        </svg>
      );
    case 'stirrup':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="36" y="12" width="8" height="12" rx="2" fill={color} />
          <path d="M40 24 C24 26, 20 44, 22 60 H58 C60 44, 56 26, 40 24 Z" fill={color} opacity="0.14" stroke={color} strokeWidth="3.2" strokeLinejoin="round" />
          <line x1="20" y1="60" x2="60" y2="60" stroke="#141413" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'coin':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <circle cx="36" cy="42" r="20" fill={color} opacity="0.22" stroke={color} strokeWidth="2.6" />
          <circle cx="36" cy="42" r="13" fill="none" stroke="#daaf4c" strokeWidth="2" strokeDasharray="3 2" />
          <circle cx="48" cy="34" r="15" fill="#faf9f7" stroke={color} strokeWidth="2.4" />
          <text x="48" y="39" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontSize="14" fontWeight="700" fill={color}>I</text>
        </svg>
      );
    case 'eyeglasses':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <circle cx="24" cy="42" r="13" fill={color} opacity="0.14" stroke={color} strokeWidth="2.8" />
          <circle cx="56" cy="42" r="13" fill={color} opacity="0.14" stroke={color} strokeWidth="2.8" />
          <path d="M37 40 Q40 34 43 40" fill="none" stroke="#141413" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="11" y1="38" x2="8" y2="30" stroke="#141413" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="69" y1="38" x2="72" y2="30" stroke="#141413" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'elevator':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="20" y="16" width="40" height="48" rx="4" fill={color} opacity="0.12" stroke={color} strokeWidth="2.6" />
          <line x1="40" y1="26" x2="40" y2="64" stroke="#141413" strokeWidth="2.2" />
          <line x1="20" y1="26" x2="60" y2="26" stroke={color} strokeWidth="2.2" />
          <path d="M34 21 L40 16 L46 21" fill="none" stroke="#daaf4c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="40" y1="8" x2="40" y2="16" stroke="#141413" strokeWidth="2.2" />
        </svg>
      );
    case 'battery':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="14" y="26" width="48" height="28" rx="4" fill={color} opacity="0.16" stroke={color} strokeWidth="2.6" />
          <rect x="62" y="34" width="6" height="12" rx="1.5" fill="#141413" />
          <rect x="21" y="32" width="14" height="16" rx="2" fill={color} />
          <rect x="39" y="32" width="14" height="16" rx="2" fill="#daaf4c" />
        </svg>
      );
    case 'lightbulb':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M40 14 C26 14 20 26 24 38 C27 45 31 48 31 54 H49 C49 48 53 45 56 38 C60 26 54 14 40 14 Z" fill={color} opacity="0.2" stroke={color} strokeWidth="2.6" strokeLinejoin="round" />
          <line x1="32" y1="59" x2="48" y2="59" stroke="#141413" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="35" y1="65" x2="45" y2="65" stroke="#141413" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M35 38 L40 28 L45 38" fill="none" stroke="#daaf4c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'mirror':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <ellipse cx="40" cy="38" rx="18" ry="24" fill={color} opacity="0.14" stroke={color} strokeWidth="3.2" />
          <line x1="30" y1="48" x2="48" y2="24" stroke="#faf9f7" strokeWidth="3" strokeLinecap="round" />
          <line x1="36" y1="54" x2="52" y2="34" stroke="#daaf4c" strokeWidth="2" strokeLinecap="round" />
          <line x1="28" y1="66" x2="52" y2="66" stroke="#141413" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'pencil':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <g transform="rotate(-40 40 40)">
            <rect x="14" y="33" width="44" height="14" rx="2" fill={color} opacity="0.28" stroke={color} strokeWidth="2.4" />
            <polygon points="58,33 70,40 58,47" fill="#faf9f7" stroke="#141413" strokeWidth="2.2" strokeLinejoin="round" />
            <polygon points="65,37 70,40 65,43" fill="#141413" />
            <rect x="10" y="33" width="8" height="14" rx="2" fill="#daaf4c" stroke="#141413" strokeWidth="2" />
          </g>
        </svg>
      );
    case 'porcelain':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M32 16 H48 L45 24 C56 30, 58 50, 48 62 H32 C22 50, 24 30, 35 24 Z" fill="#ffffff" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M26 42 Q40 48 54 42" fill="none" stroke={color} strokeWidth="2.4" />
          <circle cx="40" cy="36" r="3" fill={color} opacity="0.7" />
        </svg>
      );
    case 'chess':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M24 62 H56 L52 54 H28 Z" fill={color} />
          <path d="M32 54 C30 40, 32 30, 40 20 C48 20, 52 28, 46 36 L52 40 L45 45 C47 48, 48 51, 48 54 Z" fill={color} opacity="0.22" stroke={color} strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="42" cy="27" r="2" fill="#daaf4c" />
        </svg>
      );
    case 'cards':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="18" y="18" width="32" height="44" rx="4" transform="rotate(-10 34 40)" fill="#ffffff" stroke="#141413" strokeWidth="2.2" />
          <rect x="30" y="18" width="32" height="44" rx="4" transform="rotate(8 46 40)" fill={color} opacity="0.12" stroke={color} strokeWidth="2.5" />
          <polygon points="46,30 53,40 46,50 39,40" fill={color} />
        </svg>
      );
    case 'calendar':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="16" y="20" width="48" height="44" rx="5" fill={color} opacity="0.12" stroke={color} strokeWidth="2.5" />
          <rect x="16" y="20" width="48" height="12" rx="4" fill={color} />
          <line x1="28" y1="13" x2="28" y2="24" stroke="#141413" strokeWidth="3" strokeLinecap="round" />
          <line x1="52" y1="13" x2="52" y2="24" stroke="#141413" strokeWidth="3" strokeLinecap="round" />
          <text x="40" y="53" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="16" fontWeight="700" fill="#141413">15</text>
        </svg>
      );
    case 'spice-bark':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="16" y="34" width="48" height="12" rx="6" transform="rotate(-24 40 40)" fill={color} opacity="0.24" stroke={color} strokeWidth="2.6" />
          <rect x="16" y="34" width="48" height="12" rx="6" transform="rotate(18 40 40)" fill={color} opacity="0.18" stroke="#141413" strokeWidth="2.2" />
          <circle cx="56" cy="24" r="4" fill="#daaf4c" />
        </svg>
      );
    case 'saffron':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M40 60 C24 52, 22 30, 40 20 C58 30, 56 52, 40 60 Z" fill={color} opacity="0.14" stroke={color} strokeWidth="2.2" />
          <path d="M40 58 C36 42, 30 30, 24 18 M40 58 C40 42, 40 28, 40 14 M40 58 C44 42, 50 30, 56 18" stroke="#b91c1c" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <circle cx="24" cy="18" r="2.5" fill="#daaf4c" />
          <circle cx="40" cy="14" r="2.5" fill="#daaf4c" />
          <circle cx="56" cy="18" r="2.5" fill="#daaf4c" />
        </svg>
      );
    case 'garlic':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M40 16 C40 24, 18 32, 18 48 C18 60, 28 64, 40 64 C52 64, 62 60, 62 48 C62 32, 40 24, 40 16 Z" fill={color} opacity="0.14" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M40 24 C34 36, 32 50, 34 62 M40 24 C46 36, 48 50, 46 62" stroke={color} strokeWidth="2" fill="none" />
          <line x1="36" y1="64" x2="44" y2="64" stroke="#141413" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'grain':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M40 66 V18" stroke="#141413" strokeWidth="2.6" strokeLinecap="round" />
          {[24, 35, 46].map((y) => (
            <g key={y}>
              <ellipse cx="32" cy={y} rx="8" ry="4.5" transform={`rotate(-30 32 ${y})`} fill={color} opacity="0.32" stroke={color} strokeWidth="2" />
              <ellipse cx="48" cy={y} rx="8" ry="4.5" transform={`rotate(30 48 ${y})`} fill={color} opacity="0.32" stroke={color} strokeWidth="2" />
            </g>
          ))}
        </svg>
      );
    case 'cheese':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <polygon points="14,52 54,22 66,52" fill={color} opacity="0.22" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="14" y="52" width="52" height="12" rx="2" fill={color} opacity="0.3" stroke={color} strokeWidth="2.4" />
          <circle cx="38" cy="46" r="4" fill="#faf9f7" stroke={color} strokeWidth="1.6" />
          <circle cx="52" cy="48" r="2.8" fill="#faf9f7" stroke={color} strokeWidth="1.6" />
          <circle cx="28" cy="58" r="2.4" fill="#faf9f7" />
        </svg>
      );
    case 'wine':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M26 16 H54 V34 C54 44 48 50 40 50 C32 50 26 44 26 34 Z" fill={color} opacity="0.16" stroke={color} strokeWidth="2.5" />
          <path d="M28 34 H52 C52 42 47 48 40 48 C33 48 28 42 28 34 Z" fill={color} opacity="0.65" />
          <line x1="40" y1="50" x2="40" y2="66" stroke="#141413" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="28" y1="66" x2="52" y2="66" stroke="#141413" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'beer':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="20" y="28" width="32" height="36" rx="4" fill={color} opacity="0.24" stroke={color} strokeWidth="2.6" />
          <path d="M52 34 H58 C64 34 64 52 58 52 H52" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="28" cy="24" r="6" fill="#faf9f7" stroke="#daaf4c" strokeWidth="2" />
          <circle cx="38" cy="21" r="7" fill="#faf9f7" stroke="#daaf4c" strokeWidth="2" />
          <circle cx="48" cy="25" r="5.5" fill="#faf9f7" stroke="#daaf4c" strokeWidth="2" />
        </svg>
      );
    case 'chili':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M20 56 C38 60, 56 48, 56 26 C46 28, 36 42, 20 56 Z" fill={color} opacity="0.28" stroke={color} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M54 27 C58 18, 62 16, 66 16" fill="none" stroke="#4d7c0f" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'tomato':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <circle cx="40" cy="44" r="21" fill={color} opacity="0.26" stroke={color} strokeWidth="2.6" />
          <path d="M32 24 L40 16 L48 24 L42 26 L40 32 L38 26 Z" fill="#4d7c0f" stroke="#141413" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M28 40 Q32 34 38 36" fill="none" stroke="#faf9f7" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
        </svg>
      );
    case 'ice-cream':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <polygon points="28,38 52,38 40,68" fill="#daaf4c" opacity="0.3" stroke="#b45309" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="40" cy="28" r="14" fill={color} opacity="0.24" stroke={color} strokeWidth="2.5" />
          <circle cx="40" cy="18" r="4" fill="#b91c1c" />
        </svg>
      );
    case 'honey':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <polygon points="40,14 56,23 56,41 40,50 24,41 24,23" fill={color} opacity="0.28" stroke={color} strokeWidth="2.4" />
          <polygon points="28,44 40,51 40,65 28,70 16,65 16,51" fill="#daaf4c" opacity="0.24" stroke={color} strokeWidth="2" />
          <polygon points="52,44 64,51 64,65 52,70 40,65 40,51" fill={color} opacity="0.18" stroke={color} strokeWidth="2" />
        </svg>
      );
    case 'wheel':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <circle cx="40" cy="40" r="24" fill={color} opacity="0.1" stroke={color} strokeWidth="4" />
          <circle cx="40" cy="40" r="6" fill="#daaf4c" stroke="#141413" strokeWidth="2" />
          <line x1="40" y1="16" x2="40" y2="64" stroke="#141413" strokeWidth="2" />
          <line x1="16" y1="40" x2="64" y2="40" stroke="#141413" strokeWidth="2" />
          <line x1="23" y1="23" x2="57" y2="57" stroke={color} strokeWidth="2" />
          <line x1="57" y1="23" x2="23" y2="57" stroke={color} strokeWidth="2" />
        </svg>
      );
    case 'sail':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <line x1="36" y1="12" x2="36" y2="56" stroke="#141413" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M36 16 Q64 34 58 50 H36 Z" fill={color} opacity="0.2" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M16 56 H64 L56 66 H24 Z" fill={color} opacity="0.3" stroke="#141413" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );
    case 'horseshoe':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M22 20 V42 C22 56 30 64 40 64 C50 64 58 56 58 42 V20" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" />
          <circle cx="22" cy="28" r="2" fill="#faf9f7" />
          <circle cx="58" cy="28" r="2" fill="#faf9f7" />
          <circle cx="40" cy="64" r="2" fill="#daaf4c" />
        </svg>
      );
    case 'road':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <polygon points="28,16 52,16 68,64 12,64" fill={color} opacity="0.18" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="40" y1="22" x2="40" y2="30" stroke="#daaf4c" strokeWidth="3" strokeLinecap="round" />
          <line x1="40" y1="38" x2="40" y2="47" stroke="#daaf4c" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="40" y1="54" x2="40" y2="61" stroke="#daaf4c" strokeWidth="3.6" strokeLinecap="round" />
        </svg>
      );
    case 'canal':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="12" y="42" width="26" height="22" fill={color} opacity="0.22" stroke={color} strokeWidth="2" />
          <rect x="42" y="28" width="26" height="36" fill={color} opacity="0.34" stroke={color} strokeWidth="2" />
          <line x1="40" y1="18" x2="40" y2="64" stroke="#141413" strokeWidth="4" strokeLinecap="round" />
          <path d="M18 38 H32 L29 33 H21 Z" fill="#daaf4c" stroke="#141413" strokeWidth="1.6" />
        </svg>
      );
    case 'anchor':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <circle cx="40" cy="20" r="6" fill="none" stroke={color} strokeWidth="3" />
          <line x1="40" y1="26" x2="40" y2="62" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="26" y1="34" x2="54" y2="34" stroke="#141413" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M18 48 C18 60, 28 64, 40 64 C52 64, 62 60, 62 48" fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'balloon':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M40 12 C22 12 16 26 24 42 L34 52 H46 L56 42 C64 26 58 12 40 12 Z" fill={color} opacity="0.22" stroke={color} strokeWidth="2.5" />
          <path d="M40 12 V52 M30 15 Q34 34 36 52 M50 15 Q46 34 44 52" fill="none" stroke="#daaf4c" strokeWidth="1.8" />
          <rect x="33" y="58" width="14" height="10" rx="2" fill="#78350f" />
          <line x1="35" y1="52" x2="35" y2="58" stroke="#141413" strokeWidth="1.8" />
          <line x1="45" y1="52" x2="45" y2="58" stroke="#141413" strokeWidth="1.8" />
        </svg>
      );
    case 'airplane':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M14 42 L68 38 C70 38 70 42 66 43 L46 46 L36 62 H30 L36 46 L20 47 L14 54 H10 L14 42 Z" fill={color} opacity="0.22" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M38 39 L28 20 H34 L48 39 Z" fill="#daaf4c" stroke={color} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'passport':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="20" y="14" width="40" height="52" rx="5" fill={color} opacity="0.22" stroke={color} strokeWidth="2.6" />
          <circle cx="40" cy="36" r="11" fill="none" stroke="#daaf4c" strokeWidth="2.2" />
          <ellipse cx="40" cy="36" rx="5" ry="11" fill="none" stroke="#daaf4c" strokeWidth="1.6" />
          <line x1="29" y1="36" x2="51" y2="36" stroke="#daaf4c" strokeWidth="1.8" />
          <line x1="30" y1="54" x2="50" y2="54" stroke="#141413" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'credit-card':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="12" y="22" width="56" height="36" rx="5" fill={color} opacity="0.16" stroke={color} strokeWidth="2.6" />
          <rect x="12" y="30" width="56" height="8" fill="#141413" />
          <rect x="20" y="44" width="12" height="8" rx="1.5" fill="#daaf4c" />
          <line x1="38" y1="48" x2="58" y2="48" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'barcode':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          {[16, 22, 28, 34, 40, 46, 52, 58, 63].map((x, idx) => (
            <line key={x} x1={x} y1="20" x2={x} y2="60" stroke={idx === 4 ? '#9a3412' : '#141413'} strokeWidth={idx % 3 === 0 ? 4 : 2} />
          ))}
          <line x1="12" y1="40" x2="68" y2="40" stroke="#b91c1c" strokeWidth="2" />
        </svg>
      );
    case 'microscope':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="34" y="14" width="10" height="30" rx="2" transform="rotate(-24 39 29)" fill={color} opacity="0.25" stroke={color} strokeWidth="2.4" />
          <path d="M46 32 C58 34, 58 54, 44 60" fill="none" stroke="#141413" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="22" y1="62" x2="58" y2="62" stroke="#141413" strokeWidth="4" strokeLinecap="round" />
          <line x1="22" y1="48" x2="40" y2="48" stroke="#daaf4c" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'telescope':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <polygon points="16,38 56,18 62,30 22,46" fill={color} opacity="0.24" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="40" y1="40" x2="26" y2="64" stroke="#141413" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="40" y1="40" x2="54" y2="64" stroke="#141413" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="62" cy="14" r="3" fill="#daaf4c" />
        </svg>
      );
    case 'sewing':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="14" y="54" width="52" height="10" rx="3" fill={color} opacity="0.25" stroke={color} strokeWidth="2.4" />
          <path d="M54 54 V24 H22 V36" fill="none" stroke="#141413" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="22" y1="36" x2="22" y2="52" stroke="#daaf4c" strokeWidth="2.2" />
          <circle cx="54" cy="36" r="5" fill={color} />
        </svg>
      );
    case 'stethoscope':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M22 18 V32 C22 42 30 48 40 48 C50 48 58 42 58 32 V18" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M40 48 V54 C40 62 54 64 56 54 V46" fill="none" stroke="#141413" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="56" cy="42" r="6" fill="#daaf4c" stroke="#141413" strokeWidth="2" />
        </svg>
      );
    case 'zipper':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <line x1="36" y1="14" x2="36" y2="66" stroke={color} strokeWidth="3" strokeDasharray="4 4" />
          <line x1="44" y1="14" x2="44" y2="66" stroke={color} strokeWidth="3" strokeDasharray="4 4" />
          <rect x="31" y="28" width="18" height="14" rx="3" fill="#141413" />
          <rect x="36" y="42" width="8" height="12" rx="2" fill="#daaf4c" stroke="#141413" strokeWidth="1.6" />
        </svg>
      );
    case 'match':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <line x1="22" y1="64" x2="50" y2="28" stroke="#78350f" strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="52" cy="25" rx="6" ry="8" transform="rotate(36 52 25)" fill={color} />
          <path d="M54 14 C62 18, 62 28, 56 32 C50 26, 50 18, 54 14 Z" fill="#daaf4c" opacity="0.65" />
        </svg>
      );
    case 'camera':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="14" y="24" width="52" height="36" rx="5" fill={color} opacity="0.16" stroke={color} strokeWidth="2.6" />
          <rect x="28" y="18" width="16" height="6" rx="2" fill="#141413" />
          <circle cx="40" cy="42" r="11" fill="#ffffff" stroke="#141413" strokeWidth="2.6" />
          <circle cx="40" cy="42" r="5" fill="#daaf4c" />
        </svg>
      );
    case 'telephone':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M22 30 C22 20, 58 20, 58 30 L56 34 H46 L45 28 H35 L34 34 H24 Z" fill="#141413" />
          <rect x="22" y="38" width="36" height="24" rx="6" fill={color} opacity="0.18" stroke={color} strokeWidth="2.5" />
          <circle cx="40" cy="50" r="8" fill="#ffffff" stroke="#daaf4c" strokeWidth="2.4" />
        </svg>
      );
    case 'radio':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="14" y="26" width="52" height="36" rx="5" fill={color} opacity="0.18" stroke={color} strokeWidth="2.6" />
          <line x1="26" y1="26" x2="54" y2="12" stroke="#141413" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="30" cy="44" r="9" fill="none" stroke={color} strokeWidth="2.4" />
          <circle cx="54" cy="40" r="4" fill="#daaf4c" />
          <circle cx="54" cy="52" r="3" fill="#141413" />
        </svg>
      );
    case 'laser':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="12" y="32" width="24" height="16" rx="3" fill="#141413" />
          <line x1="36" y1="40" x2="66" y2="40" stroke={color} strokeWidth="4" strokeLinecap="round" />
          <circle cx="66" cy="40" r="7" fill="#daaf4c" opacity="0.4" />
          <circle cx="66" cy="40" r="3.5" fill={color} />
        </svg>
      );
    case 'satellite':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="33" y="31" width="14" height="18" rx="2" fill="#141413" />
          <rect x="12" y="33" width="18" height="14" rx="1.5" fill={color} opacity="0.3" stroke={color} strokeWidth="2" />
          <rect x="50" y="33" width="18" height="14" rx="1.5" fill={color} opacity="0.3" stroke={color} strokeWidth="2" />
          <path d="M32 56 Q40 62 48 56 M26 62 Q40 70 54 62" fill="none" stroke="#daaf4c" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'velcro':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M16 28 C28 18, 52 18, 64 28" fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M16 54 C28 64, 52 64, 64 54" fill="none" stroke="#141413" strokeWidth="3.5" strokeLinecap="round" />
          {[24, 34, 44, 54].map((x) => (
            <path key={x} d={`M${x} 26 V36 C${x} 40, ${x + 5} 40, ${x + 5} 36`} fill="none" stroke="#daaf4c" strokeWidth="2.2" strokeLinecap="round" />
          ))}
        </svg>
      );
    case 'alphabet':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="14" y="18" width="52" height="44" rx="8" fill={color} opacity="0.14" stroke={color} strokeWidth="2.4" />
          <text x="40" y="49" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontSize="26" fontWeight="700" fill={color}>ΑΒ</text>
        </svg>
      );
    case 'zero':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <ellipse cx="40" cy="40" rx="18" ry="24" fill={color} opacity="0.12" stroke={color} strokeWidth="4" />
          <circle cx="40" cy="40" r="4.5" fill="#daaf4c" />
        </svg>
      );
    case 'abacus':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="14" y="20" width="52" height="40" rx="4" fill="none" stroke="#141413" strokeWidth="3" />
          {[30, 40, 50].map((y, idx) => (
            <g key={y}>
              <line x1="16" y1={y} x2="64" y2={y} stroke="#d6d3cd" strokeWidth="2" />
              <circle cx={26 + idx * 8} cy={y} r="4.2" fill={color} />
              <circle cx={54 - idx * 6} cy={y} r="4.2" fill="#daaf4c" />
            </g>
          ))}
        </svg>
      );
    case 'quill':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M58 14 C36 20, 26 36, 22 62 C38 56, 52 44, 58 14 Z" fill={color} opacity="0.22" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="20" y1="64" x2="54" y2="20" stroke="#141413" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="20" cy="64" r="2.6" fill="#daaf4c" />
        </svg>
      );
    case 'violin':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M40 14 V66" stroke="#141413" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M32 32 C26 34 26 42 32 46 C24 50 24 62 40 62 C56 62 56 50 48 46 C54 42 54 34 48 32 Z" fill={color} opacity="0.26" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="40" cy="14" r="3" fill="#daaf4c" />
        </svg>
      );
    case 'piano':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="12" y="22" width="56" height="36" rx="4" fill="#ffffff" stroke="#141413" strokeWidth="2.6" />
          {[24, 36, 48, 60].map((x) => (
            <line key={x} x1={x} y1="22" x2={x} y2="58" stroke="#d6d3cd" strokeWidth="2" />
          ))}
          {[20, 32, 56].map((x) => (
            <rect key={x} x={x} y="22" width="8" height="22" rx="1" fill="#141413" />
          ))}
        </svg>
      );
    case 'newspaper':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="14" y="18" width="52" height="44" rx="3" fill={color} opacity="0.1" stroke={color} strokeWidth="2.5" />
          <rect x="20" y="24" width="40" height="8" rx="1" fill="#141413" />
          <rect x="20" y="38" width="18" height="18" fill="#daaf4c" opacity="0.45" />
          <line x1="44" y1="40" x2="59" y2="40" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="44" y1="48" x2="59" y2="48" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="44" y1="55" x2="54" y2="55" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'film':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="12" y="22" width="56" height="36" rx="3" fill={color} opacity="0.16" stroke={color} strokeWidth="2.5" />
          <rect x="24" y="22" width="32" height="36" fill="#ffffff" stroke="#141413" strokeWidth="2.2" />
          <polygon points="36,33 48,40 36,47" fill={color} />
          {[28, 40, 52].map((y) => (
            <g key={y}>
              <circle cx="18" cy={y} r="2.2" fill="#141413" />
              <circle cx="62" cy={y} r="2.2" fill="#141413" />
            </g>
          ))}
        </svg>
      );
    case 'comic':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M16 20 H64 V48 H36 L22 60 V48 H16 Z" fill={color} opacity="0.18" stroke={color} strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="30" cy="34" r="3" fill="#141413" />
          <circle cx="40" cy="34" r="3" fill="#141413" />
          <circle cx="50" cy="34" r="3" fill="#141413" />
        </svg>
      );
    case 'dice':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="18" y="18" width="44" height="44" rx="9" fill={color} opacity="0.16" stroke={color} strokeWidth="2.8" />
          <circle cx="30" cy="30" r="3.6" fill="#141413" />
          <circle cx="50" cy="30" r="3.6" fill="#141413" />
          <circle cx="40" cy="40" r="3.6" fill="#daaf4c" />
          <circle cx="30" cy="50" r="3.6" fill="#141413" />
          <circle cx="50" cy="50" r="3.6" fill="#141413" />
        </svg>
      );
    case 'umbrella':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <path d="M14 40 C14 20, 66 20, 66 40 Z" fill={color} opacity="0.22" stroke={color} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M40 40 V58 C40 64, 32 64, 32 58" fill="none" stroke="#141413" strokeWidth="3" strokeLinecap="round" />
          <line x1="40" y1="18" x2="40" y2="24" stroke="#daaf4c" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'perfume':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="33" y="16" width="14" height="10" rx="2" fill="#daaf4c" stroke="#141413" strokeWidth="2" />
          <rect x="22" y="28" width="36" height="36" rx="10" fill={color} opacity="0.2" stroke={color} strokeWidth="2.6" />
          <circle cx="40" cy="46" r="7" fill="#faf9f7" stroke="#daaf4c" strokeWidth="2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
          <rect x="16" y="16" width="48" height="48" rx="12" fill={color} opacity="0.16" stroke={color} strokeWidth="2.5" />
          <text x="40" y="48" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontSize="26" fontWeight="600" fill={color}>
            {(name || icon).slice(0, 1).toUpperCase()}
          </text>
        </svg>
      );
  }
}

const THEMES = ['All', 'Food & Spice', 'Tech & Tools', 'Trade & Travel', 'Culture & Ideas'];

export function ObjectsPage({slug}: {slug: string | null}) {
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState('All');

  const activeObject = slug ? OBJECTS.find((o) => o.slug === slug) ?? null : null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OBJECTS.filter((o) => {
      const t = inferObjectTheme(o);
      if (theme !== 'All' && t !== theme) return false;
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        o.tagline.toLowerCase().includes(q) ||
        o.summary.toLowerCase().includes(q)
      );
    });
  }, [query, theme]);

  if (activeObject) {
    return <ObjectChainView story={activeObject} />;
  }

  return (
    <>
      <RoomSandBanner
        kicker={`Room 01 · Microhistory & Butterfly Effects · ${OBJECTS.length} Chains`}
        title="Everyday Object Dominoes"
        description="Pick an ordinary object off the shelf to tip its 5-step domino chain—and watch how everyday things quietly rewrote global history."
        accentClass="text-[#9a3412]"
        shapes={[
          {id: 'dominoes', label: 'Domino Chain'},
          {id: 'gears', label: 'Clockwork Gears'},
        ]}
        rightSlot={
          <label className="relative block w-full">
            <Search className="w-4 h-4 text-[#78716c] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search objects..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#d6d3cd] bg-white text-sm text-[#141413] placeholder:text-[#78716c] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]"
            />
          </label>
        }
      />

      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 lg:py-10">

      {/* Filter Pills */}
      <div className="flex items-center justify-between gap-3 pb-6 mb-4 border-b border-[#e6e3dd]">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar min-w-0 flex-1">
          {THEMES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                theme === t
                  ? 'bg-[#141413] text-white'
                  : 'bg-[#efece6] text-[#57534e] hover:text-[#141413]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono text-[#78716c] whitespace-nowrap shrink-0">
          {filtered.length} shown
        </span>
      </div>

      {/* Tactile Shelf Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {filtered.map((obj) => (
          <button
            key={obj.slug}
            type="button"
            onClick={() => navigate(`/objects/${obj.slug}`)}
            className="group text-left flex flex-col h-full bg-white border border-[#e6e3dd] rounded-2xl p-6 hover:border-[#1e3a8a] hover:shadow-[0_14px_30px_-20px_rgba(30,58,138,0.3)] transition-all cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2 mb-5">
              <div className="rounded-xl bg-[#faf9f7] border border-[#efece6] p-2.5 group-hover:scale-[1.04] transition-transform">
                <ObjectShelfIcon icon={obj.icon} color={obj.accentColor} name={obj.name} />
              </div>
              <span className="font-mono text-[10px] text-[#78716c] bg-[#f6f5f2] px-2 py-1 rounded">
                {obj.era}
              </span>
            </div>

            <h2 className="font-serif text-2xl font-medium text-[#141413] group-hover:text-[#1e3a8a] transition-colors">
              {obj.name}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#57534e] flex-1">
              {obj.tagline}
            </p>

            <div className="mt-5 pt-4 border-t border-[#efece6] flex items-center justify-between text-xs font-medium text-[#141413]">
              <span className="font-mono text-[#78716c]">{inferObjectTheme(obj)}</span>
              <span className="inline-flex items-center gap-1 text-[#1e3a8a]">
                See 5-step story
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>
        ))}
      </div>
      </section>
    </>
  );
}

function ObjectChainView({story}: {story: ObjectDominoStory}) {
  const [revealedCount, setRevealedCount] = useState(1);
  const [isCascading, setIsCascading] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setRevealedCount(1);
    setIsCascading(false);
    syncPageSeo({
      title: `History of ${story.name}: 5 Turning Points That Changed the World | DateGlimpse`,
      description: `${story.tagline} Explore the 5-step interactive timeline from ${story.era} on DateGlimpse.`,
      canonical: `${SITE}/objects/${story.slug}`,
    });
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [story.slug, story.name, story.tagline, story.era]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleCascade = () => {
    clearTimers();
    setIsCascading(true);
    setRevealedCount(1);
    if (sfxOn) playDominoClack(0);
    trackEvent('object_cascade', {slug: story.slug});

    story.dominoes.slice(1).forEach((_, idx) => {
      const stepNum = idx + 2;
      const timer = window.setTimeout(() => {
        setRevealedCount(stepNum);
        if (sfxOn) playDominoClack(idx + 1);
        if (stepNum === story.dominoes.length) {
          setIsCascading(false);
          if (sfxOn) {
            window.setTimeout(() => playSuccessChime(), 160);
          }
        }
      }, (idx + 1) * 650);
      timersRef.current.push(timer);
    });
  };

  const handleReset = () => {
    clearTimers();
    setIsCascading(false);
    setRevealedCount(1);
  };

  const handleShowAll = () => {
    clearTimers();
    setIsCascading(false);
    setRevealedCount(story.dominoes.length);
  };

  const handleSelectStep = (stepNum: number) => {
    clearTimers();
    setIsCascading(false);
    setRevealedCount((prev) => Math.max(prev, stepNum));
    if (sfxOn) playDominoClack(stepNum - 1);
  };

  return (
    <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 lg:py-14">
      <button
        type="button"
        onClick={() => navigate('/objects')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534e] hover:text-[#141413] mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Object Shelf
      </button>

      <div className="bg-white border border-[#e6e3dd] rounded-2xl p-6 sm:p-10 mb-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="rounded-2xl bg-[#faf9f7] border border-[#e6e3dd] p-4 shrink-0">
            <ObjectShelfIcon icon={story.icon} color={story.accentColor} name={story.name} />
          </div>
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-wider text-[#1e3a8a]">
              Object Dominoes · {story.era}
            </p>
            <h1 className="font-serif text-[clamp(2rem,4vw,3rem)] font-medium tracking-[-0.02em] leading-[1.08] text-[#141413]">
              {story.name}
            </h1>
            <p className="text-[15px] leading-relaxed text-[#57534e]">{story.summary}</p>
            <p className="text-xs text-[#78716c]">
              Watch how {story.name} set off 5 chain-reaction events in history — or tap any step below.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCascade}
            disabled={isCascading}
            className="h-11 px-5 rounded-lg bg-[#1e3a8a] text-white text-sm font-medium hover:bg-[#172e6e] disabled:opacity-70 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4" />
            {isCascading
              ? 'Playing 5-step chain…'
              : revealedCount >= story.dominoes.length
                ? 'Replay 5-Step Chain'
                : 'Play 5-Step Chain'}
          </button>
          {revealedCount < story.dominoes.length && (
            <button
              type="button"
              onClick={handleShowAll}
              className="h-11 px-4 rounded-lg border border-[#d6d3cd] bg-white text-sm font-medium text-[#292524] hover:border-[#8e6134] hover:text-[#141413] transition-colors cursor-pointer whitespace-nowrap"
            >
              Show all {story.dominoes.length}
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset chain"
            className="h-11 px-3.5 rounded-lg border border-[#d6d3cd] bg-white text-sm font-medium text-[#292524] hover:border-[#a8a29e] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSfxOn((s) => !s)}
            aria-label={sfxOn ? 'Mute domino sound' : 'Enable domino sound'}
            className="h-11 px-3.5 rounded-lg border border-[#d6d3cd] bg-white text-sm font-medium text-[#292524] hover:border-[#a8a29e] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            {sfxOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#a8a29e]" />}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 mb-3">
        <p className="font-mono text-xs text-[#78716c]">
          <strong className="text-[#141413]">{revealedCount}</strong> of {story.dominoes.length} steps revealed
        </p>
      </div>

      <div className="flex items-center gap-2 mb-8 overflow-x-auto no-scrollbar pb-1">
        {story.dominoes.map((step) => {
          const tipped = step.step <= revealedCount;
          return (
            <button
              key={step.step}
              type="button"
              onClick={() => handleSelectStep(step.step)}
              className={`px-4 py-2.5 rounded-xl border text-left transition-all cursor-pointer shrink-0 min-w-[140px] ${
                tipped
                  ? 'bg-[#141413] text-white border-[#141413]'
                  : 'bg-white text-[#57534e] border-[#e6e3dd] hover:border-[#1e3a8a]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono opacity-80">
                <span>Step {step.step}</span>
                <span>{step.year}</span>
              </div>
              <div className="mt-1 text-xs font-medium truncate">{step.impactTag}</div>
            </button>
          );
        })}
      </div>

      <div className="relative space-y-5">
        <div
          className="hidden sm:block absolute left-[27px] top-6 bottom-6 w-[2px] bg-[#e6e3dd]"
          aria-hidden="true"
        />

        {story.dominoes.map((step) => {
          const isRevealed = step.step <= revealedCount;
          return (
            <article
              key={step.step}
              onClick={() => handleSelectStep(step.step)}
              className={`relative sm:pl-20 transition-all cursor-pointer ${
                isRevealed ? 'domino-active' : 'opacity-65 hover:opacity-90'
              }`}
            >
              <div
                className={`hidden sm:flex absolute left-0 top-6 w-14 h-14 rounded-2xl border-2 items-center justify-center font-mono text-lg font-semibold transition-colors ${
                  isRevealed
                    ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                    : 'bg-white text-[#78716c] border-[#d6d3cd]'
                }`}
              >
                {step.step}
              </div>

              <div
                className={`rounded-2xl border p-6 sm:p-7 transition-colors ${
                  isRevealed
                    ? 'bg-white border-[#c8c4bc] shadow-[0_8px_24px_-18px_rgba(20,20,19,0.2)]'
                    : 'bg-[#f6f5f2] border-[#e6e3dd]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="font-semibold text-[#1e3a8a]">{step.year}</span>
                    <span aria-hidden="true" className="text-[#a8a29e]">·</span>
                    <span className="text-[#57534e]">{step.displayDate}</span>
                    <span className="px-2 py-0.5 rounded bg-[#efece6] text-[#292524] font-sans font-medium">
                      {step.impactTag}
                    </span>
                  </div>
                  {!isRevealed && (
                    <span className="text-xs font-medium text-[#1e3a8a] inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Tap to reveal step {step.step}
                    </span>
                  )}
                </div>

                <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#141413]">
                  {step.headline}
                </h2>

                {isRevealed && (
                  <div className="mt-3 space-y-4">
                    <p className="text-[15px] leading-relaxed text-[#44403c] max-w-[68ch]">
                      {step.detail}
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(dateKeyToPath(step.dateKey));
                      }}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1e3a8a] hover:underline underline-offset-4 cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Watch {step.displayDate} on the 366-Day Calendar
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-14 pt-8 border-t border-[#e6e3dd]">
        <h3 className="font-serif text-xl font-medium text-[#141413] mb-4">
          Explore more objects ({OBJECTS.length - 1})
        </h3>
        <div className="flex flex-wrap gap-2">
          {OBJECTS.filter((o) => o.slug !== story.slug).map((other) => (
            <button
              key={other.slug}
              type="button"
              onClick={() => navigate(`/objects/${other.slug}`)}
              className="px-3.5 py-2 rounded-lg border border-[#d6d3cd] bg-white text-xs sm:text-sm font-medium text-[#292524] hover:border-[#1e3a8a] hover:text-[#1e3a8a] transition-colors cursor-pointer"
            >
              {other.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
