import { Link } from "react-router-dom";
import { Phone, Mail, MapPin } from "lucide-react";
import { analytics } from "@/lib/utils";

export const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative bg-gray-100 border-t border-gray-200 pt-16 pb-32 md:pb-8 overflow-hidden" data-testid="footer">
      {/* Background Text */}
      <div className="footer-bg-text">MAYFAIR FITNESS</div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
          {/* Brand Column */}
          <div className="md:col-span-1">
            <img
              src="/images/mayfair-logo-wide.png"
              alt="Mayfair Fitness"
              className="h-10 w-auto mb-4"
            />
            <p className="text-gray-600 text-sm leading-relaxed">
              Your neighborhood gym on Frankford Avenue in Northeast Philadelphia. Free weights, cardio, strength machines, and personal training at an affordable price.
            </p>
          </div>

          {/* Support */}
          <div>
            <h4 className="text-gray-900 font-heading text-lg uppercase tracking-wider mb-4">Support</h4>
            <ul className="space-y-3">
              <li>
                <Link to="/support" className="text-gray-600 hover:text-brand-maroon transition-colors text-sm" data-testid="footer-support-link">
                  Support
                </Link>
              </li>
              <li>
                <Link to="/feedback" className="text-gray-600 hover:text-brand-maroon transition-colors text-sm" data-testid="footer-feedback-link">
                  Feedback
                </Link>
              </li>
              <li>
                <Link to="/cancel" className="text-gray-600 hover:text-brand-maroon transition-colors text-sm" data-testid="footer-cancellation-link">
                  Cancellation Request
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-gray-600 hover:text-brand-maroon transition-colors text-sm" data-testid="footer-privacy-link">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-gray-600 hover:text-brand-maroon transition-colors text-sm" data-testid="footer-terms-link">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="text-gray-900 font-heading text-lg uppercase tracking-wider mb-4">Contact</h4>
            <ul className="space-y-3">
              <li className="flex items-center gap-3 text-gray-400 text-sm">
                <Phone className="w-4 h-4 text-brand-maroon flex-shrink-0" />
                <a href="tel:+12673434500" className="hover:text-brand-maroon transition-colors" onClick={() => analytics.trackPhoneClick('(267) 343-4500', 'footer')}>(267) 343-4500</a>
              </li>
              <li className="flex items-center gap-3 text-gray-700 text-sm">
                <Mail className="w-4 h-4 text-brand-maroon flex-shrink-0" />
                <a href="mailto:info@mayfairfitnessphiladelphia.com" className="hover:text-brand-maroon transition-colors">
                  info@mayfairfitnessphiladelphia.com
                </a>
              </li>
              <li className="flex items-start gap-3 text-gray-600 text-sm">
                <MapPin className="w-4 h-4 text-brand-maroon flex-shrink-0 mt-0.5" />
                <span>7416 Frankford Ave, Philadelphia, PA 19136</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-200 pt-8">
          <p className="text-gray-600 text-sm">&copy; {currentYear} Mayfair Fitness. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
