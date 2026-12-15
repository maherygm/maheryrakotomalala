import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import { BEZIER } from "./tokens";

/** Point d'entrée unique : plugins enregistrés une seule fois, courbes nommées. */
gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
CustomEase.create("mOut", BEZIER.out);
CustomEase.create("mInOut", BEZIER.inOut);

export const NO_PREF = "(prefers-reduced-motion: no-preference)";
export const REDUCE = "(prefers-reduced-motion: reduce)";
export { gsap, ScrollTrigger, SplitText };
