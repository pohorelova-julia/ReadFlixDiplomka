import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import BookPage from "./pages/BookPage";
import Reader from "./pages/Reader";
import PdfReader from "./components/PdfReader";
import LibraryBookPage from "./pages/LibraryBookPage"; // додано
import Profile from "./pages/Profile";
import Library from "./pages/Library";
import Admin from "./pages/Admin";
import UserProfile from "./pages/UserProfile";
import Friends from "./pages/Friends";
import OAuthSuccess from "./pages/OAuthSuccess";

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
                <Route path="/pdf-reader/:id" element={<PdfReader />} />
                <Route path="/library-book/:id" element={<LibraryBookPage />} />   {/* новий маршрут */}
                <Route path="/profile" element={<Profile />} />
                <Route path="/library" element={<Library />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/user/:userId" element={<UserProfile />} />
                <Route path="/friends" element={<Friends />} />
                <Route path="/oauth-success" element={<OAuthSuccess />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;