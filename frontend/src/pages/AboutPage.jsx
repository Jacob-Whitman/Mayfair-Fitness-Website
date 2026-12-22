import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { MapPin, Clock, Award, Heart, Dumbbell, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SEO } from "@/components/SEO";

const ABOUT_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Mayfair Fitness",
  "url": "https://mayfairfitnessphiladelphia.com",
  "logo": "https://mayfairfitnessphiladelphia.com/images/mayfair-logo.jpg",
  "description": "Your neighborhood gym on Frankford Avenue in Northeast Philadelphia. Free weights, cardio, strength machines, and personal training at an affordable price.",
  "telephone": "(267) 343-4500",
  "areaServed": ["Mayfair, Philadelphia", "Holmesburg, Philadelphia", "Northeast Philadelphia, PA"],
  "knowsAbout": ["Fitness", "Strength training", "Personal training", "Health clubs"]
};

// TODO: Replace these placeholder quotes with real member testimonials before launch.
const testimonials = [
  {
    text: "This place feels like the neighborhood. The staff knows everyone by name and I never have to wait for a machine.",
    author: "Member",
    location: "Mayfair"
  },
  {
    text: "Great gym at a great price. All the free weights I need, and the trainers actually care about your progress.",
    author: "Member",
    location: "Holmesburg"
  },
  {
    text: "No crowds, no attitude. Just a solid gym where you can get your work in and get on with your day.",
    author: "Member",
    location: "Northeast Philly"
  }
];

export default function AboutPage() {
  const [currentTestimonial, setCurrentTestimonial] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const values = [
    {
      icon: Heart,
      title: "Neighborhood First",
      description: "We're a hometown gym, not a chain. The front desk knows your name, and the people training next to you are your neighbors."
    },
    {
      icon: Award,
      title: "Serious Equipment",
      description: "A full free-weight section with dumbbells up to 105 lbs, plate-loaded machines, a deadlift platform, and a complete cardio floor."
    },
    {
      icon: Clock,
      title: "Open 7 Days a Week",
      description: "Doors open at 5:30 AM on weekdays so you can train before work, with evening and weekend hours that fit your life."
    }
  ];

  return (
    <div className="min-h-screen pt-20" data-testid="about-page">
      <SEO
        title="Why Choose Mayfair Fitness"
        description="Mayfair Fitness is Northeast Philadelphia's neighborhood gym. Serious equipment, personal training, and an affordable price on Frankford Avenue. Stop by today!"
        url="/about-us"
        structuredData={ABOUT_SCHEMA}
      />
      {/* Hero Section */}
      <section className="py-12 md:py-20 px-4 md:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-4xl md:text-6xl font-heading font-black text-gray-900 mb-6" data-testid="about-heading">
                WHY MAYFAIR FITNESS?
              </h1>
              <p className="text-gray-700 text-lg leading-relaxed mb-8">
                Mayfair Fitness is Northeast Philadelphia's hometown gym. We keep it simple:
                serious equipment, friendly people, honest prices, and a community that pushes
                you to be your best. Whether you're chasing a new deadlift PR or just getting
                started, you'll fit right in here.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link to="/mayfair-philadelphia">
                  <Button className="bg-brand-maroon hover:bg-brand-maroon-hover text-white font-bold uppercase tracking-wider shadow-neon-maroon" data-testid="about-find-location-btn">
                    <MapPin className="w-4 h-4 mr-2" />
                    Visit the Gym
                  </Button>
                </Link>
                <Link to="/memberships">
                  <Button variant="outline" className="border-gray-300 text-gray-900 hover:bg-gray-100" data-testid="about-memberships-btn">
                    View Memberships
                  </Button>
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative"
            >
              <div className="aspect-[4/3] rounded-lg overflow-hidden">
                <img
                  src="/images/WhyUsBkgd.jpg"
                  alt="Deadlift platform at Mayfair Fitness"
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 px-4 md:px-8 bg-gray-100" data-testid="values-section">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-heading font-black text-gray-900 mb-4">
              Why Us?
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              What sets us apart from the big-box gyms
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {values.map((value, index) => (
              <motion.div
                key={value.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="card-light no-hover p-6 text-center"
                data-testid={`value-card-${index}`}
              >
                <div className="w-14 h-14 mx-auto mb-4 rounded-lg bg-brand-maroon/20 flex items-center justify-center">
                  <value.icon className="w-7 h-7 text-brand-maroon" />
                </div>
                <h3 className="text-xl font-heading font-bold text-black mb-2">{value.title}</h3>
                <p className="text-black text-sm">{value.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 px-4 md:px-8" data-testid="testimonials-section">
        <div className="max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTestimonial}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
              className="text-center"
            >
            <Quote className="w-12 h-12 mx-auto text-brand-maroon mb-6" />
            <blockquote className="text-xl md:text-2xl text-gray-700 mb-6 leading-relaxed">
              "{testimonials[currentTestimonial].text}"
            </blockquote>
            <div className="flex items-center justify-center gap-2">
              <div className="h-1 w-1 rounded-full bg-brand-maroon"></div>
              <p className="text-gray-600 font-medium">{testimonials[currentTestimonial].author}</p>
              <div className="h-1 w-1 rounded-full bg-brand-maroon"></div>
              <p className="text-gray-500">{testimonials[currentTestimonial].location}</p>
            </div>
            <div className="flex justify-center gap-2 mt-6">
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentTestimonial(index)}
                  className={`h-2 rounded-full transition-all ${
                    index === currentTestimonial ? "w-8 bg-brand-maroon" : "w-2 bg-gray-300"
                  }`}
                  aria-label={`Go to testimonial ${index + 1}`}
                />
              ))}
            </div>
          </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 md:px-8 bg-gray-100">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <Dumbbell className="w-16 h-16 mx-auto text-brand-maroon mb-6" />
            <h2 className="text-4xl md:text-5xl font-heading font-black text-gray-900 mb-6">
              READY TO JOIN MAYFAIR FITNESS?
            </h2>
            <p className="text-xl text-gray-700 mb-8">
              Grab a free day pass and come see the gym for yourself.
            </p>
            <Link to="/free-pass">
              <Button
                size="lg"
                className="h-14 px-10 text-lg bg-brand-maroon hover:bg-brand-maroon-hover text-white font-bold uppercase tracking-wider shadow-neon-maroon hover:shadow-neon-maroon-lg animate-pulse-glow"
                data-testid="about-cta-btn"
              >
                <MapPin className="w-5 h-5 mr-2" />
                Get a Free Day Pass
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
