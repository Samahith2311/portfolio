import { BottomBar } from '@/components/BottomBar';
import { Header } from '@/components/Header';
import { RestOfPage } from '@/components/RestOfPage';
import { AllProjects } from '@/components/sections/AllProjects';
import { CommitLog } from '@/components/sections/CommitLog';
import { Connections } from '@/components/sections/Connections';
import { Contact } from '@/components/sections/Contact';
import { Handshake } from '@/components/sections/Handshake';
import { Hero } from '@/components/sections/Hero';
import { Journey } from '@/components/sections/Journey';
import { RainWater } from '@/components/sections/RainWater';
import { Skills } from '@/components/sections/Skills';
import { Streak } from '@/components/sections/Streak';
import { Work } from '@/components/sections/Work';

export default function Home() {
  return (
    <>
      <a href="#work" className="button sr-only z-20 focus:not-sr-only focus:fixed focus:top-3 focus:left-5">
        Skip to projects
      </a>
      <Header />
      <main>
        <Hero />
        <Connections />
        <Handshake />
        <Work />
        <AllProjects />
        <CommitLog />
        <RainWater />
        <Streak />
        <Skills />
        <Journey />
      </main>
      <Contact />
      <BottomBar />
      <RestOfPage />
    </>
  );
}
