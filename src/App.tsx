import { useCallback, useState } from "react";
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
import { usePageTransition, useSmoothScroll } from "./motion";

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
        <Hero ready={ready} /><Intro /><Works /><Services /><Process /><About /><Resume /><Faq /><Closing />
      </main>
      <Footer />
    </>
  );
}
