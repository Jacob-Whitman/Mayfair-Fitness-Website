import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import axios from "axios";
import { API_URL, analytics } from "@/lib/utils";
import { SEO } from "@/components/SEO";
import LocationCard from "@/components/LocationCard";

const LOCATIONS_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Mayfair Fitness",
  "url": "https://mayfairfitnessphiladelphia.com/locations",
  "description": "Mayfair Fitness - your neighborhood gym on Frankford Avenue in Northeast Philadelphia.",
  "areaServed": ["Northeast Philadelphia, PA"]
};

export default function LocationsPage() {
  const [locations, setLocations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  const fetchLocations = useCallback(async () => {
    setFetchError(null);
    try {
      const response = await axios.get(`${API_URL}/locations`);
      setLocations(response.data);
    } catch (error) {
      console.error("Failed to fetch locations:", error);
      setFetchError(error.message || "Unable to load locations.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLocations();
  }, [fetchLocations]);

  const navigate = useNavigate();
  const handleSignupClick = (location) => {
    analytics.trackSignupClick(location.id, location.name);
    navigate("/join-thank-you");
  };

  return (
    <div className="min-h-screen pt-20 pb-24 md:pb-0" data-testid="locations-page">
      <SEO
        title="Visit the Gym"
        description="Visit Mayfair Fitness at 7416 Frankford Ave in Northeast Philadelphia. See hours, photos, directions, and amenities."
        url="/locations"
        structuredData={LOCATIONS_SCHEMA}
      />
      {/* Header */}
      <section className="py-12 md:py-20 px-4 md:px-8 border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-4xl md:text-6xl font-heading font-black text-gray-900 mb-4" data-testid="locations-heading">
              VISIT MAYFAIR FITNESS
            </h1>
            <p className="text-gray-600 text-lg max-w-2xl">
              Find us on Frankford Avenue in Northeast Philadelphia — click the card below for
              hours, photos, and directions.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Locations Grid */}
      <section className="py-12 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="location-card h-80 skeleton" />
            </div>
          ) : fetchError ? (
            <div className="text-center py-12" data-testid="locations-error">
              <MapPin className="w-16 h-16 mx-auto text-brand-maroon mb-4" />
              <h3 className="text-xl font-heading text-gray-900 mb-2">Unable to Load Locations</h3>
              <p className="text-gray-700 mb-4">{fetchError}</p>
              <Button onClick={() => { setIsLoading(true); fetchLocations(); }} className="bg-brand-maroon hover:bg-brand-maroon-hover text-white">
                Try Again
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="locations-grid">
              {locations.map((location, index) => (
                <LocationCard
                  key={location.id}
                  location={location}
                  index={index}
                  onSignupClick={handleSignupClick}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
