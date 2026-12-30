import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin, Lock, Wifi, Car, Users, Dumbbell, Activity, Phone, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SEO } from "@/components/SEO";
import { analytics } from "@/lib/utils";

// TODO: Replace with Mayfair Fitness's real membership plans and pricing when confirmed.

const allMembershipAmenities = [
  { text: "FULL FREE-WEIGHT SECTION", icon: Dumbbell },
  { text: "CARDIO FLOOR", icon: Activity },
  { text: "STRENGTH MACHINES", icon: Dumbbell },
  { text: "LOCKERS (BYO LOCK)", icon: Lock },
  { text: "FREE WIFI", icon: Wifi },
  { text: "STREET & NEARBY PARKING", icon: Car }
];

export default function MembershipsPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Service",
    "serviceType": "Gym Membership",
    "provider": {
      "@type": "HealthClub",
      "name": "Mayfair Fitness"
    },
    "areaServed": {
      "@type": "City",
      "name": "Philadelphia"
    }
  };

  return (
    <div className="min-h-screen pt-20 bg-gradient-to-b from-white to-gray-50" data-testid="memberships-page">
      <SEO
        title="Membership Plans"
        description="Affordable gym memberships at Mayfair Fitness in Northeast Philadelphia. Full free-weight section, cardio floor, and personal training. Call 267-343-4500 or stop by for current rates."
        url="/memberships"
        structuredData={structuredData}
      />

      {/* Hero Section */}
      <section className="py-16 md:py-24 px-4 md:px-8 text-center bg-gradient-to-b from-gray-50 to-white">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <h1 className="text-5xl md:text-7xl font-heading font-black text-gray-900 mb-6" data-testid="memberships-heading">
            MEMBERSHIPS
          </h1>
          <p className="text-gray-700 text-lg max-w-2xl mx-auto">
            Simple, affordable memberships with no runaround. Everything in the gym is included.
          </p>
        </motion.div>
      </section>

      <div className="max-w-7xl mx-auto px-4 md:px-8 pb-20 space-y-16">
        {/* Every membership includes */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="card-light no-hover p-8 md:p-10"
        >
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-heading font-black text-gray-900 mb-2">
              EVERY MAYFAIR FITNESS MEMBERSHIP INCLUDES FULL ACCESS TO THE GYM
            </h2>
            <p className="text-gray-700 text-lg">and these amenities:</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {allMembershipAmenities.map((amenity, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="flex items-center gap-4 p-4 bg-white rounded-lg border border-gray-200"
              >
                <div className="w-12 h-12 rounded-lg bg-brand-maroon/10 flex items-center justify-center flex-shrink-0">
                  <amenity.icon className="w-6 h-6 text-brand-maroon" />
                </div>
                <span className="text-gray-800 font-semibold text-sm">{amenity.text}</span>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Personal training */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="bg-white border border-gray-200 rounded-2xl p-8 md:p-10"
        >
          <div className="text-center mb-6">
            <h2 className="text-2xl md:text-3xl font-heading font-black text-gray-900 mb-4">
              WANT EXTRA HELP? ADD PERSONAL TRAINING
            </h2>
            <p className="text-gray-700 max-w-2xl mx-auto">
              Our experienced trainers build programs around your goals — strength, weight loss,
              conditioning, or getting back in the game after a layoff. Ask at the front desk
              about personal training availability and rates.
            </p>
          </div>
          <div className="max-w-3xl mx-auto grid sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
              <Users className="w-5 h-5 text-brand-maroon" />
              <span className="text-gray-900 text-sm font-semibold">ONE-ON-ONE COACHING</span>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
              <Dumbbell className="w-5 h-5 text-brand-maroon" />
              <span className="text-gray-900 text-sm font-semibold">CUSTOM PROGRAMS FOR YOUR GOALS</span>
            </div>
          </div>
        </motion.section>

        {/* Rates CTA */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative"
        >
          <div className="bg-gradient-to-br from-brand-maroon via-brand-maroon/90 to-brand-orange/80 rounded-2xl p-8 md:p-12 shadow-2xl overflow-hidden relative">
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
              }}
            ></div>
            <div className="relative text-center text-white">
              <h2 className="font-heading font-black text-3xl md:text-4xl mb-4">
                GET CURRENT MEMBERSHIP RATES
              </h2>
              <p className="max-w-2xl mx-auto mb-8 text-white/90">
                Our rates are some of the most affordable in Northeast Philadelphia. Call the club
                or stop by the front desk and we'll walk you through the options — no pressure,
                no hidden fees.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <a href="tel:+12673434500" onClick={() => analytics.trackPhoneClick('(267) 343-4500', 'memberships_cta')}>
                  <Button
                    size="lg"
                    className="h-14 px-8 bg-white text-brand-maroon hover:bg-gray-100 font-bold uppercase tracking-wider"
                    data-testid="memberships-call-btn"
                  >
                    <Phone className="w-5 h-5 mr-2" />
                    Call (267) 343-4500
                  </Button>
                </a>
                <Link to="/contact-us">
                  <Button
                    size="lg"
                    variant="outline"
                    className="h-14 px-8 border-white/60 bg-transparent text-white hover:bg-white hover:text-brand-maroon font-bold uppercase tracking-wider"
                    data-testid="memberships-contact-btn"
                  >
                    Send Us a Message
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Free pass */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center py-8"
        >
          <Gift className="w-12 h-12 mx-auto text-brand-maroon mb-4" />
          <p className="text-lg text-gray-800 font-heading font-black mb-2">Not sure yet?</p>
          <p className="text-gray-700 mb-6">
            Try the gym first —{" "}
            <Link to="/free-pass" className="text-brand-maroon font-bold underline hover:no-underline">
              grab a 1-day free pass
            </Link>{" "}
            and come work out on us.
          </p>
        </motion.section>

        {/* Final CTA Section */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center py-12"
        >
          <h2 className="text-4xl md:text-5xl font-heading font-black text-gray-900 mb-8">
            READY? COME SEE THE GYM
          </h2>
          <Link to="/mayfair-philadelphia">
            <Button size="lg" className="bg-brand-maroon hover:bg-brand-maroon-hover text-white font-bold uppercase text-xl px-12 py-8 shadow-xl transform hover:scale-105 transition-transform">
              <MapPin className="w-7 h-7 mr-3" />
              Visit Mayfair Fitness
            </Button>
          </Link>
        </motion.section>
      </div>
    </div>
  );
}
