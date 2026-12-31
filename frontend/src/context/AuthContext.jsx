
import { createContext, useContext, useState, useEffect } from "react";
import api from "../api/axios";

// create the empty "announcement board" (context)
const AuthContext = createContext();

//  create a provider component that will wrap our entire app and share login data
export const AuthProvider = ({ children }) => {
    //  'user' holds the logged-in user's detail
    const [user, setUser] = useState(null);

    //  'loading' starts as true if user has a valid login cookie
    const [loading, setLoading] = useState(true);

    //  check if the user is already logged in whener app loads or refreshes
    useEffect(() => {
        const checkUser = async () => {
            try {
                //  calss GET HTTP
                const res = await api.get("/auth/me");
                setUser(res.data.user);
            } catch (err) {
                //  if no valid cookie
                setUser(null);
            } finally {
                // done checking logged in or not, stop showing 'loading'
                setLoading(false);
            }
        };

        checkUser();
    }, []); // Empty array[] ,means run this check ONCE when the app first opens

    // Helper function to register a new user and save them into state
    const register = async (formData) => {
        const res = await api.post("/auth/register", formData);
        setUser(res.data.user);
        return res.data;
    };

    //  function to log in an existing user and save them into state
    const login = async (formData) => {
        const res = await api.post("/auth/login", formData);
        if (res.data?.token) {
            localStorage.setItem("token", res.data.token);
        }
        setUser(res.data.user);
        return res.data;
    };

    {/*if (res.data?.token) {
        localStorage.setItem("token", res.data.token);
    }*/}


    //  function to log out and clear the user from state
    const logout = async () => {
        await api.post("/auth/logout");
        setUser(null);
        localStorage.removeItem("token");
    };
    //   Share 'user', 'loading', 'register', 'login', and 'logout' with every screen inside {children}
    return (
        <AuthContext.Provider value={{ user, loading, register, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

//    custom shortcut hook 'useAuth()' so any page can easily grab user data
export const useAuth = () => useContext(AuthContext);