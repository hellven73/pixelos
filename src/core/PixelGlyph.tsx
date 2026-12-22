import type { AppId } from "./types";
import type { ReactNode } from "react";
export function PixelGlyph({
  id,
  fallback,
}: {
  id: AppId;
  fallback: ReactNode;
}) {
  const shapes: Partial<Record<AppId, ReactNode>> = {
    files: (
      <>
        <path
          fill="currentColor"
          d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10H3Z"
        />
        <path fill="#73c9ff" d="M3 10h18v2H3z" />
        <path stroke="#2674d9" strokeWidth="1.5" d="M5 15h14" />
      </>
    ),
    mail: (
      <>
        <rect x="2.5" y="5" width="19" height="14" rx="3" fill="currentColor" />
        <path d="m4 8 8 6 8-6" stroke="#367bdc" strokeWidth="1.7" fill="none" />
      </>
    ),
    chat: (
      <>
        <path d="M4 7.2c0-2.2 1.8-4 4-4h8c2.2 0 4 1.8 4 4v5.2c0 2.2-1.8 4-4 4h-1.2l-2.8 3-2.8-3H8c-2.2 0-4-1.8-4-4Z" fill="currentColor"/>
        <path d="M8 9h1.5M14.5 9H16M8 13h8" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
      </>
    ),
    tube: (
      <>
        <rect x="2.5" y="5" width="19" height="14" rx="4" fill="currentColor" />
        <path d="m10 8 6 4-6 4Z" fill="#fff" />
      </>
    ),
    music: (
      <>
        <path
          fill="currentColor"
          d="M10 4v12a3.8 3.8 0 1 0 2 3V9l7-2v7a3.8 3.8 0 1 0 2 3V2Z"
        />
      </>
    ),
    notes: (
      <>
        <rect x="5" y="2" width="14" height="20" rx="2" fill="currentColor" />
        <path stroke="#e9ba4e" strokeWidth="1.4" d="M8 8h8M8 12h8M8 16h5" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="4" width="18" height="18" rx="3" fill="currentColor" />
        <path stroke="#ce3450" strokeWidth="2" d="M3 9h18M8 3v4M16 3v4" />
        <path fill="#ce3450" d="M7 12h3v3H7zm7 0h3v3h-3zm-7 5h3v2H7z" />
      </>
    ),
    photos: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" />
        <circle cx="15" cy="8" r="2.2" fill="#f2a43e" />
        <path d="m4 17 6-7 4 4 3-3 4 6v3H4" fill="#8c58d0" />
      </>
    ),
    wallpapers: (
      <>
        <rect x="2" y="4" width="20" height="16" rx="3" fill="currentColor" />
        <path fill="#3c83ad" d="M3 16 9 9l5 7 4-4 3 4v3H3Z" />
        <circle cx="17" cy="8" r="2" fill="#e6a74e" />
      </>
    ),
    maps: (
      <>
        <path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3Z" fill="#f7fff8" />
        <path fill="#85d1ad" d="m9 3 6 3v15l-6-3Z" />
        <path
          d="m4 15 5-4 6 3 5-5"
          fill="none"
          stroke="#237ba7"
          strokeWidth="2"
        />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="10" fill="currentColor" />
        <path
          d="M12 5v7l5 3"
          stroke="#3c3d48"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      </>
    ),
    terminal: (
      <>
        <rect
          x="2"
          y="4"
          width="20"
          height="16"
          rx="3"
          stroke="currentColor"
          strokeWidth="1.4"
          fill="none"
        />
        <path
          d="m6 8 4 4-4 4m7 0h5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </>
    ),
    settings: (
      <>
        <path
          fill="currentColor"
          d="m10 2 4 0 1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1 2-1Z"
        />
        <circle cx="12" cy="12" r="5" fill="#566475" />
        <circle cx="12" cy="12" r="2.6" fill="#b8c1cb" />
      </>
    ),
    arcade: (
      <>
        <path d="M7 6h10c3 0 5 6 5 9s-2 5-5 2l-2-2H9l-2 2c-3 3-5 1-5-2s2-9 5-9Z" fill="currentColor"/>
        <path d="M7 9v5m-2.5-2.5h5" stroke="#fff" stroke-width="1.7"/>
        <circle cx="17" cy="10" r="1.2" fill="#fff"/><circle cx="19" cy="13" r="1.2" fill="#fff"/>
      </>
    ),
    store: (
      <>
        <rect x="4" y="7" width="16" height="15" rx="3" fill="currentColor" />
        <path
          d="M8 8V6a4 4 0 0 1 8 0v2"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M12 11v7m-3-3h6"
          stroke="#326bcc"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </>
    ),
    weather: (
      <>
        <circle cx="15" cy="8" r="5" fill="#ffda75" />
        <path
          fill="#fff"
          d="M6 19a5 5 0 0 1-1-10 6 6 0 0 1 11 2 4 4 0 1 1 2 8Z"
        />
      </>
    ),
    tasks: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="3" fill="currentColor" />
        <path
          d="m7 8 2 2 3-4m-5 9 2 2 3-4m2-4h3m-3 7h3"
          stroke="#27976f"
          strokeWidth="1.5"
          fill="none"
        />
      </>
    ),
    ai: (
      <>
        <path d="M12 2.5c1.7 0 3.3 1.3 3.7 3l.4 1.7 1.7-.4c1.7-.4 3.5.4 4.3 1.9.8 1.5.4 3.4-.9 4.5l-1.3 1.1 1.3 1.1c1.3 1.1 1.7 3 .9 4.5-.8 1.5-2.6 2.3-4.3 1.9l-1.7-.4-.4 1.7c-.4 1.7-2 3-3.7 3s-3.3-1.3-3.7-3l-.4-1.7-1.7.4c-1.7.4-3.5-.4-4.3-1.9-.8-1.5-.4-3.4.9-4.5l1.3-1.1-1.3-1.1c-1.3-1.1-1.7-3-.9-4.5.8-1.5 2.6-2.3 4.3-1.9l1.7.4.4-1.7c.4-1.7 2-3 3.7-3Z" fill="none" stroke="currentColor" stroke-width="1.7"/>
        <circle cx="12" cy="12" r="2.5" fill="currentColor"/>
      </>
    ),
    wrapped: (
      <>
        <path d="M4 19V9m5 10V5m6 14v-7m5 7V3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
        <path d="M4 7c5-4 10 3 16-2" stroke="#fff" strokeWidth="1.4" fill="none"/>
      </>
    ),
    lens: (
      <>
        <path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" strokeWidth="1.8"/>
        <circle cx="11" cy="11" r="4" fill="none" stroke="currentColor" strokeWidth="1.8"/>
        <path d="m14 14 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        <path d="M7 6h3M14 6h3" stroke="#fff" strokeWidth="1.2" strokeLinecap="round"/>
      </>
    ),
    code: (
      <>
        <path
          d="m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </>
    ),
    trip: (
      <>
        <path
          fill="currentColor"
          d="m21 2 1 2-7 8 4 7-2 2-6-6-3 3 1 3-2 1-3-4-3-3 1-2 4 1 3-3-6-6 2-2 7 4Z"
        />
      </>
    ),
    study: (
      <>
        <path fill="currentColor" d="m1 8 11-5 11 5-11 5Z" />
        <path d="M5 11v6c4 4 10 4 14 0v-6l-7 4Z" fill="currentColor" />
        <path d="M22 9v7" stroke="currentColor" strokeWidth="1.6" />
      </>
    ),
    calculator: (
      <>
        <rect x="4" y="2" width="16" height="20" rx="3" fill="currentColor" />
        <rect x="7" y="5" width="10" height="4" rx="1" fill="#333942" />
        <path
          fill="#333942"
          d="M7 12h3v3H7zm7 0h3v3h-3zm-7 5h3v3H7zm7 0h3v3h-3z"
        />
      </>
    ),
    pixelcalc: (
      <>
        <rect x="4" y="2" width="16" height="20" rx="3" fill="currentColor" />
        <path
          d="M7 8h10m-7 4v6m-3-3h6m3-2 3 4m-3 0 3-4"
          stroke="#282338"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </>
    ),
    pixelchess: (
      <>
        <path
          fill="currentColor"
          d="M8 3 15 2l4 5-4 4 1 4 3 4v3H5v-3l3-3 1-6-5 2-2-3Z"
        />
        <circle cx="13" cy="6" r="1.2" fill="#6e4cae" />
      </>
    ),
    console: (
      <>
        <path fill="currentColor" d="M4 3h16v18H4z" />
        <path d="M7 6h10v10H7z" fill="#278038" />
        <circle cx="12" cy="18" r="1" fill="#278038" />
      </>
    ),
    entertainment: (
      <>
        <rect x="2" y="4" width="20" height="16" rx="4" fill="currentColor" />
        <path d="m10 8 6 4-6 4Z" fill="#40265e" />
      </>
    ),
    studio: (
      <>
        <path fill="currentColor" d="M3 5h18v14H3Z" />
        <path d="m6 16 5-8 3 5 2-3 3 6Z" fill="#9a4fb1" />
      </>
    ),
    websites: (
      <>
        <circle cx="12" cy="12" r="10" fill="currentColor" />
        <path
          d="M2 12h20M12 2c-7 5-7 15 0 20 7-5 7-15 0-20Z"
          fill="none"
          stroke="#3976c2"
          strokeWidth="1.6"
        />
      </>
    ),
    welcome: (
      <>
        <path
          fill="currentColor"
          d="m3 3 8 0 0 8-8 0Zm10 0h8v8h-8ZM3 13h8v8H3Zm10 0h8v8h-8Z"
        />
      </>
    ),
    pixelid: (
      <>
        <path
          d="M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6Z"
          fill="currentColor"
        />
        <circle cx="12" cy="10" r="3" fill="#7755be" />
        <path d="M7 17a5 5 0 0 1 10 0" fill="#7755be" />
      </>
    ),
  };
  return shapes[id] ? (
    <svg className="pixel-glyph" viewBox="0 0 24 24" aria-hidden="true">
      {shapes[id]}
    </svg>
  ) : (
    <>{fallback}</>
  );
}
