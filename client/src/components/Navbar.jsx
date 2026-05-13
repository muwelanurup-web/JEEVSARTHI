import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiBell, FiSearch } from 'react-icons/fi';
import { farmerAPI } from '../services/api';

const resolveAvatarUrl = (raw) => {
  if (!raw) return null;

  // Absolute or data URL already
  if (
    raw.startsWith('http://') ||
    raw.startsWith('https://') ||
    raw.startsWith('data:')
  ) {
    return raw;
  }

  // Build from API base / current origin for relative paths like /uploads/...
  const origin = window.location.origin;
  // If backend URL is configured, strip trailing /api if present
  const apiBase = import.meta.env.VITE_API_URL || '';
  const base =
    apiBase && apiBase.startsWith('http')
      ? apiBase.replace(/\/api\/?$/, '')
      : origin;

  const path = raw.startsWith('/') ? raw : `/${raw}`;
  return `${base}${path}`;
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [profileAvatar, setProfileAvatar] = useState(null);
  const profileMenuRef = useRef(null);

  // For farmers, try to load profile photo from FarmerProfile
  useEffect(() => {
    const fetchFarmerAvatar = async () => {
      try {
        const response = await farmerAPI.getProfile();
        const profile = response.data?.data;
        if (profile?.profilePhoto) {
          setProfileAvatar(profile.profilePhoto);
        }
      } catch (err) {
        // Silent fail – navbar should still work with initials
        console.warn('Failed to load farmer profile photo for navbar', err);
      }
    };

    if (user?.role === 'farmer') {
      fetchFarmerAvatar();
    }
  }, [user]);

  // Close profile menu when clicking outside
  useEffect(() => {
    if (!showProfileMenu) return;

    const handleClickOutside = (event) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [showProfileMenu]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-[#f6f8f6] dark:bg-gray-900 border-b border-green-500/15">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Left: Logo */}
          <div className="flex items-center gap-3 text-gray-900 dark:text-gray-50">
            <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-green-500 text-white flex items-center justify-center font-bold text-sm">
                JS
              </div>
              <span className="text-lg sm:text-xl font-extrabold tracking-[0.15em]">
                JEEVSARTHI
              </span>
            </Link>
          </div>

          {/* Right: Search + icons */}
          {user && (
            <div className="flex items-center gap-2 sm:gap-4 flex-1 justify-end">
              {/* Search */}
              <label className="hidden md:flex flex-col min-w-40 !h-10 max-w-md">
                <div className="flex w-full flex-1 items-stretch h-full rounded-full overflow-hidden bg-green-500/10">
                  <div className="flex items-center justify-center pl-3 text-gray-500">
                    <FiSearch className="w-4 h-4" />
                  </div>
                  <input
                    className="form-input flex w-full min-w-0 flex-1 border-none bg-transparent text-gray-800 dark:text-gray-100 text-sm px-3 focus:outline-none focus:ring-0 placeholder:text-gray-500"
                    placeholder="Search..."
                  />
                </div>
              </label>

              {/* Alerts icon */}
              <button
                type="button"
                onClick={() => navigate('/dashboard/alerts')}
                className="flex items-center justify-center rounded-xl h-10 w-10 bg-green-500/10 text-gray-800 dark:text-gray-100 hover:bg-green-500/20 transition-colors"
              >
                <FiBell className="w-5 h-5" />
              </button>

              {/* Avatar + profile menu */}
              <div className="relative hidden sm:block" ref={profileMenuRef}>
                {/** Prefer farmer profile photo if available, then user avatar */}
                {/** This handles base64 (data URL), absolute and relative URLs */}
                {(() => {
                  const rawAvatar =
                    profileAvatar ||
                    user?.avatar ||
                    user?.profilePhoto ||
                    '';
                  const avatarUrl = resolveAvatarUrl(rawAvatar);

                  return (
                <button
                  type="button"
                  onClick={() => setShowProfileMenu((prev) => !prev)}
                  className="rounded-full h-10 w-10 bg-center bg-cover bg-no-repeat ring-2 ring-offset-2 ring-offset-green-100 ring-green-500 overflow-hidden"
                  aria-label="Profile menu"
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={user.name || 'Profile'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-green-500 text-white text-sm font-semibold">
                      {(user?.name || 'U')
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}
                </button>
                  );
                })()}

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-gray-800 rounded-lg shadow-lg py-2 z-50 border border-gray-100 dark:border-gray-700">
                    {user.role === 'farmer' && (
                      <>
                        <NavbarLink
                          to="/dashboard/farmer/profile"
                          label="My Profile"
                          onClick={() => setShowProfileMenu(false)}
                        />
                        <NavbarLink
                          to="/dashboard/farmer/animals/add"
                          label="Add Animal"
                          onClick={() => setShowProfileMenu(false)}
                        />
                        <NavbarLink
                          to="/dashboard/farmer/animals"
                          label="Animals"
                          onClick={() => setShowProfileMenu(false)}
                        />
                        <NavbarLink
                          to="/dashboard/alerts"
                          label="Alerts"
                          onClick={() => setShowProfileMenu(false)}
                        />
                        <NavbarLink
                          to="/dashboard/consultation/request"
                          label="Consultation"
                          onClick={() => setShowProfileMenu(false)}
                        />
                        <NavbarLink
                          to="/dashboard/mrl-usage"
                          label="MRL Usage Overview"
                          onClick={() => setShowProfileMenu(false)}
                        />
                      </>
                    )}
                    {user.role === 'vet' && (
                      <>
                        <NavbarLink
                          to="/dashboard/vet"
                          label="Dashboard"
                          onClick={() => setShowProfileMenu(false)}
                        />
                        <NavbarLink
                          to="/dashboard/vet/profile"
                          label="My Profile"
                          onClick={() => setShowProfileMenu(false)}
                        />
                        <NavbarLink
                          to="/dashboard/treatment/add"
                          label="Add Treatment"
                          onClick={() => setShowProfileMenu(false)}
                        />
                        <NavbarLink
                          to="/dashboard/consultation/vet"
                          label="Consultation Requests"
                          onClick={() => setShowProfileMenu(false)}
                        />
                        <NavbarLink
                          to="/dashboard/alerts"
                          label="Alerts"
                          onClick={() => setShowProfileMenu(false)}
                        />
                      </>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="block w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

const NavbarLink = ({ to, label, onClick }) => (
  <Link
    to={to}
    onClick={onClick}
    className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
  >
    {label}
  </Link>
);

export default Navbar;

