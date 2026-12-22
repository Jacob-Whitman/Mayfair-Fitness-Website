import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

export const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { href: "/mayfair-philadelphia", label: "Our Gym" },
    { href: "/memberships", label: "Memberships" },
    { href: "/about-us", label: "Why Us" },
    { href: "/contact-us", label: "Contact Us" },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass" data-testid="navbar">
      <nav className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo: wide when space (md+), compact on mobile */}
          <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
            <img
              src="/images/mayfair-logo-wide.png"
              alt="Mayfair Fitness"
              className="h-8 md:h-9 lg:h-10 w-auto object-contain hidden md:block"
            />
            <img
              src="/images/mayfair-logo-wide.png"
              alt="Mayfair Fitness"
              className="h-8 w-auto object-contain md:hidden"
            />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6 lg:gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className={`text-sm uppercase tracking-wider font-medium transition-colors whitespace-nowrap ${
                  isActive(link.href) 
                    ? "text-brand-maroon" 
                    : "text-gray-700 hover:text-brand-maroon"
                }`}
                data-testid={`nav-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* CTA Button */}
          <div className="hidden md:flex items-center gap-4">
            <Link to="/memberships">
              <Button
                className="bg-brand-maroon hover:bg-brand-maroon-hover text-white font-bold uppercase tracking-wider rounded-lg shadow-soft hover:shadow-neon-maroon transition-all duration-200 hover:-translate-y-0.5"
                data-testid="nav-join-now-btn"
              >
                <MapPin className="w-4 h-4 mr-2" />
                Join Now
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-3 text-gray-900"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle menu"
            data-testid="mobile-menu-toggle"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </nav>
      {/*
      Site-wide announcement banner — uncomment and edit when needed:
      <div className="w-full bg-red-600 text-white text-center text-xs md:text-sm font-semibold py-2 px-3">
        Announcement text here.
      </div>
      */}

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-t border-gray-200 shadow-lg"
            data-testid="mobile-menu"
          >
            <div className="px-4 py-6 space-y-4">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  onClick={() => setIsOpen(false)}
                  className={`block py-2 text-lg uppercase tracking-wider font-medium ${
                    isActive(link.href) 
                      ? "text-brand-maroon" 
                      : "text-gray-600"
                  }`}
                  data-testid={`mobile-nav-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {link.label}
                </Link>
              ))}
              <Link to="/memberships" onClick={() => setIsOpen(false)}>
                <Button
                  className="w-full mt-4 bg-brand-maroon hover:bg-brand-maroon-hover text-white font-bold uppercase tracking-wider"
                  data-testid="mobile-join-now-btn"
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Join Now
                </Button>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
