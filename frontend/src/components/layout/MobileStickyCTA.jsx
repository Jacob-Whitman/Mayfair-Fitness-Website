import { Link, useLocation } from "react-router-dom";
import { MapPin, Phone, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { analytics } from "@/lib/utils";

export const MobileStickyCTA = () => {
  const location = useLocation();
  
  // Hide on homepage and certain pages
  const hiddenPaths = ["/", "/contact", "/cancellation", "/feedback", "/privacy", "/terms"];
  if (hiddenPaths.includes(location.pathname)) {
    return null;
  }

  return (
    <div className="md:hidden sticky-cta" data-testid="mobile-sticky-cta">
      <div className="flex gap-2">
        <Button 
          variant="outline" 
          className="flex-1 border-white/20 text-white hover:bg-white/10"
          asChild
          data-testid="mobile-cta-call"
        >
          <a href="tel:+12673434500" onClick={() => analytics.trackPhoneClick('(267) 343-4500', 'mobile_sticky_cta')}>
            <Phone className="w-4 h-4 mr-2" />
            Call
          </a>
        </Button>
        <Button 
          variant="outline" 
          className="flex-1 border-white/20 text-white hover:bg-white/10"
          asChild
          data-testid="mobile-cta-directions"
        >
          <a href="https://maps.google.com/?q=7416+Frankford+Ave+Philadelphia+PA+19136" target="_blank" rel="noopener noreferrer" onClick={() => analytics.trackDirectionsClick('mobile_sticky_cta')}>
            <Navigation className="w-4 h-4 mr-2" />
            Directions
          </a>
        </Button>
        <Link to="/memberships" className="flex-1">
          <Button
            className="w-full bg-brand-maroon hover:bg-brand-maroon-hover text-white font-bold"
            data-testid="mobile-cta-signup"
          >
            <MapPin className="w-4 h-4 mr-2" />
            Sign Up
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default MobileStickyCTA;
