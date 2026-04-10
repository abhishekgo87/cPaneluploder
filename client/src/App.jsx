import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ProviderSelect from './ProviderSelect';
import HostingerPanel from './HostingerPanel';
import GodaddyPanel from './GodaddyPanel';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ProviderSelect />} />
        <Route path="/hostinger" element={<HostingerPanel />} />
        <Route path="/godaddy" element={<GodaddyPanel />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
