import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Profile from "./pages/Profile.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import MainLayout from "./components/MainLayout.jsx";
import BoardPage from "./pages/BoardPage.jsx";
import "./App.css";
import CardModalDemo from "./pages/CardModalDemo.jsx";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route element={<ProtectedRoute />}>
                    <Route element={<MainLayout />}>
                        <Route path="/board" element={<Dashboard />} />
                        <Route path="/board/:id" element={<BoardPage />} />
                        <Route path="/profile" element={<Profile />} />
                        <Route path="/dev/card/:boardId/:cardId" element={<CardModalDemo />} />
                    </Route>
                </Route>

                <Route path="*" element={<Navigate to="/board" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
