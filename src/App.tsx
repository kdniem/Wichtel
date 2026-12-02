import { HashRouter, Route, Routes } from 'react-router-dom';
import { Home } from './pages/Home';
import { CreateFamily } from './pages/CreateFamily';
import { Gate } from './pages/Gate';
import { StagePage } from './pages/StagePage';
import { WishesPage } from './pages/WishesPage';
import { DrawPage } from './pages/DrawPage';
import { MorePage } from './pages/MorePage';
import { Onboarding } from './pages/Onboarding';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/neu" element={<CreateFamily />} />
        <Route path="/hallo" element={<Onboarding />} />
        <Route path="/f/:slug" element={<Gate />}>
          <Route index element={<StagePage />} />
          <Route path="w/:memberId" element={<WishesPage />} />
          <Route path="los" element={<DrawPage />} />
          <Route path="mehr" element={<MorePage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
