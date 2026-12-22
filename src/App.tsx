import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { OnePage } from './pages/OnePage';

// One scrolling page: home, works, about. The old /works, /newworks and
// /about addresses open the same page scrolled to that section.
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<OnePage />} />
        <Route path="/works" element={<OnePage initial="works" />} />
        <Route path="/newworks" element={<OnePage initial="works" />} />
        <Route path="/about" element={<OnePage initial="about" />} />
        <Route path="*" element={<OnePage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
