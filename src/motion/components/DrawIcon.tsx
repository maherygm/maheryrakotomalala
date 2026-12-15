/** Icône 24×24 dont les tracés se dessinent quand `active` passe à vrai. */
export type IconName = "code" | "mobile" | "pen" | "cube" | "server";

const PATHS: Record<IconName, string[]> = {
  code: ["M8 7l-5 5 5 5", "M16 7l5 5-5 5", "M14 4l-4 16"],
  mobile: ["M9 2h6a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z", "M11 18h2"],
  pen: ["M4 20l4-1 11-11-3-3L5 16l-1 4z", "M14 6l3 3"],
  cube: ["M12 2l9 5v10l-9 5-9-5V7l9-5z", "M3 7l9 5 9-5", "M12 12v10"],
  server: ["M4 5h16v5H4z", "M4 14h16v5H4z", "M8 7.5h.01", "M8 16.5h.01"],
};

export default function DrawIcon({ name, active }: { name: IconName; active: boolean }) {
  return (
    <svg className={`di${active ? " on" : ""}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {PATHS[name].map((d, i) => <path key={i} d={d} pathLength={1} style={{ transitionDelay: `calc(${i} * var(--m-stagger))` }} />)}
    </svg>
  );
}
