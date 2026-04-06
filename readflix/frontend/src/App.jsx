import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import BookPage from "./pages/BookPage";
import Reader from "./pages/Reader";
import Profile from "./pages/Profile";
import Library from "./pages/Library";
import Admin from "./pages/Admin";
import LibraryBookPage from "./pages/LibraryBookPage"; // ✅ import the new component

function App() {
    return (
        <BrowserRouter>
            <Navbar />

            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/book/:id" element={<BookPage />} />
                <Route path="/reader/:id" element={<Reader />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/library" element={<Library />} />
                {/* ✅ New route for individual library book page */}
                <Route path="/library/book/:id" element={<LibraryBookPage />} />
                <Route path="/admin" element={<Admin />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;