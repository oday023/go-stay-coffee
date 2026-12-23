import { useState } from 'react';
import type { VisualVariant } from '../types';
import { sanitizeImageUrl } from '../utils/safeUrl';

interface MenuItemVisualProps {
  variant: VisualVariant;
  name: string;
  compact?: boolean;
  imageUrl?: string;
}

interface PaletteSpec {
  bgFrom: string;
  bgTo: string;
  accent: string;
  sauce: string;
  sauceDark: string;
  drinkTop: string;
  drinkMid: string;
  drinkBot: string;
  crumb?: string;
}

const VARIANT_PALETTE: Record<VisualVariant, PaletteSpec> = {
  'crepe-chocolate': {
    bgFrom: '#EFE5D7',
    bgTo: '#E1D1BC',
    accent: '#C69763',
    sauce: '#4A2618',
    sauceDark: '#2E160D',
    drinkTop: '#D9AE7E',
    drinkMid: '#C69763',
    drinkBot: '#A8794A',
    crumb: '#6D3B25',
  },
  'crepe-lotus': {
    bgFrom: '#F1E5D3',
    bgTo: '#E5CEB0',
    accent: '#B9783B',
    sauce: '#B86E2E',
    sauceDark: '#8B4F1C',
    drinkTop: '#D9AE7E',
    drinkMid: '#C69763',
    drinkBot: '#A8794A',
    crumb: '#9E5C23',
  },
  'crepe-fettuccine': {
    bgFrom: '#EFE4D6',
    bgTo: '#DFCEBA',
    accent: '#C69763',
    sauce: '#522A1B',
    sauceDark: '#31170E',
    drinkTop: '#E2C096',
    drinkMid: '#C99B66',
    drinkBot: '#B27E47',
    crumb: '#75412A',
  },
  'waffle-classic': {
    bgFrom: '#F3EADF',
    bgTo: '#E7D6BE',
    accent: '#C69763',
    sauce: '#D7A359',
    sauceDark: '#B37E36',
    drinkTop: '#E5B976',
    drinkMid: '#CF9A52',
    drinkBot: '#B07B38',
  },
  'waffle-chocolate': {
    bgFrom: '#EDE2D5',
    bgTo: '#DCCAB7',
    accent: '#C69763',
    sauce: '#472416',
    sauceDark: '#2B140C',
    drinkTop: '#E1B572',
    drinkMid: '#C8924C',
    drinkBot: '#A87334',
    crumb: '#5F321E',
  },
  'waffle-lotus': {
    bgFrom: '#F2E5D4',
    bgTo: '#E4CEB2',
    accent: '#B9783B',
    sauce: '#BE7432',
    sauceDark: '#8F521D',
    drinkTop: '#E1B572',
    drinkMid: '#C8924C',
    drinkBot: '#A87334',
    crumb: '#9A5922',
  },
  'waffle-pistachio': {
    bgFrom: '#ECE8DB',
    bgTo: '#DCD9C3',
    accent: '#829A52',
    sauce: '#8CA658',
    sauceDark: '#657D39',
    drinkTop: '#E1B572',
    drinkMid: '#C8924C',
    drinkBot: '#A87334',
    crumb: '#566E2E',
  },
  'pancake-chocolate': {
    bgFrom: '#EEE3D5',
    bgTo: '#DECDBB',
    accent: '#C69763',
    sauce: '#4B2718',
    sauceDark: '#2D150C',
    drinkTop: '#D9A769',
    drinkMid: '#BE894D',
    drinkBot: '#9F6D36',
  },
  'pancake-lotus': {
    bgFrom: '#F2E6D6',
    bgTo: '#E4CEB3',
    accent: '#B9783B',
    sauce: '#BD7332',
    sauceDark: '#8D501C',
    drinkTop: '#D9A769',
    drinkMid: '#BE894D',
    drinkBot: '#9F6D36',
    crumb: '#945520',
  },
  'pancake-signature': {
    bgFrom: '#E8DAC6',
    bgTo: '#D9C2A2',
    accent: '#C69763',
    sauce: '#3B2014',
    sauceDark: '#26120A',
    drinkTop: '#E0B274',
    drinkMid: '#C48F50',
    drinkBot: '#A26F37',
    crumb: '#C69763',
  },
  'hot-espresso': {
    bgFrom: '#ECE3D8',
    bgTo: '#DED0C0',
    accent: '#C69763',
    sauce: '#C99864',
    sauceDark: '#3B2216',
    drinkTop: '#B5814C',
    drinkMid: '#4A2819',
    drinkBot: '#2C170D',
  },
  'hot-conpanna': {
    bgFrom: '#EEE5DA',
    bgTo: '#DFD2C2',
    accent: '#C69763',
    sauce: '#FAF5EE',
    sauceDark: '#3B2216',
    drinkTop: '#FAF4EB',
    drinkMid: '#5A3220',
    drinkBot: '#2F190F',
  },
  'hot-macchiato': {
    bgFrom: '#EFE6DC',
    bgTo: '#E0D3C3',
    accent: '#C69763',
    sauce: '#F4ECDF',
    sauceDark: '#6A402A',
    drinkTop: '#EFE4D3',
    drinkMid: '#8C593B',
    drinkBot: '#3A2014',
  },
  'hot-latte': {
    bgFrom: '#F1E8DC',
    bgTo: '#E3D5C2',
    accent: '#C69763',
    sauce: '#C69763',
    sauceDark: '#7C4E31',
    drinkTop: '#F3ECE1',
    drinkMid: '#BA8B61',
    drinkBot: '#8D5C39',
  },
  'hot-caramel-latte': {
    bgFrom: '#F2E7D7',
    bgTo: '#E4D0B5',
    accent: '#C69763',
    sauce: '#C6833A',
    sauceDark: '#8F551E',
    drinkTop: '#F2E8D8',
    drinkMid: '#C68D53',
    drinkBot: '#946032',
  },
  'hot-mocha': {
    bgFrom: '#EDE3D7',
    bgTo: '#DCCCB9',
    accent: '#C69763',
    sauce: '#4D2818',
    sauceDark: '#2F170D',
    drinkTop: '#EFE5D7',
    drinkMid: '#6E3F29',
    drinkBot: '#3E2114',
  },
  'hot-caramel-mocha': {
    bgFrom: '#EFE3D4',
    bgTo: '#DFCAB2',
    accent: '#C69763',
    sauce: '#C6833A',
    sauceDark: '#4B2717',
    drinkTop: '#EFE5D7',
    drinkMid: '#854E2E',
    drinkBot: '#3F2114',
  },
  'hot-irish-mocha': {
    bgFrom: '#ECE2D6',
    bgTo: '#DBCBBA',
    accent: '#B58958',
    sauce: '#D2C2AE',
    sauceDark: '#4B291A',
    drinkTop: '#F3ECE1',
    drinkMid: '#7A5138',
    drinkBot: '#3C2115',
  },
  'hot-americano-black': {
    bgFrom: '#EAE2D8',
    bgTo: '#DAD0C4',
    accent: '#8C623E',
    sauce: '#7A4E2E',
    sauceDark: '#2A160D',
    drinkTop: '#5B3421',
    drinkMid: '#371E12',
    drinkBot: '#21110A',
  },
  'hot-americano-milk': {
    bgFrom: '#EFE7DC',
    bgTo: '#E1D4C4',
    accent: '#B98D60',
    sauce: '#E9DFCE',
    sauceDark: '#6A442C',
    drinkTop: '#E8DAC6',
    drinkMid: '#8B5B3B',
    drinkBot: '#4F2E1C',
  },
  'hot-nescafe-black': {
    bgFrom: '#EBE2D7',
    bgTo: '#DCD0C1',
    accent: '#9C6F3E',
    sauce: '#8C5B35',
    sauceDark: '#331C11',
    drinkTop: '#6A3D24',
    drinkMid: '#432516',
    drinkBot: '#28150C',
  },
  'hot-nescafe-milk': {
    bgFrom: '#F1E8DC',
    bgTo: '#E4D6C3',
    accent: '#C69763',
    sauce: '#F4EDE2',
    sauceDark: '#9A6D48',
    drinkTop: '#F2EAE0',
    drinkMid: '#BC8E63',
    drinkBot: '#8D5F3A',
  },
  'iced-coffee': {
    bgFrom: '#EDE5DA',
    bgTo: '#DFD2C2',
    accent: '#C69763',
    sauce: '#6A3E24',
    sauceDark: '#3B2012',
    drinkTop: '#C99B6C',
    drinkMid: '#7C4B2C',
    drinkBot: '#3E2214',
  },
  'iced-latte': {
    bgFrom: '#F2EAE0',
    bgTo: '#E4D7C5',
    accent: '#C69763',
    sauce: '#F5EFE6',
    sauceDark: '#8E5C39',
    drinkTop: '#7B4A2B',
    drinkMid: '#C79B71',
    drinkBot: '#F2E8D8',
  },
  'iced-latte-caramel': {
    bgFrom: '#F3E8D8',
    bgTo: '#E6D1B6',
    accent: '#C6833A',
    sauce: '#C6833A',
    sauceDark: '#8C521B',
    drinkTop: '#7E4D2D',
    drinkMid: '#D09F6A',
    drinkBot: '#C98944',
  },
  'iced-latte-irish': {
    bgFrom: '#EFE7DC',
    bgTo: '#E1D3C0',
    accent: '#B58958',
    sauce: '#D8C5AD',
    sauceDark: '#7C5338',
    drinkTop: '#6E462E',
    drinkMid: '#BA9473',
    drinkBot: '#EFE5D6',
  },
  'iced-mocha': {
    bgFrom: '#ECE3D8',
    bgTo: '#DDCEBC',
    accent: '#9C6F3E',
    sauce: '#4A2618',
    sauceDark: '#2C150C',
    drinkTop: '#6B3E26',
    drinkMid: '#9B6B4D',
    drinkBot: '#462416',
  },
  'iced-mocha-caramel': {
    bgFrom: '#EFE4D6',
    bgTo: '#E0CBB3',
    accent: '#C6833A',
    sauce: '#C6833A',
    sauceDark: '#472416',
    drinkTop: '#744329',
    drinkMid: '#B58052',
    drinkBot: '#462416',
  },
  'iced-mocha-irish': {
    bgFrom: '#ECE2D6',
    bgTo: '#DCCCB9',
    accent: '#B58958',
    sauce: '#D7C4AC',
    sauceDark: '#452416',
    drinkTop: '#674029',
    drinkMid: '#9B7255',
    drinkBot: '#432315',
  },
  frappuccino: {
    bgFrom: '#EFE6DA',
    bgTo: '#E0D0BC',
    accent: '#C69763',
    sauce: '#FAF4EB',
    sauceDark: '#7E5032',
    drinkTop: '#FAF4EB',
    drinkMid: '#C09268',
    drinkBot: '#8D5D3B',
  },
  'iced-mochaccino': {
    bgFrom: '#ECE3D7',
    bgTo: '#DDCBB7',
    accent: '#A97848',
    sauce: '#532D1B',
    sauceDark: '#30180E',
    drinkTop: '#F0E5D7',
    drinkMid: '#8B5639',
    drinkBot: '#492617',
  },
  'iced-americano': {
    bgFrom: '#EAE3DA',
    bgTo: '#DBD0C4',
    accent: '#8D613D',
    sauce: '#7A4E2F',
    sauceDark: '#26140B',
    drinkTop: '#6D3E25',
    drinkMid: '#3C2113',
    drinkBot: '#211109',
  },
  'pineapple-latte': {
    bgFrom: '#F5EEDB',
    bgTo: '#EBDCAC',
    accent: '#CFA13B',
    sauce: '#E9C14C',
    sauceDark: '#7A4A28',
    drinkTop: '#7B4A28',
    drinkMid: '#E9D38E',
    drinkBot: '#E8BC42',
  },
  'shake-vanilla': {
    bgFrom: '#F5EFE5',
    bgTo: '#EAE0CE',
    accent: '#C69763',
    sauce: '#FAF6F0',
    sauceDark: '#C9B190',
    drinkTop: '#FAF4EA',
    drinkMid: '#EFE4D1',
    drinkBot: '#E2D0B4',
  },
  'shake-strawberry': {
    bgFrom: '#F6E9E7',
    bgTo: '#EBD3CE',
    accent: '#C76D71',
    sauce: '#C95B63',
    sauceDark: '#9A3B43',
    drinkTop: '#F2C1C3',
    drinkMid: '#E49EA2',
    drinkBot: '#D1747B',
  },
  'shake-chocolate': {
    bgFrom: '#EBE1D6',
    bgTo: '#DACBC0',
    accent: '#8E5F3E',
    sauce: '#4A2618',
    sauceDark: '#2B140C',
    drinkTop: '#8C5B3E',
    drinkMid: '#663B25',
    drinkBot: '#422214',
  },
  'shake-lotus': {
    bgFrom: '#F3E7D7',
    bgTo: '#E5CEB2',
    accent: '#B9783B',
    sauce: '#BC7130',
    sauceDark: '#8B4E1B',
    drinkTop: '#E4C59D',
    drinkMid: '#D09F6B',
    drinkBot: '#B67638',
    crumb: '#93521E',
  },
  'shake-oreo': {
    bgFrom: '#EBE6E0',
    bgTo: '#DBD3CA',
    accent: '#594A42',
    sauce: '#2D2420',
    sauceDark: '#1A1412',
    drinkTop: '#EFEAE3',
    drinkMid: '#CFC7BE',
    drinkBot: '#9B9085',
    crumb: '#2A211D',
  },
  freeze: {
    bgFrom: '#E7EFEF',
    bgTo: '#D1E0E2',
    accent: '#64929A',
    sauce: '#F4FAFA',
    sauceDark: '#4D7880',
    drinkTop: '#E3F0F1',
    drinkMid: '#A6C7CC',
    drinkBot: '#6B99A1',
  },
  'frappe-caramel': {
    bgFrom: '#F3E8D8',
    bgTo: '#E5D1B6',
    accent: '#C6833A',
    sauce: '#C27E35',
    sauceDark: '#8C511B',
    drinkTop: '#F8F1E7',
    drinkMid: '#D5A771',
    drinkBot: '#B67A3D',
  },
  'frappe-chocolate': {
    bgFrom: '#EDE3D7',
    bgTo: '#DCCBC0',
    accent: '#9C6F3E',
    sauce: '#4A2618',
    sauceDark: '#2B140C',
    drinkTop: '#F7F0E6',
    drinkMid: '#8A593C',
    drinkBot: '#4E2A1A',
  },
  'frappe-strawberry': {
    bgFrom: '#F6E9E7',
    bgTo: '#EBD1CC',
    accent: '#C76D71',
    sauce: '#C95A62',
    sauceDark: '#96373F',
    drinkTop: '#FAF4F2',
    drinkMid: '#E3989D',
    drinkBot: '#C96870',
  },
};

export function MenuItemVisual({
  variant,
  name,
  compact = false,
  imageUrl,
}: MenuItemVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeImg = sanitizeImageUrl(imageUrl);
  const p = VARIANT_PALETTE[variant];
  const uid = variant;

  if (safeImg && !imgFailed) {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-[#E9DFCE] ${
          compact ? 'rounded-xl' : ''
        }`}
      >
        <img
          src={safeImg}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const isCrepe = variant.startsWith('crepe-');
  const isFettuccine = variant === 'crepe-fettuccine';
  const isWaffle = variant.startsWith('waffle-');
  const isPancake = variant.startsWith('pancake-');
  const isSignaturePancake = variant === 'pancake-signature';
  const isHot = variant.startsWith('hot-');
  const isIced =
    variant.startsWith('iced-') ||
    variant === 'frappuccino' ||
    variant === 'pineapple-latte';
  const isShake =
    variant.startsWith('shake-') ||
    variant === 'freeze' ||
    variant.startsWith('frappe-');

  const hasWhipped =
    variant === 'hot-conpanna' ||
    variant === 'frappuccino' ||
    isShake;

  const showStraw = isIced || isShake;
  const showPineapple = variant === 'pineapple-latte';
  const showStrawberry =
    variant === 'shake-strawberry' || variant === 'frappe-strawberry';
  const showOreo = variant === 'shake-oreo';
  const showLotus =
    variant === 'crepe-lotus' ||
    variant === 'waffle-lotus' ||
    variant === 'pancake-lotus' ||
    variant === 'shake-lotus';
  const showPistachio = variant === 'waffle-pistachio';

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden ${
        compact ? 'rounded-xl' : ''
      }`}
      style={{
        background: `radial-gradient(circle at 35% 28%, ${p.bgFrom} 0%, ${p.bgTo} 100%)`,
      }}
      role="img"
      aria-label={name}
    >
      {/* Subtle architectural tabletop arc */}
      {!compact && (
        <div
          className="absolute inset-x-0 bottom-0 h-[28%] border-t border-[#2E1B12]/[0.06]"
          style={{
            background:
              'linear-gradient(180deg, rgba(46,27,18,0.03) 0%, rgba(46,27,18,0.08) 100%)',
          }}
        />
      )}

      <svg
        viewBox="0 0 240 180"
        className={compact ? 'w-[92%] h-[92%]' : 'w-[84%] h-[84%] relative z-10'}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.drinkTop} />
            <stop offset="52%" stopColor={p.drinkMid} />
            <stop offset="100%" stopColor={p.drinkBot} />
          </linearGradient>
          <radialGradient id={`shadow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2E1B12" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2E1B12" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground contact shadow */}
        <ellipse cx="120" cy="149" rx="64" ry="12" fill={`url(#shadow-${uid})`} />

        {/* === CREPES === */}
        {isCrepe && (
          <g>
            {/* Ceramic plate */}
            <ellipse cx="120" cy="128" rx="76" ry="24" fill="#FAF6F0" stroke="#D7C8B3" strokeWidth="2" />
            <ellipse cx="120" cy="125" rx="58" ry="16" fill="#F2E9DC" />

            {isFettuccine ? (
              <g>
                {/* Layered fettuccine crepe ribbons */}
                <path
                  d="M72 122c14-26 30-32 48-20s36 2 48-16"
                  stroke={p.drinkMid}
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M68 112c16-24 38-20 54-10s34 4 46-12"
                  stroke={p.drinkTop}
                  strokeWidth="10"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M80 128c18-16 36-22 54-10s26-4 36-14"
                  stroke={p.drinkBot}
                  strokeWidth="10"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M84 96c14-14 28-8 42-2s26-6 36-14"
                  stroke={p.drinkTop}
                  strokeWidth="9"
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Chocolate drizzle */}
                <path
                  d="M76 116c20-20 38 6 58-12s26 10 38-10"
                  stroke={p.sauce}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M84 98c16 10 32-12 48 4s22-14 34-4"
                  stroke={p.sauceDark}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            ) : (
              <g>
                {/* Folded French crepe triangle */}
                <path
                  d="M58 124 L122 54 L182 122 Q120 144 58 124 Z"
                  fill={`url(#grad-${uid})`}
                  stroke="#9C6F3E"
                  strokeWidth="1.2"
                />
                {/* Fold highlight */}
                <path
                  d="M74 123 L122 68 L138 129 Z"
                  fill="#F0D0A4"
                  opacity="0.32"
                />
                {/* Crepe inner fold */}
                <path
                  d="M122 54 Q134 94 126 131"
                  stroke="#8C5D32"
                  strokeWidth="1.5"
                  opacity="0.4"
                  fill="none"
                />
                {/* Glossy drizzle ribbons */}
                <path
                  d="M82 104 Q112 90 156 100"
                  stroke={p.sauce}
                  strokeWidth="6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M92 88 Q122 78 148 86"
                  stroke={p.sauceDark}
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M74 118 Q116 108 168 116"
                  stroke={p.sauce}
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Biscuit crumbs / flakes */}
                {showLotus && (
                  <g fill={p.crumb}>
                    <circle cx="98" cy="112" r="2.8" />
                    <circle cx="136" cy="96" r="2.5" />
                    <circle cx="148" cy="115" r="3" />
                    <circle cx="114" cy="82" r="2.2" />
                    <rect x="130" y="64" width="18" height="12" rx="2" transform="rotate(-18 130 64)" fill="#B56E2D" stroke="#854B19" strokeWidth="1" />
                  </g>
                )}
              </g>
            )}
          </g>
        )}

        {/* === WAFFLES === */}
        {isWaffle && (
          <g>
            {/* Ceramic plate */}
            <ellipse cx="120" cy="130" rx="76" ry="23" fill="#FAF6F0" stroke="#D7C8B3" strokeWidth="2" />
            <ellipse cx="120" cy="127" rx="58" ry="15" fill="#F2E9DC" />

            {/* Waffle base */}
            <rect
              x="68"
              y="66"
              width="104"
              height="64"
              rx="14"
              transform="skewX(-8) translate(12, 0)"
              fill={`url(#grad-${uid})`}
              stroke="#9D6A30"
              strokeWidth="2"
            />
            {/* Waffle pockets grid */}
            <g transform="skewX(-8) translate(12, 0)" fill="#9D6A30" opacity="0.45">
              {[0, 1, 2, 3].map((col) =>
                [0, 1, 2].map((row) => (
                  <rect
                    key={`${col}-${row}`}
                    x={78 + col * 22}
                    y={75 + row * 17}
                    width="15"
                    height="11"
                    rx="2.5"
                  />
                ))
              )}
            </g>
            {/* Sauce drizzle over waffle */}
            <path
              d="M78 82 Q122 108 164 80"
              stroke={p.sauce}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M84 102 Q118 122 156 96"
              stroke={p.sauceDark}
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
            {/* Topping accents */}
            {showPistachio && (
              <g>
                <ellipse cx="96" cy="88" rx="4" ry="2.5" fill="#5D7730" transform="rotate(-20 96 88)" />
                <ellipse cx="124" cy="96" rx="4.5" ry="2.5" fill="#708F3B" transform="rotate(15 124 96)" />
                <ellipse cx="144" cy="86" rx="3.8" ry="2.2" fill="#5D7730" transform="rotate(-35 144 86)" />
                <circle cx="110" cy="84" r="2.2" fill="#DCE4BF" />
                <circle cx="136" cy="104" r="2.4" fill="#566E2E" />
              </g>
            )}
            {showLotus && (
              <g>
                <rect x="132" y="54" width="20" height="14" rx="2.5" transform="rotate(14 132 54)" fill="#B8702E" stroke="#854B19" strokeWidth="1" />
                <circle cx="94" cy="90" r="2.5" fill="#8C4E1B" />
                <circle cx="122" cy="98" r="2.8" fill="#8C4E1B" />
              </g>
            )}
            {variant === 'waffle-classic' && (
              <rect x="108" y="64" width="22" height="12" rx="3" fill="#F8E7B2" stroke="#D9BA67" strokeWidth="1" />
            )}
          </g>
        )}

        {/* === PANCAKES === */}
        {isPancake && (
          <g>
            {/* Plate */}
            <ellipse cx="120" cy="136" rx="74" ry="20" fill="#FAF6F0" stroke="#D7C8B3" strokeWidth="2" />
            {/* Stacked pancakes (3 tiers) */}
            <ellipse cx="120" cy="124" rx="50" ry="15" fill={p.drinkBot} />
            <ellipse cx="120" cy="117" rx="50" ry="14" fill={p.drinkMid} />
            <ellipse cx="120" cy="106" rx="48" ry="14" fill={p.drinkBot} />
            <ellipse cx="120" cy="99" rx="48" ry="13" fill={p.drinkMid} />
            <ellipse cx="120" cy="88" rx="45" ry="13" fill={p.drinkBot} />
            <ellipse cx="120" cy="81" rx="45" ry="13" fill={p.drinkTop} />

            {/* Cascading sauce cap */}
            <path
              d="M80 81 C80 70 160 70 160 81 C160 88 152 90 148 99 C145 106 141 106 139 94 C136 86 128 88 124 103 C121 112 115 110 113 94 C110 85 100 88 97 98 C94 106 88 103 87 92 C85 87 80 86 80 81 Z"
              fill={p.sauce}
            />
            {/* Signature Stay crown garnish */}
            {isSignaturePancake ? (
              <g>
                <circle cx="120" cy="67" r="11" fill="#F8F1E7" stroke="#D5C2A9" strokeWidth="1" />
                <path
                  d="M112 65c4-4 12-4 16 0"
                  stroke="#C69763"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle cx="116" cy="68" r="1.4" fill="#3B2318" />
                <circle cx="124" cy="68" r="1.4" fill="#3B2318" />
                {/* Gold biscuit wafer */}
                <rect x="136" y="50" width="18" height="24" rx="3" transform="rotate(20 136 50)" fill="#C69763" stroke="#8C6232" strokeWidth="1.2" />
              </g>
            ) : (
              <circle cx="120" cy="70" r="8" fill="#FAF4EB" />
            )}
            {showLotus && (
              <g fill={p.crumb}>
                <circle cx="102" cy="78" r="2.2" />
                <circle cx="136" cy="76" r="2.4" />
                <circle cx="128" cy="88" r="2" />
              </g>
            )}
          </g>
        )}

        {/* === HOT COFFEE === */}
        {isHot && (
          <g>
            {/* Delicate steam wisps */}
            <path
              d="M104 54 C98 44 110 38 105 26"
              stroke="#B6997A"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.65"
            />
            <path
              d="M122 50 C116 38 128 32 122 18"
              stroke="#B6997A"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.75"
            />
            <path
              d="M139 56 C134 46 144 40 139 29"
              stroke="#B6997A"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
              opacity="0.55"
            />

            {/* Saucer */}
            <ellipse cx="120" cy="142" rx="58" ry="13" fill="#FAF5EE" stroke="#D3C3AF" strokeWidth="2" />
            <ellipse cx="120" cy="140" rx="34" ry="7" fill="#E8DCCB" />

            {/* Cup handle */}
            <path
              d="M161 84 C182 82 182 118 156 120"
              fill="none"
              stroke="#FAF5EE"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M161 84 C182 82 182 118 156 120"
              fill="none"
              stroke="#D3C3AF"
              strokeWidth="1.8"
              strokeLinecap="round"
            />

            {/* Cup body */}
            <path
              d={
                variant === 'hot-espresso' ||
                variant === 'hot-conpanna' ||
                variant === 'hot-macchiato'
                  ? 'M84 82 L156 82 L147 132 C145 140 95 140 93 132 Z'
                  : 'M74 72 L166 72 L155 130 C151 142 89 142 85 130 Z'
              }
              fill="#FAF5EE"
              stroke="#D3C3AF"
              strokeWidth="2"
            />
            {/* Minimal Stay caramel ring band */}
            <path
              d={
                variant === 'hot-espresso' ||
                variant === 'hot-conpanna' ||
                variant === 'hot-macchiato'
                  ? 'M88 106 Q120 112 152 106'
                  : 'M79 102 Q120 109 161 102'
              }
              stroke="#C69763"
              strokeWidth="2.5"
              fill="none"
              opacity="0.7"
            />

            {/* Cup interior liquid rim */}
            <ellipse
              cx="120"
              cy={
                variant === 'hot-espresso' ||
                variant === 'hot-conpanna' ||
                variant === 'hot-macchiato'
                  ? 82
                  : 72
              }
              rx={
                variant === 'hot-espresso' ||
                variant === 'hot-conpanna' ||
                variant === 'hot-macchiato'
                  ? 36
                  : 46
              }
              ry="11"
              fill={p.drinkBot}
            />
            <ellipse
              cx="120"
              cy={
                variant === 'hot-espresso' ||
                variant === 'hot-conpanna' ||
                variant === 'hot-macchiato'
                  ? 82
                  : 72
              }
              rx={
                variant === 'hot-espresso' ||
                variant === 'hot-conpanna' ||
                variant === 'hot-macchiato'
                  ? 31
                  : 41
              }
              ry="8.5"
              fill={`url(#grad-${uid})`}
            />

            {/* Latte art or whipped cream dome */}
            {variant === 'hot-conpanna' ? (
              <path
                d="M94 81 C94 64 112 58 120 50 C128 58 146 64 146 81 Z"
                fill="#FFFDF9"
                stroke="#E5D9C8"
                strokeWidth="1.2"
              />
            ) : variant === 'hot-latte' ||
              variant === 'hot-caramel-latte' ||
              variant === 'hot-mocha' ||
              variant === 'hot-caramel-mocha' ||
              variant === 'hot-irish-mocha' ||
              variant === 'hot-nescafe-milk' ? (
              <g>
                {/* Heart / rosetta foam */}
                <path
                  d="M120 77 C112 71 108 66 113 65 C116 64 119 67 120 69 C121 67 124 64 127 65 C132 66 128 71 120 77 Z"
                  fill="#FAF4EB"
                />
                {(variant === 'hot-caramel-latte' ||
                  variant === 'hot-caramel-mocha') && (
                  <path
                    d="M94 71 Q120 77 146 71"
                    stroke="#C6833A"
                    strokeWidth="2.4"
                    fill="none"
                  />
                )}
              </g>
            ) : variant === 'hot-macchiato' ? (
              <circle cx="120" cy="82" r="9" fill="#FAF4EB" />
            ) : null}
          </g>
        )}

        {/* === ICED COFFEE & MILKSHAKES / FRAPPE === */}
        {(isIced || isShake) && (
          <g>
            {/* Straw */}
            {showStraw && (
              <path
                d="M134 20 L124 72"
                stroke="#3B2318"
                strokeWidth="6"
                strokeLinecap="round"
              />
            )}

            {/* Glass back rim */}
            <ellipse cx="120" cy="54" rx="34" ry="7" fill="#FFFFFF" opacity="0.45" />

            {/* Liquid body */}
            <path
              d="M88 58 L152 58 L141 138 C139 144 101 144 99 138 Z"
              fill={`url(#grad-${uid})`}
            />

            {/* Layered visual flavor bands */}
            <path
              d="M92 92 Q120 100 148 92 L145 112 Q120 118 95 112 Z"
              fill={p.drinkMid}
              opacity="0.65"
            />
            <path
              d="M96 118 Q120 124 144 118 L141 137 C139 143 101 143 99 137 Z"
              fill={p.sauce}
              opacity="0.4"
            />

            {/* Floating ice cubes inside iced coffee & freeze */}
            {(isIced || variant === 'freeze') && (
              <g fill="#FFFFFF" opacity="0.42">
                <rect x="98" y="68" width="16" height="14" rx="3" transform="rotate(-12 98 68)" />
                <rect x="122" y="72" width="15" height="14" rx="3" transform="rotate(14 122 72)" />
                <rect x="108" y="90" width="14" height="13" rx="3" transform="rotate(6 108 90)" />
              </g>
            )}

            {/* Oreo cookie speckles */}
            {showOreo && (
              <g fill="#2A211D" opacity="0.82">
                <circle cx="106" cy="84" r="2.5" />
                <circle cx="128" cy="96" r="3" />
                <circle cx="114" cy="112" r="2.2" />
                <circle cx="134" cy="120" r="2.8" />
                <circle cx="104" cy="124" r="2" />
                <circle cx="122" cy="78" r="2" />
              </g>
            )}

            {/* Lotus crumbs inside shake */}
            {showLotus && isShake && (
              <g fill={p.crumb} opacity="0.85">
                <circle cx="108" cy="88" r="2.3" />
                <circle cx="130" cy="100" r="2.6" />
                <circle cx="118" cy="116" r="2" />
                <rect x="132" y="34" width="16" height="12" rx="2" transform="rotate(18 132 34)" fill="#B56E2D" stroke="#854B19" strokeWidth="1" />
              </g>
            )}

            {/* Glass reflection & outline */}
            <path
              d="M86 54 L154 54 L142 139 C140 146 100 146 98 139 Z"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              opacity="0.72"
            />
            <path
              d="M96 64 L103 132"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinecap="round"
              opacity="0.35"
            />

            {/* Whipped cream dome */}
            {hasWhipped && (
              <g>
                <path
                  d="M87 56 C86 38 104 34 114 28 C122 22 128 32 136 36 C148 40 154 46 153 56 Z"
                  fill="#FFFDF9"
                  stroke="#E5D9C8"
                  strokeWidth="1.2"
                />
                {/* Drizzle over whipped cream */}
                <path
                  d="M96 48 Q120 56 144 45"
                  stroke={p.sauce}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            )}

            {/* Pineapple garnish for اناناس لاتيه */}
            {showPineapple && (
              <g transform="translate(148, 52) rotate(18)">
                <path d="M-20 0 A20 20 0 0 1 20 0 Z" fill="#F0C74B" stroke="#C89B22" strokeWidth="1.5" />
                <path d="M-14 0 A14 14 0 0 1 14 0 Z" fill="#FBE28A" />
                <line x1="0" y1="0" x2="0" y2="-13" stroke="#D5A62E" strokeWidth="1" />
                <line x1="0" y1="0" x2="-9" y2="-9" stroke="#D5A62E" strokeWidth="1" />
                <line x1="0" y1="0" x2="9" y2="-9" stroke="#D5A62E" strokeWidth="1" />
              </g>
            )}

            {/* Strawberry garnish */}
            {showStrawberry && (
              <g transform="translate(145, 42) rotate(14)">
                <path
                  d="M0 14 C-10 8 -10 -4 0 -4 C10 -4 10 8 0 14 Z"
                  fill="#C84650"
                />
                <path d="M-6 -4 L0 -9 L6 -4 L2 -3 L0 -6 L-2 -3 Z" fill="#5A8340" />
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}
