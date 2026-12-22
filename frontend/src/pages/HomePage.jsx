import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin, ChevronRight, Dumbbell, Clock, Activity, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import axios from "axios";
import { API_URL, analytics } from "@/lib/utils";
import { SEO } from "@/components/SEO";
import LocationCard from "@/components/LocationCard";

export default function HomePage() {
  const [locations, setLocations] = useState([]);
  const [homepageContent, setHomepageContent] = useState({
    hero_headline: "YOUR NEIGHBORHOOD GYM",
    hero_subheadline: "Serving Mayfair and Northeast Philadelphia on Frankford Avenue",
    promo_active: false,
    promo_text: ""
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchHomepageContent();
    fetchLocations();
  }, []);

  const fetchHomepageContent = async () => {
    try {
      const response = await axios.get(`${API_URL}/cms/homepage`);
      setHomepageContent(response.data);
    } catch (error) {
      console.error("Failed to fetch homepage content:", error);
    }
  };

  const fetchLocations = async () => {
    try {
      const res = await axios.get(`${API_URL}/locations`);
      setLocations(res.data);
    } catch (e) {
      console.error("Failed to fetch locations:", e);
    }
  };

  const handleSignupClick = (location) => {
    analytics.trackSignupClick(location.id, location.name);
    if (location.signup_url) {
      window.open(location.signup_url, "_blank", "noopener,noreferrer");
      navigate("/join-thank-you");
    }
  };

  const amenities = [
    { icon: Dumbbell, label: "FREE WEIGHTS & MACHINES", desc: "Dumbbells, platforms, and plate-loaded strength equipment" },
    { icon: Activity, label: "CARDIO FLOOR", desc: "Treadmills, ellipticals, bikes, and StairMasters" },
    { icon: Users, label: "PERSONAL TRAINING", desc: "Experienced trainers to help you reach your goals" },
    { icon: Clock, label: "OPEN 7 DAYS A WEEK", desc: "Early mornings and late nights, built around your schedule" }
  ];

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "HealthClub",
    "name": "Mayfair Fitness",
    "description": "Your neighborhood gym on Frankford Avenue in Northeast Philadelphia. Free weights, cardio, strength machines, and personal training at an affordable price.",
    "url": "https://mayfairfitnessphiladelphia.com",
    "logo": "https://mayfairfitnessphiladelphia.com/images/mayfair-logo.jpg",
    "image": "https://mayfairfitnessphiladelphia.com/images/mayfair-logo.jpg",
    "telephone": "(267) 343-4500",
    "email": "info@mayfairfitnessphiladelphia.com",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "7416 Frankford Ave",
      "addressLocality": "Philadelphia",
      "addressRegion": "PA",
      "postalCode": "19136",
      "addressCountry": "US"
    },
    "priceRange": "$",
    "amenityFeature": [
      { "@type": "LocationFeatureSpecification", "name": "Free Weights", "value": true },
      { "@type": "LocationFeatureSpecification", "name": "Cardio Equipment", "value": true },
      { "@type": "LocationFeatureSpecification", "name": "Personal Training", "value": true }
    ],
    "sameAs": []
  };

  return (
    <div className="min-h-screen" data-testid="home-page">
      <SEO
        title="Your Neighborhood Gym"
        description="Mayfair Fitness - your neighborhood gym on Frankford Avenue in Northeast Philadelphia. Free weights, cardio, strength machines, and personal training at an affordable price."
        url="/"
        structuredData={structuredData}
      />

      {/* Image Hero Section */}
      <section className="video-hero" data-testid="hero-section">
        {/* Photo background */}
        <div className="absolute inset-0 overflow-hidden">
          <img
            src="/images/HomePageBkgd.jpg"
            alt="Dumbbell rack at Mayfair Fitness"
            className="w-full h-full object-cover object-center"
          />
        </div>

        {/* Gradient overlay for text readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/40 to-black/75" />

        {/* Hero content */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 md:px-8 pt-28 pb-16">
          {/* Promo banner */}
          {homepageContent.promo_active && homepageContent.promo_text && (
            <div className="inline-block bg-brand-orange/20 border border-brand-orange/50 rounded-sm px-4 py-2 mb-6">
              <span className="text-brand-orange font-semibold text-sm uppercase tracking-wider">
                {homepageContent.promo_text}
              </span>
            </div>
          )}

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="hero-headline text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-heading font-black text-white leading-tight mb-4"
            data-testid="hero-headline"
          >
            {homepageContent.hero_headline}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="hero-subheadline text-lg md:text-xl text-white/90 max-w-2xl leading-relaxed"
            data-testid="hero-subheadline"
          >
            {homepageContent.hero_subheadline}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="mt-8 flex flex-wrap gap-4"
          >
            <Link to="/free-pass">
              <Button
                size="lg"
                className="h-12 px-8 bg-brand-orange hover:bg-brand-orange-hover text-white font-bold uppercase tracking-wider"
                data-testid="hero-free-pass-btn"
              >
                Get a Free Day Pass
              </Button>
            </Link>
            <Link to="/mayfair-philadelphia">
              <Button
                size="lg"
                variant="outline"
                className="h-12 px-8 border-white/60 bg-transparent text-white hover:bg-white hover:text-gray-900 font-bold uppercase tracking-wider"
                data-testid="hero-tour-btn"
              >
                Take a Look Inside
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Location Section */}
      {locations.length > 0 && (
        <section className="py-12 md:py-16 px-4 md:px-8 bg-white" data-testid="homepage-locations-section">
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-8"
            >
              <h2 className="text-3xl md:text-4xl font-heading font-black text-gray-900 mb-1">
                VISIT THE GYM
              </h2>
              <p className="text-gray-600">
                See hours, photos, directions, and everything the club offers.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="homepage-locations-grid">
              {locations.map((location, index) => (
                <LocationCard
                  key={location.id}
                  location={location}
                  index={index}
                  onSignupClick={location.signup_url ? handleSignupClick : undefined}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Amenities Section */}
      <section className="pt-12 pb-20 md:pt-16 md:pb-24 px-4 md:px-8 bg-white" data-testid="amenities-section">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12 md:mb-14"
          >
            <h2 className="text-4xl md:text-5xl font-heading font-black text-gray-900 mb-4">
              Everything You Need. Nothing You Don't.
            </h2>
            <p className="text-gray-700 max-w-2xl mx-auto text-lg">
              A real gym for real people — no crowds, no attitude, no nonsense
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {amenities.map((amenity, index) => (
              <motion.div
                key={amenity.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="card-light no-hover p-8 text-center"
                data-testid={`amenity-card-${index}`}
              >
                <div className="w-16 h-16 mx-auto mb-6 rounded-lg bg-brand-maroon/10 flex items-center justify-center">
                  <amenity.icon className="w-8 h-8 text-brand-maroon" />
                </div>
                <h3 className="text-xl font-heading font-bold text-gray-900 mb-2">{amenity.label}</h3>
                <p className="text-gray-700 text-sm">{amenity.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Neighborhood Section */}
      <section className="py-20 px-4 md:px-8 bg-gray-100" data-testid="neighborhood-section">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-4xl md:text-5xl font-heading font-black text-gray-900 mb-4">
                A MAYFAIR ORIGINAL
              </h2>
              <p className="text-gray-600 mb-6 leading-relaxed">
                We're not a chain. Mayfair Fitness is a hometown gym where the front desk knows your
                name, the equipment is there when you need it, and your neighbors are the ones
                spotting you.
              </p>
              <ul className="space-y-3 mb-8">
                {[
                  "Affordable memberships with no runaround",
                  "Full free-weight section, strength machines, and cardio floor",
                  "Personal training from coaches who know the community"
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-gray-700">
                    <div className="w-2 h-2 rounded-full bg-brand-maroon" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link to="/about-us">
                <Button
                  className="bg-brand-maroon hover:bg-brand-maroon-hover text-white font-bold uppercase tracking-wider"
                  data-testid="neighborhood-cta"
                >
                  Why Choose Us
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="relative"
            >
              <div className="aspect-[4/3] rounded-lg overflow-hidden">
                <img
                  src="/locations/Mayfair/Mayfair Fitness - Gym 32.jpg"
                  alt="The gym floor at Mayfair Fitness"
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 md:py-32 px-4 md:px-8 bg-gradient-to-b from-gray-50 to-white" data-testid="cta-section">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-6xl font-heading font-black text-gray-900 mb-6">
              READY TO START?
            </h2>
            <p className="text-xl text-gray-600 mb-8">
              Stop by the club at 7416 Frankford Ave, or grab a free day pass and try us out.
            </p>
            <Link to="/free-pass">
              <Button
                size="lg"
                className="h-14 px-10 text-lg rounded-xl bg-brand-maroon hover:bg-brand-maroon-hover text-white font-bold uppercase tracking-wider shadow-soft hover:shadow-neon-maroon hover:-translate-y-1 transition-all duration-200"
                data-testid="cta-free-pass-btn"
              >
                <MapPin className="w-5 h-5 mr-2" />
                Get Your Free Day Pass
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
