"use client";

import { ArrowLeft, ArrowRight, Bell, Heart, ImageIcon, Search, ShoppingBag } from "lucide-react";
import type { ReactNode } from "react";

import type { HeaderLook } from "@/lib/api/banners";
import { INK, inkOn } from "@/lib/utils/photo-colours";
import { COOKIE, STAR, scallopPath, wavyPath } from "@/lib/utils/shapes";
import { cn } from "@/lib/utils/cn";

/*
 * What the app will show, drawn the way the app draws it. Everything is
 * measured in the app's own points on a phone 412 wide (`u`), so a preview is
 * right at any size.
 */
const W = 412;
const u = (points: number) => `${(points / W) * 100}cqw`;

function Phone({ height, className, children, label }: { height: number; className?: string; children: ReactNode; label: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn("relative w-full overflow-hidden select-none text-[#14204A]", className)}
      style={{ containerType: "inline-size", aspectRatio: `${W} / ${height}` }}
    >
      {children}
    </div>
  );
}

function Wavy({ size, fill, kind, style }: { size: number; fill: string; kind: { waves: number; depth: number }; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="absolute" style={{ width: u(size), height: u(size), ...style }}>
      <path d={wavyPath(100, kind.waves, kind.depth)} fill={fill} />
    </svg>
  );
}

function Scallops({ height, fill }: { height: number; fill: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${height}`} aria-hidden className="absolute inset-0 w-full" preserveAspectRatio="none">
      <path d={scallopPath(W, height)} fill={fill} />
    </svg>
  );
}

const Round = ({ children, square }: { children: ReactNode; square?: boolean }) => (
  <span className="bg-white flex items-center justify-center flex-shrink-0" style={{ width: u(48), height: u(48), borderRadius: square ? u(16) : "50%" }}>
    {children}
  </span>
);

function Brand({ ink, plain }: { ink: string; plain?: boolean }) {
  const icon = { width: u(23), height: u(23) };
  return (
    <div className="absolute flex items-center" style={{ left: u(16), right: u(16), top: u(34), height: u(52), gap: u(8) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo_cm.png" alt="" style={{ width: u(38), height: u(38) }} />
      <span className="font-semibold leading-none" style={{ fontSize: u(25), color: ink }}>
        Carnet<span className="font-normal" style={{ fontSize: u(13) }}>MMM</span>
      </span>
      <span className="ml-auto flex" style={{ gap: u(8) }}>
        {plain ? (
          <>
            <Heart style={icon} />
            <Bell style={icon} />
          </>
        ) : (
          <>
            <Round><Heart style={icon} /></Round>
            <Round square><Bell style={icon} /></Round>
          </>
        )}
      </span>
    </div>
  );
}

function SearchBox({ button }: { button?: string }) {
  return (
    <div
      className="absolute bg-white flex items-center text-[#656C82]"
      style={{ left: u(16), right: u(16), top: u(96), height: u(56), borderRadius: u(28), paddingLeft: u(20), paddingRight: u(6), gap: u(12), fontSize: u(16) }}
    >
      <Search className="text-[#14204A]" style={{ width: u(24), height: u(24) }} />
      Search “long book”
      {button && (
        <span className="ml-auto rounded-full flex items-center justify-center" style={{ width: u(44), height: u(44), background: button, color: inkOn(button) }}>
          <ArrowRight style={{ width: u(20), height: u(20) }} />
        </span>
      )}
    </div>
  );
}

export interface HeaderWords {
  title: string;
  subtitle: string;
  button: string;
  imageUrl: string | null;
}

/** The top of the home page as a colour header. */
export function HeaderPreview({ words, look, className }: { words: HeaderWords; look: HeaderLook; className?: string }) {
  const H = 452;
  const ink = inkOn(look.background);
  const button = look.button ?? (ink === INK ? INK : "#FFFFFF");
  const title = words.title || "Your heading";
  const size = title.length > 24 ? 27 : title.length > 14 ? 32 : 37;
  return (
    <Phone height={H + 12} label="The top of the home page, as customers will see it" className={cn("bg-[#F4F5F8]", className)}>
      <Scallops height={H} fill={look.background} />
      <Brand ink={ink} />
      <SearchBox button={button} />
      <div className="absolute" style={{ right: u(-14), top: u(168), width: u(252), height: u(252) }}>
        <Wavy size={252} fill={look.shape} kind={COOKIE} />
        {look.star && <Wavy size={66} fill={look.star} kind={STAR} style={{ left: u(-18), bottom: u(8) }} />}
        {words.imageUrl ? (
          look.picture === "cutout" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={words.imageUrl} alt="" className="absolute object-contain object-bottom" style={{ left: u(20), top: u(-6), width: u(212), height: u(240) }} />
          ) : (
            <span className="absolute bg-white overflow-hidden shadow-lg" style={{ left: u(48), top: u(28), width: u(154), height: u(192), borderRadius: u(16), border: `${u(5)} solid #fff`, transform: "rotate(6deg)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={words.imageUrl} alt="" className="w-full h-full object-cover" style={{ borderRadius: u(11) }} />
            </span>
          )
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center text-[#656C82]" style={{ fontSize: u(13), gap: u(6) }}>
            <ImageIcon style={{ width: u(34), height: u(34) }} /> Your picture
          </span>
        )}
      </div>
      <div className="absolute flex flex-col justify-center items-start" style={{ left: u(20), top: u(164), width: u(192), height: u(258), color: ink }}>
        <p className="font-extrabold w-full" style={{ fontSize: u(size), lineHeight: 1.03, letterSpacing: "-0.03em", overflowWrap: "break-word", opacity: words.title ? 1 : 0.5 }}>
          {title}
        </p>
        {words.subtitle && <p className="font-medium" style={{ fontSize: u(16), lineHeight: 1.3, marginTop: u(8) }}>{words.subtitle}</p>}
        {words.button && (
          <span className="font-bold flex items-center max-w-full truncate" style={{ marginTop: u(18), height: u(50), padding: `0 ${u(24)}`, borderRadius: u(25), background: button, color: inkOn(button), fontSize: u(16) }}>
            {words.button}
          </span>
        )}
      </div>
    </Phone>
  );
}

/** The top of the home page with a picture banner. */
export function PicturePreview({ imageUrl, title, className }: { imageUrl: string | null; title?: string; className?: string }) {
  return (
    <Phone height={464} label="The top of the home page with a picture banner" className={cn("bg-[#F4F5F8]", className)}>
      <Brand ink={INK} plain />
      <SearchBox />
      <div className="absolute overflow-hidden bg-[#14204A] text-white flex items-center justify-center text-center font-bold" style={{ left: u(16), right: u(16), top: u(168), aspectRatio: "16 / 9", borderRadius: u(28), fontSize: u(26), padding: imageUrl ? 0 : u(20) }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {imageUrl ? <img src={imageUrl} alt="" className="w-full h-full object-cover" /> : (title ?? "Your picture")}
      </div>
      <p className="absolute font-bold" style={{ left: u(16), top: u(400), fontSize: u(21) }}>Shop by category</p>
    </Phone>
  );
}

/**
 * The photo at the top of a product's page: edge to edge, or as a print on a
 * colour. Only the background differs; the rest of the page is the same.
 */
export function PhotoStage({ photos, backdrop, className }: { photos: string[]; backdrop: string | null; className?: string }) {
  const icon = { width: u(22), height: u(22) };
  const none = <ImageIcon className="text-[#656C82]" style={{ width: u(44), height: u(44) }} />;
  return (
    <Phone height={458} label={backdrop ? "The photo on a colour" : "The photo edge to edge"} className={cn("bg-[#F1F2F6]", className)}>
      {backdrop ? (
        <>
          <span className="absolute inset-0" style={{ background: backdrop }} />
          <Wavy size={330} fill="#FFFFFF" kind={COOKIE} style={{ left: u(41), top: u(80) }} />
          <span
            className="absolute bg-white overflow-hidden flex items-center justify-center"
            style={{ left: u(99.5), top: u(106.5), width: u(213), height: u(277), borderRadius: u(18.5), border: `${u(5)} solid #fff`, boxShadow: "0 1cqw 5cqw rgb(11 18 48 / .22)", transform: "rotate(-6deg)" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {photos[0] ? <img src={photos[0]} alt="" className="w-full h-full object-cover" style={{ borderRadius: u(13.5) }} /> : none}
          </span>
        </>
      ) : photos[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photos[0]} alt="" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center">{none}</span>
      )}
      <div className="absolute flex justify-between" style={{ left: u(12), right: u(12), top: u(38) }}>
        <Round><ArrowLeft style={icon} /></Round>
        <span className="flex" style={{ gap: u(8) }}>
          <Round><Heart style={icon} /></Round>
          <Round><ShoppingBag style={icon} /></Round>
        </span>
      </div>
      {photos.length > 1 && (
        <span className="absolute text-white font-medium" style={{ right: u(12), bottom: u(44), padding: `${u(7)} ${u(14)}`, borderRadius: u(20), background: "rgb(11 18 48 / .95)", fontSize: u(12.5) }}>
          1 of {photos.length}
        </span>
      )}
      <span className="absolute inset-x-0 bottom-0 bg-white" style={{ height: u(32), borderRadius: `${u(32)} ${u(32)} 0 0` }} />
    </Phone>
  );
}
