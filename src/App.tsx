import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import Home from "@/pages/Home";
import Flow from "@/pages/Flow";
import Advice from "@/pages/Advice";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/flow" element={<Flow />} />
        <Route path="/advice" element={<Advice />} />
      </Routes>
    </Router>
  );
}
