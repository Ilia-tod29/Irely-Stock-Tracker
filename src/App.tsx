import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { DEFAULT_USER_STATE } from './utils/constants';
import NavBar from './components/NavBar';
import Home from './pages/Home';
import AddStock from './pages/AddStock';
import AddUser from './pages/AddUser';
import PageNotFound from './pages/PageNotFound';
import SignIn from './pages/SignIn';
import Reports from './pages/Reports';
import { getCookie, setCookie } from './utils/utils';
import Sells from './pages/ Sells';
import Loads from './pages/Loads';
import Archive from './pages/Archive';
import PriceList from './pages/PriceList';
import { CurrencyProvider } from './context/CurrencyContext';

const App: React.FC = () => {
  return (
    <CurrencyProvider>
      <Router>
        <AppContent />
      </Router>
    </CurrencyProvider>
  );
};

const AppContent: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(DEFAULT_USER_STATE);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const authData = getCookie('auth');
    const currentUser = authData ? JSON.parse(authData) : null;
    if (currentUser?.user?.isLogged) {
      setIsLoggedIn(true);
      setUser(currentUser.user);
    } else {
      setIsLoggedIn(false);
    } 
  }, []);

  useEffect(() => {
    user.isLogged ? setIsLoggedIn(true) : setIsLoggedIn(false);
  }, [user]);

  useEffect(() => {
    if (isLoggedIn) {
      setCookie('lastPath', location.pathname);
    }
  }, [isLoggedIn, location.pathname]);

  useEffect(() => {
    const lastPath = getCookie('lastPath');
    if (lastPath && isLoggedIn) {
      navigate(lastPath);
    }
  }, [isLoggedIn, navigate]);


  return (
    <>
      {isLoggedIn && <NavBar user={user} setUser={setUser}/>}
      <Routes>
        <Route path="/sign-in" element={isLoggedIn ? <Navigate to="/" /> : <SignIn user={user} setUser={setUser} />} />
        {isLoggedIn ? (
            <>
              <Route path="/" element={<Home user={user}/>} />
              <Route path="/price-list" element={<PriceList />} />
              <Route path="/sells" element={<Sells user={user} />} />
              <Route path="/reports" element={<Reports user={user} />} />
              {user.isAdmin && (
                <>
                  <Route path="/loads" element={<Loads user={user} />} />
                  <Route path="/archive" element={<Archive />} />
                  <Route path="/add-stock" element={<AddStock />} />
                  <Route path="/add-user" element={<AddUser />} />
                </>
              )}
              <Route path="*" element={<PageNotFound />} />
            </>
          ) : (
            <Route path="*" element={<Navigate to="/sign-in" />} />
          )}
      </Routes>
    </>
  );
};

export default App;