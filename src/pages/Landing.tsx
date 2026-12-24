import { DemoProvider } from '../lib/DemoProvider';
import Hero from '../sections/Hero';
import Nav from '../sections/Nav';
import Packs from '../sections/Packs';
import Privacy from '../sections/Privacy';
import Recap from '../sections/Recap';
import Rocket from '../sections/Rocket';
import Types from '../sections/Types';

export default function Landing() {
  return (
    <DemoProvider>
      <Nav />
      <main><Hero /><Types /><Rocket /><Recap /><Privacy /><Packs /></main>
    </DemoProvider>
  );
}
