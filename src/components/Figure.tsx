import { useState } from "react";

/** Avatar : /public/avatar.webp (PNG en secours via onError → SVG). */
const AVATAR = "/avatar.webp";

export default function Figure() {
  const [missing, setMissing] = useState(false);
  if (missing) return <FigureSvg />;
  return (
    <div className="fig fig-photo" aria-hidden="true">
      <img className="fig-img" src={AVATAR} alt="" decoding="async" onError={() => setMissing(true)} />
    </div>
  );
}

/** Personnage vectoriel ORIGINAL, en couches pour l'effet de profondeur. */
function FigureSvg() {
  return (
    <div className="fig" aria-hidden="true">
      <svg viewBox="0 0 400 520" className="fig-svg">
        <g className="L-body">
          <path d="M-20 520 C0 430 90 395 150 380 L250 380 C310 395 400 430 420 520Z" fill="#1a1210" />
          <path d="M150 380 L200 440 L250 380Z" fill="#2b1d17" />
        </g>
        <g className="L-neck"><path d="M165 330 L165 395 Q200 425 235 395 L235 330Z" fill="#8f4f2d" /></g>
        <g className="L-head">
          <ellipse cx="108" cy="240" rx="16" ry="26" fill="#a85f38" />
          <ellipse cx="292" cy="240" rx="16" ry="26" fill="#a85f38" />
          <ellipse cx="200" cy="235" rx="92" ry="112" fill="#b96d42" />
          <path d="M110 255 Q120 345 200 352 Q280 345 290 255 Q250 300 200 296 Q150 300 110 255Z" fill="#2a1710" />
          <ellipse cx="140" cy="262" rx="22" ry="14" fill="#e0805a" opacity=".45" />
        </g>
        <g className="L-feat">
          <path d="M142 205 Q162 192 184 203" stroke="#1a0e0a" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M218 203 Q240 192 258 205" stroke="#1a0e0a" strokeWidth="7" fill="none" strokeLinecap="round" />
          <ellipse cx="164" cy="226" rx="17" ry="10" fill="#fff6ec" />
          <ellipse cx="236" cy="226" rx="17" ry="10" fill="#fff6ec" />
          <circle className="pupil" cx="164" cy="226" r="7" fill="#140b08" />
          <circle className="pupil" cx="236" cy="226" r="7" fill="#140b08" />
          <path d="M198 232 Q188 262 200 272 Q214 270 212 262" stroke="#8a4a2a" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M176 308 Q200 318 224 308" stroke="#c98e72" strokeWidth="6" fill="none" strokeLinecap="round" />
        </g>
        <g className="L-hair">
          {[[118,150,44],[160,118,50],[210,108,54],[258,126,50],[290,170,42],[100,196,30],[304,214,26],[180,140,40],[236,146,40]].map(([x,y,r],i)=>(
            <circle key={i} cx={x} cy={y} r={r} fill="#120c0a" />
          ))}
          <path d="M150 112 Q200 86 252 108 Q210 100 150 112Z" fill="#f1e2c9" />
        </g>
      </svg>
    </div>
  );
}
