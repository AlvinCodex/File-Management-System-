import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

// Fake user for now. Later this comes from the backend after a real login.
const DEMO_USER = {
  name: "Sarah Johnson",
  initials: "SJ",
  role: "Finance Manager",
  department: "Finance",
  email: "sarah.johnson@babcockgroup.com",
  phone: "+234 800 000 0000",
  employeeId: "BIG-0142",
  joined: "March 2022",
};

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function loadUser() {
  try {
    const saved = localStorage.getItem("fms_user");
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function saveUser(user) {
  try {
    localStorage.setItem("fms_user", JSON.stringify(user));
  } catch {
    /* storage unavailable: the change lasts for this session only */
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);

  function login() {
    setUser(DEMO_USER);
    saveUser(DEMO_USER);
  }

  function logout() {
    setUser(null);
    try {
      localStorage.removeItem("fms_user");
    } catch {
      /* ignore */
    }
  }

  // Used by the Settings page to save profile changes
  function updateUser(changes) {
    const next = { ...user, ...changes };
    if (changes.name) next.initials = getInitials(changes.name);
    setUser(next);
    saveUser(next);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}