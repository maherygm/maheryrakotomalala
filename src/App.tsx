import { Suspense, lazy, useCallback, useState } from "react";
import Preloader from "./components/Preloader";
import FloatingNav from "./components/FloatingNav";
import Hero from "./components/Hero";
import Intro from "./components/Intro";
import Works from "./components/Works";
import Services from "./components/Services";
import Process from "./components/Process";
import About from "./components/About";
import Resume from "./components/Resume";
import Faq from "./components/Faq";
import Closing from "./components/Closing";
import Footer from "./components/Footer";
import StoryAct from "./components/build/StoryAct";
const PageStory3D = lazy(() => import("./components/build/PageStory3D"));
import { usePageTransition, useSmoothScroll } from "./motion";

/** Les dix livres : quatre sont portés par une section (hero, travaux, méthode, CV) ; les autres (StoryAct) introduisent ce qui les suit (Janus → le seuil, la Sibylle → les métiers…). */
export default function App() {
  const [ready, setReady] = useState(false);
  useSmoothScroll();
  usePageTransition();
  const done = useCallback(() => setReady(true), []);
  return (
    <>
      <Preloader onDone={done} />
      <FloatingNav />
      <main id="main">
        <Hero ready={ready} />
        <StoryAct i={1} />
        <Intro />
        <StoryAct i={2} />
        <Works />
        <StoryAct i={4} />
        <Services />
        <StoryAct i={5} />
        <Process />
        <StoryAct i={7} />
        <About />
        <Resume />
        <Faq />
        <StoryAct i={9} />
        <Closing />
      </main>
      <Footer />
      <Suspense fallback={null}><PageStory3D /></Suspense>
    </>
  );
}
